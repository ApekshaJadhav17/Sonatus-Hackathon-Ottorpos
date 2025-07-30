# from slack_sdk import WebClient
# from slack_sdk.errors import SlackApiError

# # Initialize Slack client
# slack_token = "xoxb-9269447747987-9270844458886-2ChxWHgt3v2gz67jfDLYctSe"  
# client = WebClient(token=slack_token)

# try:
#     # Test the bot by sending a message to a channel
#     response = client.chat_postMessage(
#         channel="#backend",  
#         text="Hello! I'm your new Slack Link bot!"
#     )
#     print("Message sent:", response["ts"])
# except SlackApiError as e:
#     print(f"Error sending message: {e.response['error']}")

import slack
import os
from pathlib import Path
from dotenv import load_dotenv
from slack_sdk import WebClient
from slack_sdk.errors import SlackApiError
from flask import Flask, request, jsonify
import requests

# Initialize Slack client
slack_token = "xoxb-9270472277827-9270565936771-92P1dzhk5fF0AAZWPxLUSMnR"  
client = WebClient(token=slack_token)

# Initialize Flask app
app = Flask(__name__)

# Function to parse user input for links and tags
def parse_message(message):
    words = message.split()
    link = None
    tags = []
    for word in words:
        if word.startswith("http://") or word.startswith("https://"):
            link = word
        elif word.startswith("#"):
            tags.append(word)
    return link, tags

# Route to handle Slack events
@app.route("/slack/events", methods=["POST"])
def slack_events():
    data = request.json
    if "event" in data:
        event = data["event"]
        if event["type"] == "message" and "text" in event:
            user_message = event["text"]
            channel = event["channel"]

            # Parse the message for a link and tags
            link, tags = parse_message(user_message)

            # Post a confirmation message back to Slack
            try:
                response = client.chat_postMessage(
                    channel=channel,
                    text=f"Received your message! Link: {link}, Tags: {', '.join(tags)}"
                )
                print("Message sent:", response["ts"])
            except SlackApiError as e:
                print(f"Error sending message: {e.response['error']}")

            # Forward the message to additional channels
            additional_channels = ["#cfrontend", "#backend", "#social", "#new-social", "#all-ottorpuss"]  
            for additional_channel in additional_channels:
                try:
                    response = client.chat_postMessage(
                        channel=additional_channel,
                        text=f"Forwarded message! Link: {link}, Tags: {', '.join(tags)}"
                    )
                    print(f"Message sent to {additional_channel}: {response['ts']}")
                except SlackApiError as e:
                    print(f"Error sending message to {additional_channel}: {e.response['error']}")

            # Send data to a web server
            if link: 
                try:
                    # Update the server URL to point to the main server
                    server_response = requests.post(
                        "http://localhost:8000/slackbot_callback",  # Correct URL for the main server
                        json={"link": link, "tags": tags, "channel": channel}
                    )
                    print("Data sent to server:", server_response.status_code)
                except requests.exceptions.RequestException as e:
                    print(f"Error sending data to server: {e}")

    return jsonify({"status": "ok"})

# Run the Flask app
if __name__ == "__main__":
    app.run(port=3000)