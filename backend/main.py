import datetime
from fastapi import FastAPI, Request
from pydantic import BaseModel

from backend.services.EmbeddingsService import EmbeddingsInfo
from backend.services.WebScraperService import scrape_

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
@app.post("/embedding/")
def create_item(userRequest: UserRequest):
    # save metadata


  