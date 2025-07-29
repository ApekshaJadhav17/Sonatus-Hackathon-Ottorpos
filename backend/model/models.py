import datetime
from pydantic import BaseModel

class MetaData(BaseModel):
    uuid:str
    url: str
    published_to: str
    time_published: datetime
    sharer: str
    summary_link: str | None


def save_meta_data(metadata: MetaData):
    # write this to the database