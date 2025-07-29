import datetime
from fastapi import FastAPI, Request
from pydantic import BaseModel

import uuid

from backend.services.EmbeddingsService import EmbeddingsInfo
# from backend.services.WebScraperService import scrape_
from backend.model.models import save_meta_data, MetaData

app = FastAPI()

# Define a simple data model for POST requests

class UserRequest(BaseModel):
    sharer: str
    publish_to: str
    link: str
    tags: list[str]



# GET endpoint
@app.get("/")
def read_root():
    return {"message": "Welcome to the FastAPI app!"}

# POST endpoint
@app.post("/upload")
def create_item(userRequest: UserRequest):
    # save metadata
    metadata = MetaData(
        uuid=str(uuid.uuid4()),
        url=userRequest.link,
        published_to=userRequest.publish_to,
        time_published=datetime.datetime.now(),
        sharer=userRequest.sharer,
        summary_link=None  # Assuming summary_link is not provided in the request
    )
    save_meta_data(metadata)
    return {"message": "Metadata saved successfully", "uuid": metadata.uuid}

  