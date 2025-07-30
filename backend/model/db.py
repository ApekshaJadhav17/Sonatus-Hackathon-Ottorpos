import datetime
import psycopg2
from pgvector.psycopg2 import register_vector
from psycopg2.extras import RealDictCursor
from pydantic import BaseModel, field_validator
import numpy as np

from backend.services.EmbeddingsService import EmbeddingsInfo

class MetaData(BaseModel):
    link_id: str
    url: str
    published_to: str
    time_published: datetime.datetime
    sharer: str
    tags: list[str] = []
    # this will be added later after web scraping
    summary_link: str | None
    title:str | None = None 

class AverageEmbeddings(BaseModel):
    link_id:str
    avg_embeddings: list[float]

class AverageEmbeddingSimilarityPair(BaseModel):
    link_id_1: str
    link_id_2: str
    similarity_score: float


def get_db_connection():
    """Create and return a database connection"""
    try:
        conn = psycopg2.connect(
            host="localhost",
            database="ottorpus",
            user="postgres",
            password="password",
            cursor_factory=RealDictCursor
        )
        register_vector(conn)  # Register pgvector extension
        return conn
    except psycopg2.Error as e:
        print(f"Error connecting to database: {e}")
        return None

def initialize_database():
    """Initialize database tables - call this at startup"""
    conn = get_db_connection()
    if not conn:
        print("Failed to connect to database for initialization")
        return False
    
    try:
        cursor = conn.cursor()
        
        # ========================== METADATA TABLE ===========================
        create_table_query = """
        CREATE TABLE IF NOT EXISTS metadata (
            link_id VARCHAR(255) PRIMARY KEY,
            url TEXT NOT NULL,
            published_to VARCHAR(255),
            time_published TIMESTAMP,
            sharer VARCHAR(255),
            summary_link TEXT,
            title VARCHAR(255),
            tags TEXT
        );
        """
        cursor.execute(create_table_query)

        # ========================== EMBEDDINGS TABLE ===========================
        create_embeddings_table = """
        CREATE TABLE IF NOT EXISTS embeddings (
            link_id VARCHAR(255) NOT NULL,
            uuid VARCHAR(255) NOT NULL,
            embeddings VECTOR(384) NOT NULL,
            tag TEXT NOT NULL,
            paragraph TEXT NOT NULL,
            PRIMARY KEY (uuid)
        );
        """

        cursor.execute(create_embeddings_table)

        # ========================== EMBEDDING INDEX TABLE ===========================
        create_index_query = """
        CREATE INDEX IF NOT EXISTS idx_embeddings_uuid ON embeddings (uuid);
        """
        cursor.execute(create_index_query)

        # ========================== AVERAGE TABLE ===========================
        create_avg_table_query = """
        CREATE TABLE IF NOT EXISTS average_embeddings (
            link_id VARCHAR(255) PRIMARY KEY,
            avg_embeddings VECTOR(384) NOT NULL
        );
        """
        cursor.execute(create_avg_table_query)


        # # ========================== AVERAGE EMBEDDING SIMILARITY PAIR TABLE ===========================
        # create_avg_similarity_pair_table_query = """
        # CREATE TABLE IF NOT EXISTS average_embedding_similarity_pairs (
        #     link_id_1 VARCHAR(255) NOT NULL,
        #     link_id_2 VARCHAR(255) NOT NULL,
        #     similarity_score VECTOR NOT NULL, 
        #     PRIMARY KEY (link_id_1, link_id_2)
        # );
        # """
        # cursor.execute(create_avg_similarity_pair_table_query)

        
        
        conn.commit()
        print("Database tables initialized successfully")
        return True
        
    except psycopg2.Error as e:
        print(f"Error initializing database: {e}")
        return False
    finally:
        cursor.close()
        conn.close()

