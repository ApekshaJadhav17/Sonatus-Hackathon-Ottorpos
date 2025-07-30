from pydantic import BaseModel
from sentence_transformers import SentenceTransformer
import re
import uuid

# 384 dimensional
MODEL = SentenceTransformer('sentence-transformers/all-MiniLM-L6-v2')
# embeddings = model.encode(sentences)

class EmbeddingsInfo(BaseModel):
    link_id: str
    uuid: str
    embeddings: list[float]
    tag: str
    paragraph: str

def get_embeddings(text:str,tags:list[str], link_id:str)->list[EmbeddingsInfo]:
    """
    Given full text, chunk and get embeddings. 
    This returns EmbeddingsInfo
    """
    embeddings = []

    paragraphs = [p.strip() for p in re.split(r'\n+', text) if p.strip()]

    for paragraph in paragraphs:
        embeddings_info = _chunk_and_emb(link_id, paragraph, tags)
        if embeddings_info:
            embeddings.extend(embeddings_info)

    return embeddings

def _chunk_and_emb(link_id:str, paragraph: str, tags:list[str])->list[EmbeddingsInfo]:
    # chunk and emb a summary
    if not paragraph.strip():
        return None

    embeddings = MODEL.encode(paragraph)

    embedding_info_list = []
    # goes from ai,cloud,swe to separated embeddings
    for tag in tags:
        if not tag.strip():
            continue
        new_embedding = EmbeddingsInfo(
            link_id=link_id,
            uuid=str(uuid.uuid4()),
            embeddings=embeddings.tolist(),  # Convert numpy array to list
            tag=tag.strip(),
            paragraph=paragraph.strip()
        )
        embedding_info_list.append(new_embedding)

    return embedding_info_list

