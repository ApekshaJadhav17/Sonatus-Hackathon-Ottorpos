from pydantic import BaseModel
from sentence_transformers import SentenceTransformer
import re
import uuid

# 384 dimensional
MODEL = SentenceTransformer('sentence-transformers/all-MiniLM-L6-v2')
# embeddings = model.encode(sentences)

class EmbeddingsInfo(BaseModel):
    uuid: str
    embeddings: list[float]
    tags: list[str]
    paragraph: str

def get_embeddings(text:str,tags:list[str], model:str)->list[EmbeddingsInfo]:
    """
    Given full text, chunk and get embeddings. 
    This returns EmbeddingsInfo
    """
    embeddings = []

    paragraphs = [p.strip() for p in re.split(r'\n+', text) if p.strip()]

    for paragraph in paragraphs:
        embeddings_info = _chunk_and_emb(paragraph, tags, model)
        if embeddings_info:
            embeddings.append(embeddings_info)

    return embeddings

def _chunk_and_emb(paragraph: str, tags:list[str], model: str)->EmbeddingsInfo:
    # chunk and emb a summary
    if not paragraph.strip():
        return None

    embeddings = MODEL.encode(paragraph)
    unique_id = str(uuid.uuid4())

    return EmbeddingsInfo(
        uuid=unique_id,
        embeddings=embeddings.tolist(),  
        tags=tags,
        paragraph=paragraph
    )

