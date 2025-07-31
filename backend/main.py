import datetime
from typing import Optional
from fastapi import FastAPI, Request, BackgroundTasks
#change 
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from contextlib import asynccontextmanager
import asyncio
import uuid

from backend.services.EmbeddingsService import EmbeddingsInfo
# from backend.services.WebScraperService import scrape_
from backend.model.db import *
from backend.services.service import process_link

class UserRequest(BaseModel):
    sharer: str
    publish_to: str
    link: str
    tags: list[str]

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    print("Starting up...")
    if not initialize_database():
        print("Database initialization failed. Exiting application.")
        exit(1)
    yield
    # Shutdown (if you need cleanup)
    print("Shutting down...")

app = FastAPI(lifespan=lifespan)

# Add CORS middleware---------changed
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],  # Allow your frontend origins
    allow_credentials=True,
    allow_methods=["*"],  # Allow all methods
    allow_headers=["*"],  # Allow all headers
)

# GET endpoint
@app.get("/")
def read_root():
    return {"message": "Welcome to the FastAPI app!"}

@app.get("/links")
def get_all_links(link_id: Optional[str] = None):
    # 
    if link_id:
        metadata = get_metadata_by_id(link_id)
        return metadata
    else:
        metadatas = get_all_metadata()
        return metadatas

@app.get("/similar/{link_id}")
def get_similar_links(link_id: str):
    """
    Get similar links based on the provided link_id.
    """
    similar_links = get_similar_links_by_cosine_similarity(link_id)
    return similar_links

@app.get("/pairwise_closeness")
def get_all_pairwise_closeness():
    """
    Get all pairwise closeness scores.
    """
    pairwise_closeness = get_average_embedding_similarity_pairs()
    return pairwise_closeness

@app.get("/force_recalculate")
def force_recalculate():
    calculate_all_pairwise_embedding_closeness()
    return {"message": "Pairwise closeness recalculated."}

# POST endpoint
@app.post("/upload")
async def create_item(userRequest: UserRequest, background_tasks: BackgroundTasks):
    # save metadata
    # TODO: Scrape title somehow
    metadata = MetaData(
        link_id=str(uuid.uuid4()),
        url=userRequest.link,
        published_to=userRequest.publish_to,
        time_published=datetime.datetime.now(),
        sharer=userRequest.sharer,
        tags=userRequest.tags,
        summary_link=None,  # Assuming summary_link is not provided in the request
    )
    save_meta_data(metadata)

    # async function that we do not wait for
    background_tasks.add_task(process_link, metadata)

    return {"message": "Metadata saved successfully", "link_id": metadata.link_id}

@app.post("/slackbot_callback")
def slackbot_callback(request: Request):
    """
    This endpoint is called by the Slack bot to process messages.
    """
    # Extract the JSON body from the request
    body = request.json()
    
    # Process the body as needed
    print(f"Received Slackbot callback with body: {body}")
    
    # Here you can implement logic to handle the callback, such as saving data or triggering other actions
    
    return {"message": "Slackbot callback processed successfully"}