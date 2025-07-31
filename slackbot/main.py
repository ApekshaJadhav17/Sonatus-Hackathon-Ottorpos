from slack_bolt import App
from slack_bolt.adapter.socket_mode import SocketModeHandler
import os
import requests
from dotenv import load_dotenv
import re

load_dotenv()

SLACK_BOT_TOKEN = os.getenv("SLACK_BOT_TOKEN")
SLACK_SOCKET_TOKEN = os.getenv("SLACK_SOCKET_TOKEN")
BACKEND_URL = os.getenv("BACKEND_URL", "http://localhost:8000")

print("SLACK_BOT_TOKEN:", SLACK_BOT_TOKEN)
print("SLACK_SOCKET_TOKEN:", SLACK_SOCKET_TOKEN)
app = App(token=SLACK_BOT_TOKEN)

@app.event("app_mention")
def handle_app_mention_events(body, say, logger):
    logger.info(body)
    say('Hello World!')

def upload_link_to_backend(link:str, tags:list[str], channels:str, sharer:str, logger):
    try:
        response = requests.post(f"{BACKEND_URL}/upload", json={
            'sharer': sharer,
            'publish_to': channels,
            'link': link,
            'tags': tags
        })
        response.raise_for_status()
        return response.json()
    except requests.RequestException as e:
        logger.error(f"Error uploading link: {e}")
        return {"error": str(e)}

@app.command("/upload-link")
def handle_upload_link_events(ack, respond, command, logger):
    ack()  # Acknowledge the command
    
    user_id = command.get('user_id')
    text = command.get('text', '').strip()
    
    logger.info(f"Upload link command from {user_id}: {text}")
    
    # Check if user provided arguments
    if not text:
        respond({
            "text": "Please provide link, channels, and tags!",
            "response_type": "ephemeral",
            "blocks": [
                {
                    "type": "section",
                    "text": {
                        "type": "mrkdwn",
                        "text": "*Usage:* `/upload-link <link> <channels> <tags>`\n\n*Format:*\n• Link: Full URL\n• Channels: Comma-separated (general,dev-team,random)\n• Tags: Comma-separated (tech,ai,python)\n\n*Examples:*\n• `/upload-link https://youtube.com/watch?v=123 general,dev-team tech,ai,tutorial`\n• `/upload-link https://example.com random python,learning`\n• `/upload-link https://news.com general,random news,updates`"
                    }
                }
            ]
        })
        return
    
    # Parse the command arguments
    try:
        parsed_args = parse_upload_command(text)
        
        if not parsed_args:
            respond({
                "text": "❌ Invalid format! Please use: `/upload-link <link> <channels> <tags>`",
                "response_type": "ephemeral"
            })
            return
        
        link, channels, tags = parsed_args
        
        # Validate the link
        if not (link.startswith('http://') or link.startswith('https://')):
            respond({
                "text": "❌ Please provide a valid URL starting with http:// or https://",
                "response_type": "ephemeral"
            })
            return
        
        # Process the command
        respond({
            "text": f"✅ Processing your link...",
            "response_type": "ephemeral",
            "blocks": [
                {
                    "type": "section",
                    "text": {
                        "type": "mrkdwn",
                        "text": f"*Link:* {link}\n*Channels:* {', '.join(channels)}\n*Tags:* {', '.join(tags)}\n*Uploaded by:* <@{user_id}>"
                    }
                },
                {
                    "type": "context",
                    "elements": [
                        {
                            "type": "mrkdwn",
                            "text": "🔄 Processing... I'll notify you when the summary is ready!"
                        }
                    ]
                }
            ]
        })

        channels_str = ','.join(channels)  # Convert array to comma-separated string  
        upload_link_to_backend(link, tags, channels_str, user_id, logger)

    except Exception as e:
        logger.error(f"Error parsing command: {e}")
        respond({
            "text": "❌ Error processing your command. Please check the format and try again.",
            "response_type": "ephemeral"
        })

def parse_upload_command(text):
    """
    Parse the upload command text into link, channels, and tags.
    Expected format: <link> <channels> <tags>
    
    Examples:
    - "https://example.com general,dev-team tech,ai"
    - "https://youtube.com random python,tutorial,learning"
    - "https://news.com general news,updates"
    """
    parts = text.split()
    
    if len(parts) < 3:
        return None
    
    link = parts[0]

    remaining_parts = parts[1:]
    
    channels_part = ""
    tags_part = ""
    
    if len(remaining_parts) >= 2:
        channels_part = remaining_parts[0]
        tags_part = ' '.join(remaining_parts[1:])
    else:
        channels_part = remaining_parts[0]
        tags_part = ""
    
    channels = [channel.strip().lstrip('#') for channel in channels_part.split(',') if channel.strip()]
    
    tags = [tag.strip() for tag in tags_part.split(',') if tag.strip()] if tags_part else []
    
    return link, channels, tags

