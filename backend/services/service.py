import json
import time
import re
import os
import requests

from backend.model.db import MetaData, save_embeddings_to_db, update_metadata, calculate_all_pairwise_embedding_closeness, Event
from backend.services.WebScraperService import transcribe_youtube_video, scrape_link
from backend.services.EmbeddingsService import get_embeddings
from backend.services.GoogleService import *


from dotenv import load_dotenv

load_dotenv()
GEMINI_API_KEY = os.getenv('GEMINI_API_KEY')
SLACK_WEB_HOOK_SOCIAL = os.getenv('SLACK_WEB_HOOK_SOCIAL')
SLACK_WEB_HOOK_TEAM_TECH = os.getenv('SLACK_WEB_HOOK_TEAM_TECH')

SLACK_CHANNEL_TO_KEYS = {
    "social": SLACK_WEB_HOOK_SOCIAL,
    "team-technology": SLACK_WEB_HOOK_TEAM_TECH
}
def _get_slack_channel_urls(published_to: str) -> list[str]:
    
    parsed_str = published_to.split(',')
    urls = []
    for i in range(len(parsed_str)):
        urls.append(SLACK_CHANNEL_TO_KEYS.get(parsed_str[i].strip(), None))
    return urls

def slack_notify_event(event: Event):
    """
    Send a formatted notification to ONLY the social Slack channel about a new event.
    """
    # Only get the social channel URL
    social_url = SLACK_CHANNEL_TO_KEYS.get("social", None)
    
    if not social_url:
        print("⚠️ Warning: No webhook URL configured for social channel")
        return False
    
    # Format the message for events
    formatted_start = event.start_time.strftime("%B %d, %Y at %I:%M %p")
    formatted_end = event.end_time.strftime("%B %d, %Y at %I:%M %p")
    
    # Create event-specific message content
    text_content = f"*🎉 Event:* {event.name}\n\n*📝 Description:* {event.description}\n\n*📅 Start:* {formatted_start}\n\n*🏁 End:* {formatted_end}"
    
    message = {
        "blocks": [
            {
                "type": "section",
                "text": {
                    "type": "mrkdwn",
                    "text": text_content
                }
            },
            {
                "type": "context",
                "elements": [
                    {
                        "type": "mrkdwn",
                        "text": f"👤 Organized by <@{event.sharer}>"
                    }
                ]
            }
        ]
    }
    
    # Send to social channel only
    try:
        response = requests.post(
            social_url,
            data=json.dumps(message),
            headers={'Content-Type': 'application/json'}
        )
        
        if response.status_code == 200:
            print(f"✅ Successfully sent event notification to social channel for {event.event_id}")
            return True
        else:
            print(f"❌ Failed to send event notification to social channel: {response.status_code} - {response.text}")
            return False
            
    except requests.RequestException as e:
        print(f"❌ Network error sending event to social channel: {e}")
        return False
    except Exception as e:
        print(f"❌ Unexpected error sending event to social channel: {e}")
        return False
    
def slack_notify_channel(metadata: MetaData):
    """
    Send a formatted notification to Slack channel with the specified format:
    Title: <title> & original link
    Tags: 
    Summary: 
    Shared by <user> on Date
    """
    urls = _get_slack_channel_urls(metadata.published_to)
    
    # Format the message outside of try-except
    formatted_date = metadata.time_published.strftime("%B %d, %Y")
    tags_formatted = ", ".join([f"#{tag}" for tag in metadata.tags]) if metadata.tags else "None"
    
    if metadata.summary_link:
        text_content = f"*📰 Title:* <{metadata.url}|{metadata.title or 'Untitled'}>\n\n*🏷️ Tags:* {tags_formatted}\n\n*📋 Summary:* <{metadata.summary_link}|View Full Summary>"
    else:
        text_content = f"*📰 Title:* <{metadata.url}|{metadata.title or 'Untitled'}>\n\n*🏷️ Tags:* {tags_formatted}\n\n*📋 Summary:* Processing..."
    
    message = {
        "blocks": [
            {
                "type": "section",
                "text": {
                    "type": "mrkdwn",
                    "text": text_content
                }
            },
            {
                "type": "context",
                "elements": [
                    {
                        "type": "mrkdwn",
                        "text": f"👤 Shared by <@{metadata.sharer}> on {formatted_date}"
                    }
                ]
            }
        ]
    }
    
    # Track success for each channel
    success_count = 0
    total_channels = len([url for url in urls if url])  # Count non-None URLs
    
    # Send to different channels in slack with individual error handling
    for i, url in enumerate(urls):
        if not url:
            print(f"⚠️ Warning: No webhook URL configured for channel {i}")
            continue
            
        try:
            response = requests.post(
                url,
                data=json.dumps(message),
                headers={'Content-Type': 'application/json'}
            )
            
            if response.status_code == 200:
                print(f"✅ Successfully sent Slack notification to channel {i} for {metadata.link_id}")
                success_count += 1
            else:
                print(f"❌ Failed to send Slack notification to channel {i}: {response.status_code} - {response.text}")
                
        except requests.RequestException as e:
            print(f"❌ Network error sending to channel {i}: {e}")
        except Exception as e:
            print(f"❌ Unexpected error sending to channel {i}: {e}")
    
    # Return success if at least one channel succeeded
    if success_count > 0:
        print(f"📊 Slack notifications sent to {success_count}/{total_channels} channels")
        return True
    else:
        print(f"❌ Failed to send Slack notifications to all channels")
        return False


