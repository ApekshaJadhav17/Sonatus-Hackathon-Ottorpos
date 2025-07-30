import datetime
import psycopg2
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
        
        # Create metadata table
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

        # Create embeddings table
        create_embeddings_table = """
        CREATE TABLE IF NOT EXISTS embeddings (
            link_id VARCHAR(255) NOT NULL,
            uuid VARCHAR(255) NOT NULL,
            embeddings FLOAT8[384] NOT NULL,
            tag TEXT NOT NULL,
            paragraph TEXT NOT NULL,
            PRIMARY KEY (uuid)
        );
        """

        cursor.execute(create_embeddings_table)

        # Create index on embeddings 
        create_index_query = """
        CREATE INDEX IF NOT EXISTS idx_embeddings_uuid ON embeddings (uuid);
        """
        cursor.execute(create_index_query)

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

def get_similar_links(link_id: str, n: int = 5) -> list[tuple[str, float]]:
    """
    Find n most similar distinct link_ids based on embeddings using cosine similarity
    Returns list of (link_id, avg_similarity_score) tuples
    """
    conn = get_db_connection()
    if not conn:
        print("Failed to connect to database")
        return []
    
    try:
        cursor = conn.cursor()
        
        # Get all embeddings for the source link_id
        source_query = """
        SELECT embeddings FROM embeddings 
        WHERE link_id = %s
        """
        cursor.execute(source_query, (link_id,))
        source_embeddings = cursor.fetchall()
        
        if not source_embeddings:
            print(f"No embeddings found for link_id: {link_id}")
            return []
        
        # Calculate average embedding for the source link
        source_vectors = np.array([row['embeddings'] for row in source_embeddings])
        avg_source_embedding = np.mean(source_vectors, axis=0).tolist()
        
        # Get all embeddings grouped by link_id (excluding the source link_id)
        all_embeddings_query = """
        SELECT link_id, embeddings FROM embeddings 
        WHERE link_id != %s
        """
        cursor.execute(all_embeddings_query, (link_id,))
        all_embeddings = cursor.fetchall()
        
        if not all_embeddings:
            print("No other embeddings found for comparison")
            return []
        
        # Group embeddings by link_id and calculate similarities
        link_embeddings = {}
        for row in all_embeddings:
            link_id_key = row['link_id']
            if link_id_key not in link_embeddings:
                link_embeddings[link_id_key] = []
            link_embeddings[link_id_key].append(row['embeddings'])
        
        # Calculate average similarity for each link_id
        similarities = []
        for target_link_id, embeddings_list in link_embeddings.items():
            # Calculate average embedding for this link_id
            target_vectors = np.array(embeddings_list)
            avg_target_embedding = np.mean(target_vectors, axis=0)
            
            # Calculate cosine similarity
            source_norm = np.linalg.norm(avg_source_embedding)
            target_norm = np.linalg.norm(avg_target_embedding)
            
            if source_norm == 0 or target_norm == 0:
                similarity = 0.0
            else:
                cosine_similarity = np.dot(avg_source_embedding, avg_target_embedding) / (source_norm * target_norm)
                similarity = float(cosine_similarity)
            
            similarities.append((target_link_id, similarity))
        
        # Sort by similarity (descending) and limit results
        similarities.sort(key=lambda x: x[1], reverse=True)
        similar_links = similarities[:n]
        
        print(f"Found {len(similar_links)} similar distinct link_ids for {link_id}")
        return similar_links
        
    except psycopg2.Error as e:
        print(f"Error finding similar links: {e}")
        return []
    finally:
        cursor.close()
        conn.close()


def get_similar_links_with_metadata(link_id: str, n: int = 5) -> list[dict]:
    """
    Find n most similar distinct link_ids and return with their metadata
    Returns list of dictionaries with metadata and similarity scores
    """
    similar_links = get_similar_links(link_id, n)
    
    if not similar_links:
        return []
    
    conn = get_db_connection()
    if not conn:
        print("Failed to connect to database")
        return []
    
    try:
        cursor = conn.cursor()
        
        # Get metadata for the similar link_ids
        link_ids = [link[0] for link in similar_links]
        similarity_dict = {link[0]: link[1] for link in similar_links}
        
        placeholders = ','.join(['%s'] * len(link_ids))
        metadata_query = f"""
        SELECT * FROM metadata 
        WHERE link_id IN ({placeholders})
        """
        
        cursor.execute(metadata_query, link_ids)
        metadata_rows = cursor.fetchall()
        
        results = []
        for row in metadata_rows:
            result = {
                'link_id': row['link_id'],
                'url': row['url'],
                'published_to': row['published_to'],
                'time_published': row['time_published'],
                'sharer': row['sharer'],
                'tags': [tag.strip() for tag in row['tags'].split(',')] if row['tags'] else [],
                'summary_link': row['summary_link'],
                'similarity_score': similarity_dict[row['link_id']]
            }
            results.append(result)
        
        # Sort by similarity score (descending)
        results.sort(key=lambda x: x['similarity_score'], reverse=True)
        
        return results
        
    except psycopg2.Error as e:
        print(f"Error getting similar links with metadata: {e}")
        return []
    finally:
        cursor.close()
        conn.close()

def save_embeddings_to_db(embeddings_list: list[EmbeddingsInfo]) -> bool:
    """Save embeddings to database"""
    conn = get_db_connection()
    if not conn:
        print("Failed to connect to database")
        return False
    
    try:
        cursor = conn.cursor()
        
        for embedding_info in embeddings_list:
            # Validate embedding dimensions
            if len(embedding_info.embeddings) != 384:
                print(f"Warning: Embedding has {len(embedding_info.embeddings)} dimensions, expected 384")
                continue
                
            insert_query = """
            INSERT INTO embeddings (link_id, uuid, embeddings, tag, paragraph)
            VALUES (%s, %s, %s, %s, %s)
            ON CONFLICT (uuid) DO UPDATE SET
                link_id = EXCLUDED.link_id,
                embeddings = EXCLUDED.embeddings,
                tag = EXCLUDED.tag,
                paragraph = EXCLUDED.paragraph;
            """
            
            cursor.execute(insert_query, (
                embedding_info.link_id,  # Add link_id here
                embedding_info.uuid,
                embedding_info.embeddings,  # PostgreSQL will handle the array conversion
                embedding_info.tag,
                embedding_info.paragraph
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