def update_metadata(link_id: str, info: dict):
    """
    Update specific fields of metadata for a given link_id
    
    Args:
        link_id: The link_id to update
        info: Dictionary containing fields to update (e.g., {'title': 'New Title', 'summary_link': 'link'})
    
    Raises:
        ValueError: If link_id doesn't exist in database
    """
    conn = get_db_connection()
    if not conn:
        raise RuntimeError("Failed to connect to database")
    
    try:
        cursor = conn.cursor()
        
        check_query = "SELECT 1 FROM metadata WHERE link_id = %s"
        cursor.execute(check_query, (link_id,))
        
        if not cursor.fetchone():
            raise ValueError(f"Link ID '{link_id}' does not exist in database")
        
        # Build dynamic update query based on provided fields
        allowed_fields = {'url', 'published_to', 'time_published', 'sharer', 'tags', 'summary_link', 'title'}
        update_fields = []
        update_values = []
        
        for field, value in info.items():
            if field not in allowed_fields:
                print(f"Warning: Field '{field}' is not a valid metadata field, skipping")
                continue
                
            update_fields.append(f"{field} = %s")
            
            # Handle tags specially (convert list to CSV string)
            if field == 'tags' and isinstance(value, list):
                value = ','.join(value) if value else None
            
            update_values.append(value)
        
        if not update_fields:
            print("No valid fields to update")
            return True
        
        # Execute update query
        update_query = f"""
        UPDATE metadata 
        SET {', '.join(update_fields)}
        WHERE link_id = %s
        """
        
        update_values.append(link_id)  # Add link_id for WHERE clause
        cursor.execute(update_query, update_values)
        
        conn.commit()
        print(f"Successfully updated metadata for link_id: {link_id}")
        return True
        
    except psycopg2.Error as e:
        print(f"Error updating metadata: {e}")
        conn.rollback()
        raise RuntimeError(f"Database error: {e}")
    finally:
        cursor.close()
        conn.close()

def get_all_metadata():
    """Retrieve all metadata from the database"""
    conn = get_db_connection()
    if not conn:
        return []
    
    try:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM metadata;")
        rows = cursor.fetchall()
        
        # Convert tags from CSV string back to list
        result = []
        for row in rows:
            row_dict = dict(row)
            if row_dict['tags']:
                row_dict['tags'] = [tag.strip() for tag in row_dict['tags'].split(',')]
            else:
                row_dict['tags'] = []
            result.append(MetaData(**row_dict))
        
        return result
        
    except psycopg2.Error as e:
        print(f"Error retrieving metadata: {e}")
        return []
    finally:
        cursor.close()
        conn.close()

def save_meta_data(metadata: MetaData):
    """Save metadata to the database"""
    conn = get_db_connection()
    if not conn:
        return False
    
    try:
        cursor = conn.cursor()
        
        # Convert tags list to CSV string for storage
        tags_csv = ','.join(metadata.tags) if metadata.tags else None
        
        # Insert metadata
        insert_query = """
        INSERT INTO metadata (link_id, url, published_to, time_published, sharer, tags, summary_link)
        VALUES (%s, %s, %s, %s, %s, %s, %s)
        ON CONFLICT (link_id) DO UPDATE SET
            url = EXCLUDED.url,
            published_to = EXCLUDED.published_to,
            time_published = EXCLUDED.time_published,
            sharer = EXCLUDED.sharer,
            tags = EXCLUDED.tags,
            summary_link = EXCLUDED.summary_link;
        """
        
        cursor.execute(insert_query, (
            metadata.link_id,
            metadata.url,
            metadata.published_to,
            metadata.time_published,
            metadata.sharer,
            tags_csv,
            metadata.summary_link
        ))
        
        conn.commit()
        print(f"Successfully saved metadata for link_id: {metadata.link_id}")
        return True
        
    except psycopg2.Error as e:
        print(f"Error saving metadata: {e}")
        conn.rollback()
        return False
    finally:
        cursor.close()
        conn.close()

def _get_cosine_similarity(vec1, vec2):
    raise NotImplementedError("This function is deprecated! Use the one in EmbeddingsService.py instead")
    if not isinstance(vec1, np.ndarray):
        vec1 = np.array(vec1)
    if not isinstance(vec2, np.ndarray):
        vec2 = np.array(vec2)

    # Check for zero vectors
    norm1 = np.linalg.norm(vec1)
    norm2 = np.linalg.norm(vec2)
    print("x3")

    if norm1 == 0 or norm2 == 0:
        # Handle cases where one or both vectors are zero vectors.
        # Cosine similarity is undefined, or often treated as 0 or 1 depending on context.
        # For embeddings, often 0 is a reasonable default if they are dissimilar,
        # or raise an error if this state indicates a problem.
        print(f"Warning: Zero vector encountered in cosine similarity calculation. Norms: {norm1}, {norm2}")
        return 0.0 # Or raise ValueError("Cannot calculate cosine similarity with a zero vector")
    print("x4")

    dot_product = np.dot(vec1, vec2)
    print("x5")

    similarity = dot_product / (norm1 * norm2)
    return similarity