def process_link(metadata: MetaData):
    """
    This function is a placeholder for processing a link.
    It can be used to perform operations like scraping, transcribing, etc.
    """
    if _is_youtube_link(metadata.url):
        text = transcribe_youtube_video(metadata.url)
    else:
        text = scrape_link(metadata.url)

    # summmarise text
    title, cleaned_transcript = summarize_text(text, model="gemini")

    # get embeddings
    embeddings = get_embeddings(cleaned_transcript, metadata.tags, metadata.link_id)

    save_embeddings_to_db(embeddings)

    update_metadata(metadata.link_id, {
        "title": title,
    })

    google_doc_link = create_google_doc_summary(title, cleaned_transcript)
    
    update_metadata(metadata.link_id, {
        "summary_link": google_doc_link
    })

    metadata.summary_link = google_doc_link
    metadata.title = title

    print(f"Done processing link: {metadata.url}")

    calculate_all_pairwise_embedding_closeness()

    # Notify Slack channel
    slack_notify_channel(metadata)



    # call a webhook for the slackbot that will forward it 


def summarize_text(text: str, model: str = "gemini") -> tuple[str, str]:
    """
    Summarize text and return both title and cleaned content.
    
    Returns:
        tuple[str, str]: (title, cleaned_text)
    """
    if model == "gemini":
        # Call Gemini API to summarize the text
        raw_summary = _summarize_with_gemini(text)
        
        # Extract title from the summary
        title = _get_title_from_gemini_transcript(raw_summary)
        
        # Remove title tags from the cleaned text
        cleaned_text = _remove_title_tags_from_text(raw_summary)
        
        return title, cleaned_text
    else:
        raise ValueError(f"Unsupported model: {model}")


def _get_title_from_gemini_transcript(text: str) -> str:
    """
    Extracts the title from the Gemini transcript.
    The title is expected to be enclosed in <title> tags.
    """
    match = re.search(r'<title>(.*?)</title>', text, re.IGNORECASE)
    if match:
        return match.group(1).strip()
    return "No Title Found"


def _remove_title_tags_from_text(text: str) -> str:
    """
    Removes the <title>...</title> tags and content from the text.
    """
    return re.sub(r'<title>.*?</title>', '', text, flags=re.IGNORECASE).strip()


def _summarize_with_gemini(text: str) -> str:
    """
    Summarize text using Google Gemini API.
    """
    if not GEMINI_API_KEY:
        raise ValueError("GEMINI_API_KEY environment variable not set")
    
    url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent"
    
    headers = {
        'Content-Type': 'application/json',
        'X-goog-api-key': GEMINI_API_KEY
    }
    
    prompt = f"The following content has been webscraped from either an article or a video transcript. \
            Help clean up and structure the content, making sure not to leave out any important content. \
            Format it in a markdown style as while, making good use of headers, bolds, etc where appropriate. \
            Come up with an appropriate title for the content, and have it be the first sentence, enclosed by <title> tags on both sides. \
            \n\n{text}"
    
    payload = {
        "contents": [
            {
                "parts": [
                    {
                        "text": prompt
                    }
                ]
            }
        ]
    }
    
    try:
        response = requests.post(url, headers=headers, json=payload)
        response.raise_for_status()
        
        result = response.json()
        
        if 'candidates' in result and len(result['candidates']) > 0:

            return result['candidates'][0]['content']['parts'][0]['text']
        else:
            raise ValueError("No summary generated by the API")
            
    except requests.exceptions.RequestException as e:
        raise Exception(f"Error calling Gemini API: {str(e)}")
    except (KeyError, IndexError) as e:
        raise Exception(f"Error parsing API response: {str(e)}")


def _is_youtube_link(link: str) -> bool:
    """
    Check if the link is a YouTube link using regex.
    Handles various YouTube URL formats including mobile, embedded, etc.
    """
    youtube_patterns = [
        r'(?:https?://)?(?:www\.)?youtube\.com/watch\?v=[\w-]+',
        r'(?:https?://)?(?:www\.)?youtube\.com/embed/[\w-]+',
        r'(?:https?://)?(?:www\.)?youtube\.com/v/[\w-]+',
        r'(?:https?://)?(?:www\.)?youtube\.com/c/[\w-]+',
        r'(?:https?://)?(?:www\.)?youtube\.com/channel/[\w-]+',
        r'(?:https?://)?(?:www\.)?youtube\.com/user/[\w-]+',
        r'(?:https?://)?(?:m\.)?youtube\.com/watch\?v=[\w-]+',
        r'(?:https?://)?youtu\.be/[\w-]+',
    ]
    
    for pattern in youtube_patterns:
        if re.match(pattern, link, re.IGNORECASE):
            return True
    
    return False