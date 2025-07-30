from slack_bolt import App
from slack_bolt.adapter.socket_mode import SocketModeHandler
import os
from dotenv import load_dotenv

load_dotenv()

SLACK_BOT_TOKEN = os.getenv("SLACK_BOT_TOKEN")
SLACK_SOCKET_TOKEN = os.getenv("SLACK_SOCKET_TOKEN")

print("SLACK_BOT_TOKEN:", SLACK_BOT_TOKEN)
print("SLACK_SOCKET_TOKEN:", SLACK_SOCKET_TOKEN)
app = App(token=SLACK_BOT_TOKEN)

@app.event("app_mention")
def handle_app_mention_events(body, say, logger):
    logger.info(body)
    say('Hello World!')

@app.command("/upload-link")
def handle_upload_link_events(ack, body, say, logger):  # Added 'ack' parameter
    ack()  # Now ack is properly defined
    logger.info(body)
    say(f'Hello World! Received an upload link event {body}')

if __name__ == "__main__":
    if not SLACK_BOT_TOKEN or not SLACK_SOCKET_TOKEN:
        raise ValueError("SLACK_BOT_TOKEN and SLACK_SOCKET_TOKEN must be set in the environment variables.")
    
    handler = SocketModeHandler(app, SLACK_SOCKET_TOKEN)
    handler.start()