# def calculate_pairwise_embedding_closeness(target_link_id:str):
#     """
#     For this link id, calculate pairwise closeness of all embeddings in the db with different link id
#     """
#     print("=============================================================")
#     print(f"Starting to calculate pairwise closeness for link_id: {target_link_id}")
#     conn = get_db_connection()
#     if not conn:
#         print("Failed to connect to database for closeness calculation.")
#         return []

#     calculated_similarities: list[AverageEmbeddingSimilarityPair] = []

#     try:
#         cursor = conn.cursor()

#         # 1. Retrieve target_link_id's average embedding
#         cursor.execute("SELECT avg_embeddings FROM average_embeddings WHERE link_id = %s;", (target_link_id,))
#         target_avg_embedding_row = cursor.fetchone()

#         if not target_avg_embedding_row:
#             print(f"Error: Average embedding not found for target_link_id: {target_link_id}")
#             return []
#         print(type(target_avg_embedding_row), len(target_avg_embedding_row))
#         target_avg_embedding = target_avg_embedding_row['avg_embeddings'] # The embedding array

#         # 2. Retrieve all other link_ids' average embeddings
#         cursor.execute("SELECT link_id, avg_embeddings FROM average_embeddings WHERE link_id != %s;", (target_link_id,))

#         other_avg_embeddings_rows = cursor.fetchall()
#         if not other_avg_embeddings_rows:
#             print("No other average embeddings found in database to compare against.")
#             return []

#         # 3. Calculate cosine similarity and prepare for saving
#         insert_similarity_query = """
#         INSERT INTO average_embedding_similarity_pairs (link_id_1, link_id_2, similarity_score)
#         VALUES (%s, %s, %s)
#         ON CONFLICT (link_id_1, link_id_2) DO UPDATE SET
#             similarity_score = EXCLUDED.similarity_score;
#         """

#         for other_link_id, other_avg_embedding in other_avg_embeddings_rows:
#             score = _get_cosine_similarity(target_avg_embedding, other_avg_embedding)
#             print(f"Score calc was {score:.4f} for {target_link_id} and {other_link_id}")
#             # Ensure consistent order for composite primary key (link_id_1 always smaller than link_id_2)
#             if target_link_id < other_link_id:
#                 id1, id2 = target_link_id, other_link_id
#             else:
#                 id1, id2 = other_link_id, target_link_id

#             similarity_obj = AverageEmbeddingSimilarityPair(
#                 link_id_1=id1,
#                 link_id_2=id2,
#                 similarity_score=score
#             )
#             calculated_similarities.append(similarity_obj)

#             cursor.execute(insert_similarity_query, (
#                 similarity_obj.link_id_1,
#                 similarity_obj.link_id_2,
#                 similarity_obj.similarity_score
#             ))
#             print(f"  - Similarity between {target_link_id} and {other_link_id}: {score:.4f}")

#         conn.commit()
#         print(f"Calculated and saved {len(calculated_similarities)} pairwise closeness scores for {target_link_id}.")
#         return calculated_similarities

#     except Exception as e:
#         print(f"Error calculating pairwise closeness: {e}")
#         conn.rollback()
#         return []
#     finally:
#         if conn:
#             conn.close()


