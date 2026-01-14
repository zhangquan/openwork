import asyncio
import time
import threading
from typing import Optional, Dict, Any, Literal
from concurrent.futures import ThreadPoolExecutor

from agno.tools import Toolkit

try:
    from crawl4ai import AsyncWebCrawler, CacheMode, CrawlerRunConfig, BrowserConfig
    from crawl4ai.content_filter_strategy import BM25ContentFilter, PruningContentFilter
    from crawl4ai.markdown_generation_strategy import DefaultMarkdownGenerator
except ImportError:
    raise ImportError("`crawl4ai` not installed. Please install using `pip install crawl4ai`")


class Crawl4aiTools(Toolkit):
    def __init__(
        self,
        max_length: Optional[int] = 2000,
    ):
        super().__init__(name="crawl4ai_tools")

        self.max_length = max_length

        self.register(self.web_crawler)

    def web_crawler(
        self, 
        url: str, 
        user_query: Optional[str] = None
    ) -> str:
        """
        Advanced web crawler with content filtering and other configuration options.
        
        :param url: The URL to crawl.
        :param user_query: Query for BM25 content filtering.
        :return: The results of the crawling.
        """
        if url is None:
            return "No URL provided"

        try:
            with ThreadPoolExecutor(max_workers=1) as executor:
                future = executor.submit(
                    self._run_advanced_in_new_loop, 
                    url, 
                    user_query
                )
                return future.result()
        except Exception as e:
            return f"Error: {e}"
            
    
    def _run_advanced_in_new_loop(
        self, 
        url: str, 
        user_query: Optional[str]
    ) -> str:
        """
        Run the advanced async web crawler in a new event loop.
        
        :param url: The URL to crawl.
        :param user_query: Query for BM25 content filtering.
        :param filter_type: Type of content filter to use.
        :param threshold: Threshold for content filtering.
        :param threshold_type: For pruning filter, threshold type.
        :param min_word_threshold: For pruning filter, min word threshold.
        
        :return: The results of the crawling.
        """
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        try:
            return loop.run_until_complete(
                self._async_advanced_web_crawler(
                    url, 
                    user_query
                )
            )
        finally:
            loop.close()


    async def _async_advanced_web_crawler(
        self, 
        url: str, 
        user_query: Optional[str]
    ) -> str:
        """
        Advanced asynchronous method to crawl a website using AsyncWebCrawler with content filtering.

        :param url: The URL to crawl.
        :param user_query: Query for BM25 content filtering.


        :return: The results of the crawling as a markdown string.
        """

        # Create config with appropriate content filtering
        config = None
        filter_type = "bm25"

        
        if filter_type == "bm25" and user_query:
            content_filter = BM25ContentFilter(
                user_query=user_query,
                bm25_threshold=1.2,
            )
           
        else:
            content_filter = PruningContentFilter(
                threshold=0.5,
                threshold_type="dynamic",
                min_word_threshold=5
            )

        md_generator = DefaultMarkdownGenerator(
                content_filter=content_filter,
                options={
                    "ignore_links": True,
                    "ignore_images": True,
                }
            )
        config = CrawlerRunConfig(
            markdown_generator=md_generator,
            word_count_threshold=10,
            only_text=True,
            excluded_tags=['form', 'header','script','image','style']
            )
        
        async with AsyncWebCrawler() as crawler:
            if config:
                result = await crawler.arun(url=url, cache_mode=CacheMode.DISABLED, config=config)
            else:
                result = await crawler.arun(url=url, cache_mode=CacheMode.DISABLED)
            
            # Determine the length to use
            length = self.max_length
            
            if not result.success:
                return f"Error: {result.error_message}"
            
            # Use the new markdown_v2 format if available
            if hasattr(result, 'markdown') and result.markdown:
                content = result.markdown
            else:
                return "No result"
            
            # Truncate if length is specified
            if length and len(content) > length:
                return content[:length]
            
            return content