def create_event_backend(event_data: dict, logger) -> dict:
    """Send event data to backend for processing"""
    try:
        print(f"Sent \n     {event_data} to backend")
        response = requests.post(f"{BACKEND_URL}/events", json=event_data)
        response.raise_for_status()
        return response.json()
    except requests.RequestException as e:
        logger.error(f"Error creating event: {e}")
        return {"error": str(e)}

@app.command("/plan-event")
def handle_plan_event_command(ack, respond, command, logger):
    ack()
    
    user_id = command.get('user_id')
    text = command.get('text', '').strip()
    
    logger.info(f"Plan event command from {user_id}: {text}")
    
    # Check if user provided arguments
    if not text:
        respond({
            "text": "Please provide event details!",
            "response_type": "ephemeral",
            "blocks": [
                {
                    "type": "section",
                    "text": {
                        "type": "mrkdwn",
                        "text": "*Usage:* `/plan-event`\n\n*Format:*\nname: <event name>\ndescription: <description>\nfrom: <MM/DD HH:MM>\nto: <MM/DD HH:MM>\n\n*Example:*\n```name: badminton\ndescription: play badminton at fremont\nfrom: 12/07 15:00\nto: 12/07 18:00```"
                    }
                }
            ]
        })
        return
    
    # Parse the event details
    try:
        event_details = parse_event_command(text)
        
        if not event_details:
            respond({
                "text": "❌ Invalid format! Please use the correct format.",
                "response_type": "ephemeral"
            })
            return
        
        name, description, from_time, to_time = event_details
        
        # Process the command
        respond({
            "text": f"✅ Creating your event...",
            "response_type": "ephemeral",
            "blocks": [
                {
                    "type": "section",
                    "text": {
                        "type": "mrkdwn",
                        "text": f"*Event:* {name}\n*Description:* {description}\n*From:* {from_time}\n*To:* {to_time}\n*Organizer:* <@{user_id}>"
                    }
                },
                {
                    "type": "context",
                    "elements": [
                        {
                            "type": "mrkdwn",
                            "text": "🔄 Creating event and notifying social channel..."
                        }
                    ]
                }
            ]
        })

        # Create event data for backend
        event_data = {
            "sharer": user_id,
            "name": name,
            "description": description,
            "start_time": from_time,
            "end_time": to_time,
        }
        
        # Send to backend (which will handle posting to social channel)
        result = create_event_backend(event_data, logger)
        
        if "error" not in result:
            respond({
                "text": f"🎉 Event '{name}' created successfully and posted to social channel!",
                "response_type": "ephemeral"
            })
        else:
            respond({
                "text": f"❌ Error creating event: {result.get('error', 'Unknown error')}",
                "response_type": "ephemeral"
            })

    except Exception as e:
        logger.error(f"Error parsing event command: {e}")
        respond({
            "text": "❌ Error processing your event. Please check the format and try again.",
            "response_type": "ephemeral"
        })
def parse_event_command(text: str):
    """
    Parse the event command text and clean up date/time formats.
    """
    try:
        lines = [line.strip() for line in text.split('\n') if line.strip()]
        
        name = None
        description = None
        from_time = None
        to_time = None
        
        for line in lines:
            if line.lower().startswith('name:'):
                name = line.split(':', 1)[1].strip()
            elif line.lower().startswith('description:'):
                description = line.split(':', 1)[1].strip()
            elif line.lower().startswith('from:'):
                from_time = line.split(':', 1)[1].strip()
                # Clean up the time format
                from_time = from_time.replace('/ ', ' ').rstrip('/')
            elif line.lower().startswith('to:'):
                to_time = line.split(':', 1)[1].strip()
                # Clean up the time format
                to_time = to_time.replace('/ ', ' ').rstrip('/')
        
        # Validate all required fields are present
        if not all([name, description, from_time, to_time]):
            return None
        
        return name, description, from_time, to_time
        
    except Exception as e:
        print(f"Error parsing event command: {e}")
        return None

if __name__ == "__main__":
    if not SLACK_BOT_TOKEN or not SLACK_SOCKET_TOKEN:
        raise ValueError("SLACK_BOT_TOKEN and SLACK_SOCKET_TOKEN must be set in the environment variables.")
    
    handler = SocketModeHandler(app, SLACK_SOCKET_TOKEN)
    handler.start()