def get_similar_links_by_cosine_similarity(link_id: str, n: int = 5) -> list[tuple[str, float]]:
    """
    Find n most similar distinct link_ids based on average_embeddings using cosine similarity.
    Leverages pgvector for efficient similarity search.
    Returns list of (link_id, similarity_score) tuples.
    """
    print(f"Finding top {n} similar links for link_id: {link_id}")
    conn = get_db_connection()
    if not conn:
        print("Failed to connect to database for similarity search.")
        return []
  
    similar_links: list[tuple[str, float]] = []

    try:
        cursor = conn.cursor()

        # SQL Query to find similar links
        # 1. Select the target link's embedding.
        # 2. Join with other links and calculate cosine similarity using '<=>' operator.
        #    Remember, (A <=> B) gives 1 - cosine_similarity. So, 1 - (A <=> B) gives cosine_similarity.
        # 3. Exclude the target link itself from the results.
        # 4. Order by similarity in descending order.
        # 5. Limit to 'n' results.

        query = """
        SELECT
            ae2.link_id,
            (1 - (ae1.avg_embeddings <=> ae2.avg_embeddings)) AS similarity_score
        FROM
            average_embeddings ae1,
            average_embeddings ae2
        WHERE
            ae1.link_id = %s AND ae1.link_id != ae2.link_id
        ORDER BY
            similarity_score DESC
        LIMIT %s;
        """

        cursor.execute(query, (link_id, n))
        results = cursor.fetchall()

        if not results:
            print(f"No similar links found for {link_id}.")
            return []

        for row in results:
            # If using RealDictCursor, access by column name
            similar_links.append((row['link_id'], row['similarity_score']))
            print(f" - Similar link: {row['link_id']} (Score: {row['similarity_score']:.4f})")

        print(f"Found {len(similar_links)} similar links for {link_id}.")
        return similar_links

    except Exception as e:
        print(f"Error getting similar links for {link_id}: {e}")
        # No rollback needed for SELECT queries
        return []
    finally:
        if conn:
            conn.close()



def get_similar_links_with_metadata(link_id: str, n: int = 5) -> list[dict]:
    """
    Find n most similar distinct link_ids and return with their metadata
    Returns list of dictionaries with metadata and similarity scores
    """
    raise NotImplementedError("This function is deprecated!")
   

def save_embeddings_to_db(embeddings_list: list[EmbeddingsInfo]) -> bool:
    """
    This does two things
    1. Save embeddings as is into the embeddings table
    2. Averages embeddings, saves it into average_embeddings table
    """
    conn = get_db_connection()
    if not conn:
        print("Failed to connect to database")
        return False
    
    try:
        cursor = conn.cursor()

        all_embeddings: list[np.ndarray] = []
        
        for embedding_info in embeddings_list:
            # Validate embedding dimensions
            if len(embedding_info.embeddings) != 384:
                print(f"Warning: Embedding has {len(embedding_info.embeddings)} dimensions, expected 384")
                continue
            
            # Convert embeddings to proper format for pgvector
            embeddings_vector = np.array(embedding_info.embeddings, dtype=np.float32)
                
            insert_query = """
            INSERT INTO embeddings (link_id, uuid, embeddings, tag, paragraph)
            VALUES (%s, %s, %s::vector, %s, %s)
            ON CONFLICT (uuid) DO UPDATE SET
                link_id = EXCLUDED.link_id,
                embeddings = EXCLUDED.embeddings,
                tag = EXCLUDED.tag,
                paragraph = EXCLUDED.paragraph;
            """
            
            cursor.execute(insert_query, (
                embedding_info.link_id,
                embedding_info.uuid,
                embeddings_vector.tolist(),  # Convert to list for PostgreSQL
                embedding_info.tag,
                embedding_info.paragraph
            ))

            all_embeddings.append(embeddings_vector)

        # Calculate average embeddings
        if all_embeddings:
            avg_embeddings = np.mean(all_embeddings, axis=0).astype(np.float32)
            
            # Insert or update average embeddings
            avg_insert_query = """
            INSERT INTO average_embeddings (link_id, avg_embeddings)
            VALUES (%s, %s::vector)
            ON CONFLICT (link_id) DO UPDATE SET
                avg_embeddings = EXCLUDED.avg_embeddings;
            """
            
            cursor.execute(avg_insert_query, (
                embeddings_list[0].link_id,  # Use the first link_id
                avg_embeddings.tolist()  # Convert to list for PostgreSQL
            ))
        
        conn.commit()
        print(f"Successfully saved {len(embeddings_list)} embeddings to database")
        return True
        
    except psycopg2.Error as e:
        print(f"Error saving embeddings to database: {e}")
        conn.rollback()
        return False
    finally:
        cursor.close()
        conn.close()