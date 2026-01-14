import asyncio
import json
import sys
import os

# Add the parent directory to the Python path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from agent.tools.enhanced_search import EnhancedSearchTools

async def test_enhanced_search():
    """Test the EnhancedSearchTools implementation."""
    print("Testing EnhancedSearchTools...")
    
    # Create an instance of EnhancedSearchTools
    enhanced_search = EnhancedSearchTools(
        max_results=2,  # Limit to 2 results for testing
        content_max_length=2000  # Limit content length for testing
    )
    
    # Test with a simple query
    query = "Python programming language"
    print(f"Searching for: {query}")
    
    # Test with auto_crawl=False first (just search results)
    print("\nTesting search only (no crawling):")
    search_results = enhanced_search.enhanced_search(query, auto_crawl=False)
    results_dict = json.loads(search_results)
    
    print(f"Found {len(results_dict.get('results', []))} results")
    for i, result in enumerate(results_dict.get('results', [])):
        print(f"\nResult {i+1}:")
        print(f"Title: {result.get('title', 'N/A')}")
        print(f"URL: {result.get('url', 'N/A')}")
        print(f"Description: {result.get('description', 'N/A')[:100]}...")
    
    # Test with auto_crawl=True (search + crawl)
    print("\nTesting search with auto-crawling:")
    enhanced_results = enhanced_search.enhanced_search(query, auto_crawl=True)
    enhanced_dict = json.loads(enhanced_results)
    
    print(f"Found {len(enhanced_dict.get('results', []))} results with content")
    for i, result in enumerate(enhanced_dict.get('results', [])):
        print(f"\nResult {i+1}:")
        print(f"Title: {result.get('title', 'N/A')}")
        print(f"URL: {result.get('url', 'N/A')}")
        print(f"Description: {result.get('description', 'N/A')[:100]}...")
        content = result.get('content', 'N/A')
        print(f"Content length: {len(content)} characters")
        print(f"Content preview: {content[:200]}...")

if __name__ == "__main__":
    asyncio.run(test_enhanced_search()) 