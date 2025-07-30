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
    video_id = _get_video_id(link)
    title = "Not Implemented"  # Placeholder, as title extraction is not implemented here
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


def scrape_link(link: str) -> str:
    title = "Not Implemented"  # Placeholder, as title extraction is not implemented here

    # Setup headless Chrome
    options = Options()
    options.add_argument("--headless")
    options.add_argument("--disable-gpu")
    options.add_argument("--no-sandbox")
    options.add_argument("--disable-dev-shm-usage")

    # Start the browser
    driver = webdriver.Chrome(service=Service(ChromeDriverManager().install()), options=options)

    try:
        driver.get(link)
        time.sleep(2)  # Give JS some time to render

        # Parse page with BeautifulSoup
        soup = BeautifulSoup(driver.page_source, "html.parser")

        # Remove typical boilerplate
        for tag in soup(["script", "style", "header", "footer", "nav", "aside", "noscript"]):
            tag.decompose()

        # Try to find main content heuristically
        candidates = soup.find_all(["article", "main", "section", "div"], limit=15)
        largest = max(candidates, key=lambda tag: len(tag.get_text(strip=True)), default=None)

        if largest:
            return title, largest.get_text(separator="\n", strip=True)
        else:
            return soup.get_text(separator="\n", strip=True)

    finally:
        driver.quit()

def summarise_text(text:str):
    pass

