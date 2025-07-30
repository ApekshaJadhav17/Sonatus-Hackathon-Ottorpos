import datetime
import psycopg2
from psycopg2.extras import RealDictCursor
from pydantic import BaseModel, field_validator

from backend.services.EmbeddingsService import EmbeddingsInfo

class MetaData(BaseModel):
    link_id: str
    url: str
    published_to: str
    time_published: datetime.datetime
    sharer: str
    tags: list[str] = []
    summary_link: str | None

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