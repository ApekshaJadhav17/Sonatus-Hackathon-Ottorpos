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

class Event(BaseModel):
    event_id:str
    name:str
    description: str
    start_time: datetime.datetime
    end_time: datetime.datetime
    sharer: str
    slack_link: str | None = None


def get_db_connection():
    """Create and return a database connection"""
    try:
        conn = psycopg2.connect(
            host="localhost",
            database="ottorpus",
            user="postgres",
            password="Postgres@17",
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


        # ========================== AVERAGE EMBEDDING SIMILARITY PAIR TABLE ===========================
        create_avg_similarity_pair_table_query = """
        CREATE TABLE IF NOT EXISTS average_embedding_similarity_pairs (
            link_id_1 VARCHAR(255) NOT NULL,
            link_id_2 VARCHAR(255) NOT NULL,
            similarity_score FLOAT NOT NULL, 
            PRIMARY KEY (link_id_1, link_id_2)
        );
        """
        cursor.execute(create_avg_similarity_pair_table_query)

        # ========================== EVENTS TABLE ===========================
        create_events_table = """
        CREATE TABLE IF NOT EXISTS events (
            event_id VARCHAR(255) PRIMARY KEY,
            name VARCHAR(255) NOT NULL,
            description TEXT,
            start_time TIMESTAMP NOT NULL,
            end_time TIMESTAMP NOT NULL,
            sharer VARCHAR(255) NOT NULL,
            slack_link TEXT
        );
        """
        cursor.execute(create_events_table)
        
        conn.commit()
        print("Database tables initialized successfully")
        return True
        
    except psycopg2.Error as e:
        print(f"Error initializing database: {e}")
        return False
    finally:
        cursor.close()
        conn.close()

def update_event(event_id: str, info: dict):
    """
    Update specific fields of an event for a given event_id
    
    Args:
        event_id: The event_id to update
        info: Dictionary containing fields to update (e.g., {'slack_link': 'https://...', 'name': 'New Name'})
    
    Raises:
        ValueError: If event_id doesn't exist in database
    """
    conn = get_db_connection()
    if not conn:
        raise RuntimeError("Failed to connect to database")
    
    try:
        cursor = conn.cursor()
        
        # Check if event exists
        check_query = "SELECT 1 FROM events WHERE event_id = %s"
        cursor.execute(check_query, (event_id,))
        
        if not cursor.fetchone():
            raise ValueError(f"Event ID '{event_id}' does not exist in database")
        
        # Build dynamic update query based on provided fields
        allowed_fields = {'name', 'description', 'start_time', 'end_time', 'sharer', 'slack_link'}
        update_fields = []
        update_values = []
        
        for field, value in info.items():
            if field not in allowed_fields:
                print(f"Warning: Field '{field}' is not a valid event field, skipping")
                continue
                
            update_fields.append(f"{field} = %s")
            update_values.append(value)
        
        if not update_fields:
            print("No valid fields to update")
            return True
        
        # Execute update query
        update_query = f"""
        UPDATE events 
        SET {', '.join(update_fields)}
        WHERE event_id = %s
        """
        
        update_values.append(event_id)  # Add event_id for WHERE clause
        cursor.execute(update_query, update_values)
        
        conn.commit()
        print(f"Successfully updated event for event_id: {event_id}")
        return True
        
    except psycopg2.Error as e:
        print(f"Error updating event: {e}")
        conn.rollback()
        raise RuntimeError(f"Database error: {e}")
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

def get_metadata_by_id(link_id: str) -> MetaData | None:
    """Retrieve metadata for a specific link_id"""
    conn = get_db_connection()
    if not conn:
        return None
    
    try:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM metadata WHERE link_id = %s;", (link_id,))
        row = cursor.fetchone()
        
        if not row:
            return None
            
        # Convert tags from CSV string back to list
        row_dict = dict(row)
        if row_dict['tags']:
            row_dict['tags'] = [tag.strip() for tag in row_dict['tags'].split(',')]
        else:
            row_dict['tags'] = []
            
        return MetaData(**row_dict)
        
    except psycopg2.Error as e:
        print(f"Error retrieving metadata for link_id {link_id}: {e}")
        return None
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


def calculate_all_pairwise_embedding_closeness() -> list[AverageEmbeddingSimilarityPair]:
    """
    Calculates the cosine similarity for all possible unique pairs of link_ids
    based on their average_embeddings and saves the results to the
    average_embedding_similarity_pairs table.

    Returns:
        A list of AverageEmbeddingSimilarityPair objects that were calculated and saved.
    """
    conn = get_db_connection()
    if not conn:
        print("Failed to connect to database for pairwise closeness calculation.")
        return []

    calculated_similarities: list[AverageEmbeddingSimilarityPair] = []
    cursor = None

    try:
        cursor = conn.cursor()

        # 1. Retrieve all link_ids and their average embeddings
        # We fetch all data once to avoid repeated database hits in the loop.
        cursor.execute("SELECT link_id, avg_embeddings FROM average_embeddings ORDER BY link_id;")
        all_embeddings_rows = cursor.fetchall()

        if not all_embeddings_rows:
            print("No average embeddings found in the database to compare.")
            return []

        # Convert RealDictRow to a more easily iterable list of tuples
        # Ensure embeddings are in a format suitable for pgvector adapter (list of floats or numpy array)
        embeddings_data = []
        for row in all_embeddings_rows:
            # The 'avg_embeddings' from RealDictRow should already be a list/numpy array
            # if register_vector(conn) is working correctly.
            embeddings_data.append((row['link_id'], row['avg_embeddings']))

        num_links = len(embeddings_data)
        print(f"Found {num_links} average embeddings. Calculating {num_links * (num_links - 1) // 2} unique pairs.")

        insert_similarity_query = """
        INSERT INTO average_embedding_similarity_pairs (link_id_1, link_id_2, similarity_score)
        VALUES (%s, %s, %s)
        ON CONFLICT (link_id_1, link_id_2) DO UPDATE SET
            similarity_score = EXCLUDED.similarity_score;
        """
        
        values_to_insert = []

        # 2. Iterate through all unique pairs to calculate and prepare scores
        for i in range(num_links):
            link_id_a, embedding_a = embeddings_data[i]
            for j in range(i + 1, num_links):
                link_id_b, embedding_b = embeddings_data[j]

                # Explicitly cast parameters to VECTOR(384)
                # This tells PostgreSQL exactly what type the anonymous literals are
                cursor.execute("SELECT (1 - (%s::VECTOR(384) <=> %s::VECTOR(384))) AS similarity;", (embedding_a, embedding_b))
                score_row = cursor.fetchone()
                score = score_row['similarity']

                # Ensure consistent order for composite primary key (link_id_1 always smaller than link_id_2)
                if link_id_a < link_id_b:
                    id1, id2 = link_id_a, link_id_b
                else:
                    id1, id2 = link_id_b, link_id_a

                similarity_obj = AverageEmbeddingSimilarityPair(
                    link_id_1=id1,
                    link_id_2=id2,
                    similarity_score=score
                )
                calculated_similarities.append(similarity_obj)
                values_to_insert.append((id1, id2, score))

                # Optional: print progress for large runs
                # if len(values_to_insert) % 100 == 0:
                #     print(f"  Processed {len(values_to_insert)} pairs...")

        # 3. Perform bulk upsert
        if values_to_insert:
            cursor.executemany(insert_similarity_query, values_to_insert)
            conn.commit()
            print(f"Successfully calculated and saved {len(values_to_insert)} pairwise closeness scores.")
        else:
            print("No pairs to insert/update.")

        return calculated_similarities

    except Exception as e:
        print(f"Error calculating all pairwise closeness: {e}")
        if conn:
            conn.rollback()
        return []
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()


def get_average_embedding_similarity_pairs():
    """
    Retrieve all average embedding similarity pairs from the database.
    
    Returns:
        A list of AverageEmbeddingSimilarityPair objects.
    """
    conn = get_db_connection()
    if not conn:
        print("Failed to connect to database for retrieving similarity pairs.")
        return []

    try:
        cursor = conn.cursor()
        cursor.execute("SELECT link_id_1, link_id_2, similarity_score FROM average_embedding_similarity_pairs;")
        rows = cursor.fetchall()

        return [AverageEmbeddingSimilarityPair(**row) for row in rows]

    except psycopg2.Error as e:
        print(f"Error retrieving average embedding similarity pairs: {e}")
        return []
    finally:
        cursor.close()
        conn.close()


def get_all_events() -> list[Event]:
    """Retrieve all events from the database"""
    conn = get_db_connection()
    if not conn:
        return []
    
    try:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM events ORDER BY start_time;")
        rows = cursor.fetchall()
        
        return [Event(**dict(row)) for row in rows]
        
    except psycopg2.Error as e:
        print(f"Error retrieving events: {e}")
        return []
    finally:
        cursor.close()
        conn.close()


    
def get_upcoming_events_from_db(limit: int = None) -> list[Event]:
    """
    Retrieve upcoming events (events that haven't ended yet) from the database
    
    Args:
        limit: Optional limit on number of events to return
    """
    conn = get_db_connection()
    if not conn:
        return []
    
    try:
        cursor = conn.cursor()
        
        # Get events where end_time is in the future
        query = "SELECT * FROM events WHERE end_time > NOW() ORDER BY start_time"
        
        if limit:
            query += f" LIMIT {limit}"
        
        cursor.execute(query)
        rows = cursor.fetchall()
        
        return [Event(**dict(row)) for row in rows]
        
    except psycopg2.Error as e:
        print(f"Error retrieving upcoming events: {e}")
        return []
    finally:
        cursor.close()
        conn.close()

def insert_event(event: Event) -> bool:
    """
    Insert a new event into the database
    
    Args:
        event: Event object to insert
        
    Returns:
        True if successful, False otherwise
    """
    conn = get_db_connection()
    if not conn:
        return False
    
    try:
        cursor = conn.cursor()
        
        insert_query = """
        INSERT INTO events (event_id, name, description, start_time, end_time, sharer, slack_link)
        VALUES (%s, %s, %s, %s, %s, %s, %s)
        ON CONFLICT (event_id) DO UPDATE SET
            name = EXCLUDED.name,
            description = EXCLUDED.description,
            start_time = EXCLUDED.start_time,
            end_time = EXCLUDED.end_time,
            sharer = EXCLUDED.sharer,
            slack_link = EXCLUDED.slack_link;
        """
        
        cursor.execute(insert_query, (
            event.event_id,
            event.name,
            event.description,
            event.start_time,
            event.end_time,
            event.sharer,
            event.slack_link
        ))
        
        conn.commit()
        print(f"Successfully inserted/updated event: {event.event_id}")
        return True
        
    except psycopg2.Error as e:
        print(f"Error inserting event: {e}")
        conn.rollback()
        return False
    finally:
        cursor.close()
        conn.close()
