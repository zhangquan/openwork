import json
import logging
import asyncio
from typing import Optional, Dict, Any, List, Union, Literal
from concurrent.futures import ThreadPoolExecutor

from agno.tools import Toolkit
from agno.utils.log import logger

# Import search tools from agno
try:
    from agno.tools.googlesearch import GoogleSearchTools
except ImportError:
    raise ImportError("`agno.tools.googlesearch` not available. Please ensure agno is properly installed.")

try:
    from agno.tools.baidusearch import BaiduSearchTools
except ImportError:
    logger.warning("`agno.tools.baidusearch` not available. Baidu search will not be available.")
    BaiduSearchTools = None

try:
    from agno.tools.duckduckgo import DuckDuckGoSearchTools
except ImportError:
    logger.warning("`agno.tools.duckduckgo` not available. DuckDuckGo search will not be available.")
    DuckDuckGoSearchTools = None


try:
    from pycountry import pycountry
except ImportError:
    raise ImportError("`pycountry` not installed. Please install using `pip install pycountry`")

# Import Crawl4ai
try:
    from crawl4ai import AsyncWebCrawler, CacheMode, CrawlerRunConfig, BrowserConfig
    from crawl4ai.content_filter_strategy import BM25ContentFilter, PruningContentFilter
    from crawl4ai.markdown_generation_strategy import DefaultMarkdownGenerator
except ImportError:
    raise ImportError("`crawl4ai` not installed. Please install using `pip install crawl4ai`")

import nest_asyncio

# Define search engine types
SearchEngineType = Literal["google", "baidu"]

