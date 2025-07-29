import time
from backend.model.db import MetaData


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
    print(f"Processing link: {metadata.url}")
    time.sleep(5)
    print(f"Finished processing link: {metadata.url}")
    pass