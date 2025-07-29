from selenium import webdriver
from selenium.webdriver.chrome.service import Service
from selenium.webdriver.chrome.options import Options
from webdriver_manager.chrome import ChromeDriverManager
import time
from bs4 import BeautifulSoup


def transcribe_youtube_video(link:str):
    print(f"Transcribing YouTube video: {link}")
    pass

def scrape_link(link: str) -> str:
    print(f"Scraping link: {link}")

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
            return largest.get_text(separator="\n", strip=True)
        else:
            return soup.get_text(separator="\n", strip=True)

    finally:
        driver.quit()

def summarise_text(text:str):
    pass