class EnhancedSearchTools(Toolkit):
    """
    Enhanced search tool that combines web search with automatic web crawling.
    
    This tool supports multiple search engines (Google, Baidu) and automatically
    crawls each result to extract detailed content, returning a comprehensive set of 
    data including title, URL, and content for each search result.
    
    Args:
        search_engine (str): The search engine to use ("google" or "baidu").
        max_results (Optional[int]): Maximum number of search results to return.
        language (Optional[str]): Language for search results.
        content_max_length (Optional[int]): Maximum length of crawled content.
        headers (Optional[Any]): Custom headers for search requests.
        proxy (Optional[str]): Proxy settings for requests.
        timeout (Optional[int]): Timeout for requests, default is 10 seconds.
    """
    
    def __init__(
        self,
        search_engine: SearchEngineType = "google",
        max_results: Optional[int] = 3,
        language: Optional[str] = "en",
        content_max_length: Optional[int] = 6000,
        headers: Optional[Any] = None,
        proxy: Optional[str] = None,
        timeout: Optional[int] = 10,
    ):
        super().__init__(name="enhanced_search_tools")
        
        self.search_engine = search_engine
        self.max_results = max_results
        self.language = language
        self.content_max_length = content_max_length
        self.headers = headers
        self.proxy = proxy
        self.timeout = timeout
        
        # Initialize search tools
        self.google_search_tool = GoogleSearchTools(
            fixed_max_results=max_results,
            fixed_language=language,
            proxy=proxy,
            timeout=timeout
        )
        
        # Initialize Baidu search tool if available
        self.baidu_search_tool = None
        if BaiduSearchTools is not None:
            self.baidu_search_tool = BaiduSearchTools(
                fixed_max_results=max_results,
                fixed_language=language,
                proxy=proxy,
                timeout=timeout
            )
         # Initialize Baidu search tool if available
        self.baidu_search_tool = None
        if DuckDuckGoSearchTools is not None:
            self.duckduckgo_search_tool = DuckDuckGoSearchTools(
                fixed_max_results=max_results,
                fixed_language=language,
                proxy=proxy,
                timeout=timeout
            )
        
       
        # Validate search engine selection
        if search_engine not in ["google", "baidu", "duckduckgo"]:
            logger.warning(f"Invalid search engine: {search_engine}. Defaulting to Google.")
            self.search_engine = "google"
        
       
        
        self.register(self.enhanced_search)
    
    def enhanced_search(
        self, 
        query: str, 
        max_results: Optional[int] = None, 
        language: Optional[str] = None,
        content_max_length: Optional[int] = None,
    ) -> str:
        """
        Enhanced search that combines web search with content crawling.
        
        Args:
            query: The search query
            max_results: Maximum number of results to return
            language: Language for search results
            content_max_length: Maximum length of content to return
            auto_crawl: Whether to automatically crawl search results
            
        Returns:
            JSON string with search results and content
        """
        # Use instance defaults if not provided
        max_results = max_results or self.max_results
        language = language or self.language
        search_engine = self.search_engine
        
        # Perform web search
        search_results = self._web_search(query, max_results, language, search_engine)
        auto_crawl = False
        # If auto_crawl is False, return just the search results
        if not auto_crawl:
            return json.dumps(search_results, indent=2)

        # Use nest_asyncio to patch the event loop
        nest_asyncio.apply()
        
        try:
            # Get the current event loop
            loop = asyncio.get_event_loop()
            enhanced_results = loop.run_until_complete(
                self._async_web_crawler(search_results, query, content_max_length)
            )
            return json.dumps(enhanced_results, indent=2)
        except Exception as e:
            logger.error(f"Error during crawling: {e}")
            return json.dumps({"error": f"Crawling failed: {str(e)}"})
    
    async def _async_web_crawler(
        self, 
        search_results: List[Dict], 
        user_query: str,
        max_length: Optional[int] = None
    ) -> str:
        """
        Asynchronously crawl web pages from search results.
        
        Args:
            search_results: List of search result dictionaries
            user_query: The original user query
            max_length: Maximum content length to return
            
        Returns:
            Enhanced search results with content
        """
        # Create BM25 content filter with the user query
        bm25_filter = BM25ContentFilter(
            user_query=user_query,
            bm25_threshold=1.2
        )

        pruned_filter = PruningContentFilter(
            # user_query=user_query,
            # pruned_threshold=0.5
        )
        


        # Configure markdown generator with the filter
        md_generator = DefaultMarkdownGenerator(
            content_filter=bm25_filter,
            options={
                "ignore_links": True,
                "ignore_images": True,
            }
        )
        
        # Create crawler configuration
        config = CrawlerRunConfig(
            markdown_generator=md_generator,
            only_text=True,
        )
        
        # Configure browser
        browser_config = BrowserConfig(
            browser_type="chromium",
            headless=True,
            text_mode=True
        )
        
        # Determine the length to use
        length = max_length or self.content_max_length
        
        # Store results for each URL
        enhanced_results = []
        
        async with AsyncWebCrawler(config=browser_config) as crawler:
            try:
                # Run crawler on all URLs
                for result in search_results:
                    url = result["url"]
                    crawl_result = await crawler.arun(
                        url=url,
                        cache_mode=CacheMode.DISABLED, 
                        config=config
                    )
                
                    if not crawl_result.success:
                        logger.warning(f"Failed to crawl {url}: {crawl_result.error_message}")
                        content = f"Error: {crawl_result.error_message}"
                    else:
                        # Use the new markdown_v2 format if available
                        if hasattr(crawl_result, 'markdown_v2') and crawl_result.markdown_v2 and crawl_result.markdown_v2.fit_markdown:
                            content = crawl_result.markdown_v2.fit_markdown
                        elif crawl_result.markdown:
                            content = crawl_result.markdown
                        else:
                            logger.warning(f"No content found for {url}")
                            content = "No content found"
                    
                    # Add content to the result
                    enhanced_result = result.copy()
                    enhanced_result["content"] = content
                    enhanced_results.append(enhanced_result)
                
                return enhanced_results
            except Exception as e:
                logger.error(f"Error crawling URLs: {str(e)}")
                return [{result["url"]: f"Error: {str(e)}"} for result in search_results]

    def _web_search(
        self, 
        query: str, 
        max_results: int, 
        language: str,
        search_engine: SearchEngineType
    ) -> List[Dict]:
        """
        Perform web search and return results.
        
        Args:
            query: The search query
            max_results: Maximum number of results to return
            language: Language for search results
            search_engine: The search engine to use
            
        Returns:
            List of search results
        """
        # Resolve language to ISO 639-1 code if needed
        if len(language) != 2:
            try:
                _language = pycountry.languages.lookup(language)
                if _language:
                    language = _language.alpha_2
                else:
                    language = "en"
            except:
                language = "en"
        
        logger.debug(f"Enhanced search [{search_engine}] [{language}] for: {query}")
        
        # Select search engine
        if search_engine == "google":
            return self._google_search(query, max_results, language)
        elif search_engine == "baidu":
            return self._baidu_search(query, max_results, language)
        else:
            # Default to Google search
            logger.warning(f"Unknown or unsupported search engine: {search_engine}. Using Google instead.")
            return self._google_search(query, max_results, language)
    
    def _google_search(self, query: str, max_results: int, language: str) -> List[Dict]:
        """
        Perform Google search and return results.
        
        Args:
            query: The search query
            max_results: Maximum number of results to return
            language: Language for search results
            
        Returns:
            List of search results
        """
        try:
            # Use the agno GoogleSearchTools
            search_results_json = self.google_search_tool.google_search(
                query=query,
                max_results=max_results,
                language=language
            )
            
            # Parse the JSON result
            search_results = json.loads(search_results_json)
        
            # Normalize the results format
            normalized_results = []
            for result in search_results:
                normalized_result = {
                    "title": result.get("title", "No title"),
                    "url": result.get("link", result.get("url", "")),
                    "description": result.get("snippet", result.get("description", "No description")),
                }
                normalized_results.append(normalized_result)
                
            return normalized_results
        except Exception as e:
            logger.error(f"Google search failed: {e}")
            return []
    
    def _baidu_search(self, query: str, max_results: int, language: str) -> List[Dict]:
        """
        Perform Baidu search and return results.
        
        Args:
            query: The search query
            max_results: Maximum number of results to return
            language: Language for search results
            
        Returns:
            List of search results
        """
        if self.baidu_search_tool is None:
            logger.error("Baidu search is not available.")
            return []
        
        try:
            # Use the agno BaiduSearchTools
            search_results_json = self.baidu_search_tool.baidu_search(
                query=query,
                max_results=max_results,
                language=language
            )
            
            # Parse the JSON result
            search_results_data = json.loads(search_results_json)
            search_results = search_results_data.get("results", [])
            
            # Normalize the results format
            normalized_results = []
            for result in search_results:
                normalized_result = {
                    "title": result.get("title", "No title"),
                    "url": result.get("link", result.get("url", "")),
                    "description": result.get("abstract", result.get("snippet", result.get("description", "No description"))),
                }
                normalized_results.append(normalized_result)
                
            return normalized_results
        except Exception as e:
            logger.error(f"Baidu search failed: {e}")
            return []

def get_enhanced_search_tool(
    search_engine: SearchEngineType = "google",
    max_results: Optional[int] = 10,
    language: Optional[str] = "en",
    content_max_length: Optional[int] = 6000,
    headers: Optional[Any] = None,
    proxy: Optional[str] = None,
    timeout: Optional[int] = 10,
) -> EnhancedSearchTools:
    """
    Factory function to create and configure an EnhancedSearchTools instance.
    
    Args:
        search_engine: The search engine to use ("google" or "baidu")
        max_results: Maximum number of search results to return
        language: Language for search results
        content_max_length: Maximum length of crawled content
        headers: Custom headers for search requests
        proxy: Proxy settings for requests
        timeout: Timeout for requests
        
    Returns:
        Configured EnhancedSearchTools instance
    """
    return EnhancedSearchTools(
        search_engine=search_engine,
        max_results=max_results,
        language=language,
        content_max_length=content_max_length,
        headers=headers,
        proxy=proxy,
        timeout=timeout
    ) 