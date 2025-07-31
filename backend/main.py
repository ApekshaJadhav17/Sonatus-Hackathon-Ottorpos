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
from backend.services.service import process_link, slack_notify_event

class UserRequest(BaseModel):
    sharer: str
    publish_to: str
    link: str
    tags: list[str]

class EventRequest(BaseModel):
    # Main diff is string, can do month/day time
    sharer: str
    name: str
    description: str
    start_time: str
    end_time: str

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


# GET Events
@app.get("/events")
def get_events():
    """
    Get all events.
    """
    events = get_all_events()
    return events

# GET Upcoming
@app.get("/upcoming_events")
def get_upcoming_events():
    """
    Get all upcoming events.
    """
    upcoming_events = get_upcoming_events_from_db()
    return upcoming_events

# POST Event
@app.post("/events")
def create_event(eventRequest: EventRequest):
    """
    Create a new event.
    """
    event_id = str(uuid.uuid4())

    dt_start_time = _parse_datetime_string(eventRequest.start_time)
    dt_end_time = _parse_datetime_string(eventRequest.end_time)

    event = Event(
        event_id=event_id,
        name=eventRequest.name,
        description=eventRequest.description,
        start_time=dt_start_time,
        end_time=dt_end_time,
        sharer=eventRequest.sharer,
    )
    insert_event(event)
    slack_link = slack_notify_event(event)
    update_event(event_id, {"slack_link": slack_link})
    return {"message": "Event created successfully", "event_id": event_id}


def _parse_datetime_string(date_time_str: str, year: int = 2025) -> datetime:
    """
    Convert date/time string in format "MM/DD HH:MM" to datetime object.
    
    Args:
        date_time_str: String in format "12/7 15:00" (month/day hour:minute)
        year: Year to use (default 2025)
    
    Returns:
        datetime object
    
    Examples:
        "12/7 15:00" -> December 7, 2025 at 3:00 PM
        "1/15 09:30" -> January 15, 2025 at 9:30 AM
    """
    try:
        # Split date and time parts
        date_part, time_part = date_time_str.strip().split(' ')
        
        # Parse date (month/day)
        month, day = map(int, date_part.split('/'))
        
        # Parse time (hour:minute)
        hour, minute = map(int, time_part.split(':'))
        
        # Create datetime object
        return datetime.datetime(year, month, day, hour, minute)
        
    except ValueError as e:
        raise ValueError(f"Invalid date/time format: {date_time_str}. Expected format: 'MM/DD HH:MM'") from e