from selenium import webdriver
from selenium.webdriver.chrome.service import Service
from selenium.webdriver.chrome.options import Options
from webdriver_manager.chrome import ChromeDriverManager
import time
import re

from bs4 import BeautifulSoup
from youtube_transcript_api import YouTubeTranscriptApi

def _handle_arxiv_link(link: str) -> str:
    pass

def _get_video_id(link: str) -> str:
    """
    Extracts the YouTube video ID from various possible URL formats.
    """
    # Match standard formats
    patterns = [
        r"(?:https?://)?(?:www\.)?youtu\.be/([^?&]+)",  # youtu.be/VIDEOID
        r"(?:https?://)?(?:www\.)?youtube\.com/watch\?v=([^&]+)",  # youtube.com/watch?v=VIDEOID
        r"(?:https?://)?(?:www\.)?youtube\.com/embed/([^?&]+)"  # youtube.com/embed/VIDEOID
    ]

    for pattern in patterns:
        match = re.match(pattern, link)
        if match:
            return match.group(1)

    raise ValueError(f"Could not extract video ID from link: {link}")

def transcribe_youtube_video(link: str, output_path: str = "transcript.txt") -> str:
    title = "Not Implemented Yet"
    video_id = _get_video_id(link)
    try:
        # ✅ FIX: Use class method directly, don't instantiate the class\
            
        ytt_api = YouTubeTranscriptApi()
        fetched_transcripts = ytt_api.fetch(video_id)
        raw_transcript = fetched_transcripts.to_raw_data()
    except Exception as e:
        raise RuntimeError(f"Failed to fetch transcript: {e}")

    full_transcript = "\n".join([entry["text"] for entry in raw_transcript])

    with open(output_path, "w", encoding="utf-8") as f:
        f.write(full_transcript)

    return title, full_transcript



def scrape_link(link: str) -> dict: # Changed return type to dict
    print(f"Scraping link: {link}")

    # Setup headless Chrome
    options = Options()
    options.add_argument("--headless")
    options.add_argument("--disable-gpu")
    options.add_argument("--no-sandbox")
    options.add_argument("--disable-dev-shm-usage")
    options.add_argument("user-agent=Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36") # Add a user-agent

    # Start the browser
    driver = webdriver.Chrome(service=Service(ChromeDriverManager().install()), options=options)

    article_title = "No Title Found" # Default value
    article_content = ""

    try:
        driver.get(link)
        time.sleep(3)  # Increased sleep to give more time for rendering

        # Parse page with BeautifulSoup
        soup = BeautifulSoup(driver.page_source, "html.parser")

        # --- Extract the title ---
        title_tag = soup.find("title")
        if title_tag:
            article_title = title_tag.get_text(strip=True)
        else:
            # Fallback: sometimes the title is in an h1 or opengraph tags
            h1_tag = soup.find("h1")
            if h1_tag:
                article_title = h1_tag.get_text(strip=True)
            else:
                og_title = soup.find("meta", property="og:title")
                if og_title and og_title.get("content"):
                    article_title = og_title.get("content").strip()


        # Remove typical boilerplate
        for tag in soup(["script", "style", "header", "footer", "nav", "aside", "noscript", "form", "iframe", "img"]):
            tag.decompose()

        # Try to find main content heuristically
        # Expanded candidates for better content extraction
        candidates = soup.find_all(["article", "main", "section", "div", "p"], limit=20) # Increased limit and added 'p'
        
        # Filter out very small candidates that are likely not main content
        candidates = [c for c in candidates if len(c.get_text(strip=True)) > 50] 
        
        largest = None
        if candidates:
            largest = max(candidates, key=lambda tag: len(tag.get_text(strip=True)), default=None)

        if largest:
            article_content = largest.get_text(separator="\n", strip=True)
        else:
            article_content = soup.get_text(separator="\n", strip=True)

    except Exception as e:
        print(f"An error occurred while scraping {link}: {e}")
        # You might want to return empty content or raise the error depending on your needs
    finally:
        driver.quit()
        
    return {"title": article_title, "content": article_content}

def summarise_text(text:str):
    pass

