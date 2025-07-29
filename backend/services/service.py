import time
import re

from backend.model.db import MetaData
from backend.services.WebScraperService import transcribe_youtube_video, scrape_link

def process_link(metadata: MetaData):
    """
    This function is a placeholder for processing a link.
    It can be used to perform operations like scraping, transcribing, etc.
    """
    # check if youtube or non youtube
    # if youtube, call transcribe_youtube_video
    # if non-youtube, call scrape_link

    # get the text, then go to summarise text

    # after summarise text, go to embeddings

    # after embeddings, then okey

    if _is_youtube_link(metadata.url):
        text = transcribe_youtube_video(metadata.url)
    else:
        text = scrape_link(metadata.url)
        print(f"Scraped text: {text}")  # Print first 100 characters for debugging

    print(f"Processing link: {metadata.url}")
    time.sleep(5)
    print(f"Finished processing link: {metadata.url}")
    pass

def _is_youtube_link(link: str) -> bool:
    """
    Check if the link is a YouTube link using regex.
    Handles various YouTube URL formats including mobile, embedded, etc.
    """
    youtube_patterns = [
        r'(?:https?://)?(?:www\.)?youtube\.com/watch\?v=[\w-]+',
        r'(?:https?://)?(?:www\.)?youtube\.com/embed/[\w-]+',
        r'(?:https?://)?(?:www\.)?youtube\.com/v/[\w-]+',
        r'(?:https?://)?(?:www\.)?youtube\.com/c/[\w-]+',
        r'(?:https?://)?(?:www\.)?youtube\.com/channel/[\w-]+',
        r'(?:https?://)?(?:www\.)?youtube\.com/user/[\w-]+',
        r'(?:https?://)?(?:m\.)?youtube\.com/watch\?v=[\w-]+',
        r'(?:https?://)?youtu\.be/[\w-]+',
    ]
    
    for pattern in youtube_patterns:
        if re.match(pattern, link, re.IGNORECASE):
            return True
    
    return False