import pickle
import os
import uuid
from google.auth.transport.requests import Request
from google.oauth2.credentials import Credentials
from google_auth_oauthlib.flow import InstalledAppFlow
from googleapiclient.discovery import build
from googleapiclient.errors import HttpError

SCOPES = ['https://www.googleapis.com/auth/documents', 'https://www.googleapis.com/auth/drive']
CREDENTIALS_JSON_FILE = 'credentials.json'
TOKEN_PICKLE_FILE = 'token.pickle'

def get_google_api_credentials():
    """
    Handles Google API authentication using OAuth 2.0.
    It will try to load existing credentials, or prompt the user to authorize
    if credentials are not found or are expired.
    """
    creds = None
    if os.path.exists(TOKEN_PICKLE_FILE):
        with open(TOKEN_PICKLE_FILE, 'rb') as token:
            creds = pickle.load(token)
    if not creds or not creds.valid:
        if creds and creds.expired and creds.refresh_token:
            creds.refresh(Request())
        else:
            if not os.path.exists(CREDENTIALS_JSON_FILE):
                raise FileNotFoundError(
                    f"'{CREDENTIALS_JSON_FILE}' not found. "
                    "Please download your OAuth 2.0 client credentials from Google Cloud Console "
                    "and place it in the same directory as this script."
                )
            flow = InstalledAppFlow.from_client_secrets_file(
                CREDENTIALS_JSON_FILE, SCOPES)
            creds = flow.run_local_server(port=0)
        with open(TOKEN_PICKLE_FILE, 'wb') as token:
            pickle.dump(creds, token)
    return creds

# Initialize Google API services globally after authentication
GOOGLE_CREDS = get_google_api_credentials()
DOCS_SERVICE = build('docs', 'v1', credentials=GOOGLE_CREDS)
DRIVE_SERVICE = build('drive', 'v3', credentials=GOOGLE_CREDS)


def get_or_create_drive_folder(folder_name: str) -> str:
    """
    Checks if a Google Drive folder with the given name exists.
    If it exists, returns its ID. If not, creates it and returns the new ID.
    """
    folder_id = None
    try:
        # Search for the folder by name and mimeType
        query = f"name='{folder_name}' and mimeType='application/vnd.google-apps.folder' and trashed=false"
        response = DRIVE_SERVICE.files().list(q=query, spaces='drive', fields='files(id, name)').execute()
        
        folders = response.get('files', [])
        if folders:
            folder_id = folders[0]['id']
            print(f"Found existing folder '{folder_name}' with ID: {folder_id}")
        else:
            # Create the folder if it doesn't exist
            file_metadata = {
                'name': folder_name,
                'mimeType': 'application/vnd.google-apps.folder'
            }
            folder = DRIVE_SERVICE.files().create(body=file_metadata, fields='id').execute()
            folder_id = folder.get('id')
            print(f"Created new folder '{folder_name}' with ID: {folder_id}")
    except HttpError as error:
        print(f"An error occurred while getting/creating folder: {error}")
        # Fallback to root if folder creation fails
        print("Falling back to creating document in root folder.")
    return folder_id


def create_google_doc_summary(title: str, summary_text: str, folder_name: str = "Summaries") -> str | None:
    """
    Creates a new Google Document with the given title and summary text,
    places it in a specified folder (creating the folder if necessary),
    sets it to be publicly viewable, and returns its shareable link.
    """
    document_id = None
    document_link = None
    unique_id = str(uuid.uuid4())[:4]
    title = f"{title} - {unique_id}" 
    try:
        # 1. Get or create the target folder
        target_folder_id = get_or_create_drive_folder(folder_name)
        
        # 2. Create a new Google Doc within the specified folder using Drive API
        file_metadata = {
            'name': title,
            'mimeType': 'application/vnd.google-apps.document',
            'parents': [target_folder_id] if target_folder_id else [] # Add parent if folder_id exists
        }
        # Use Drive API to create the file directly in the folder
        doc = DRIVE_SERVICE.files().create(body=file_metadata, fields='id').execute()
        document_id = doc.get('id')

        # 3. Add content to the document using Docs API
        requests = [
            {
                'insertText': {
                    'location': {
                        'index': 1, # Insert at the beginning of the document body
                    },
                    'text': summary_text
                }
            }
        ]
        DOCS_SERVICE.documents().batchUpdate(
            documentId=document_id,
            body={'requests': requests}
        ).execute()

        # 4. Set sharing permissions to 'anyone with the link can view'
        permission = {
            'type': 'domain',
            'role': 'writer',
            'domain': 'sonatus.com'  
        }
        DRIVE_SERVICE.permissions().create(
            fileId=document_id,
            body=permission,
            fields='id'
        ).execute()

        # 5. Get the shareable link
        file_metadata = DRIVE_SERVICE.files().get(
            fileId=document_id,
            fields='webViewLink'
        ).execute()
        document_link = file_metadata.get('webViewLink')

        return document_link

    except HttpError as error:
        print(f"An error occurred with Google API: {error}")
    except Exception as e:
        print(f"An unexpected error occurred during Google Doc creation: {e}")

    return document_link