import datetime
from fastapi import FastAPI, Request
from pydantic import BaseModel

import uuid

from backend.services.EmbeddingsService import EmbeddingsInfo
# from backend.services.WebScraperService import scrape_
from backend.model.db import *

app = FastAPI()
# @app.on_event("startup")
# def startup_event():
#     """Initialize the database on startup"""
#     if not initialize_database():
#         print("Database initialization failed. Exiting application.")
#         exit(1)

class UserRequest(BaseModel):
    sharer: str
    publish_to: str
    link: str
    tags: list[str]

# GET endpoint
@app.get("/")
def read_root():
    return {"message": "Welcome to the FastAPI app!"}

@app.get("/links")
def get_all_links():
    # 
    
    _ = get_all_metadata()
    print(_)
    return {"message": "This endpoint will return links."}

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

    # I want to call an async function, but dont care bout waiting for it

    return {"message": "Metadata saved successfully", "uuid": metadata.uuid}


@app.post("/slackbot_callback")
async def slackbot_callback(request: Request):
    """
    This endpoint is called by the Slack bot to process messages.
    """
    # Extract the JSON body from the request
    body = await request.json()

    # Log the received body
    print(f"Received Slackbot callback with body: {body}")

    # Handle the Slack URL verification challenge
    if body.get("type") == "url_verification":
        return {"challenge": body.get("challenge")}

    # Process the data (e.g., save to database or log it)
    if "link" in body and "tags" in body:
        print(f"Link: {body['link']}, Tags: {body['tags']}, Channel: {body['channel']}")

    # Process other event types as needed
    # Example: Handle message events or other Slack events here

    return {"message": "Slackbot callback processed successfully"}

    # Process the data (e.g., save to database or log it)
    if "link" in body and "tags" in body:
        print(f"Link: {body['link']}, Tags: {body['tags']}, Channel: {body['channel']}")

    return {"message": "Data processed successfully"}


# @app.post("/slackbot_callback")
# def slackbot_callback(request: Request):
#     """
#     This endpoint is called by the Slack bot to process messages.
#     """
#     # Extract the JSON body from the request
#     body = request.json()
    
#     # Process the body as needed
#     print(f"Received Slackbot callback with body: {body}")
    
#     # Here you can implement logic to handle the callback, such as saving data or triggering other actions
    
#     return {"message": "Slackbot callback processed successfully"}


