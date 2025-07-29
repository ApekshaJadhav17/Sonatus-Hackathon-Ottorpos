from pydantic import BaseModel

class EmbeddingsInfo(BaseModel):
    uuid: str
    embeddings: list[float]
    tags: list[str]
def get_embeddings(text:str, model:str)->list[EmbeddingsInfo]:
    """
    Given full text, chunk and get embeddings. 
    This returns EmbeddingsInfo
    """
    pass

def _chunk_and_emb(paragraph: str, model: str)->EmbeddingsInfo:
    pass

