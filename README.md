# OttorPos

### Running the Project
Do the following in separate terminals.
```
# backend - activate virtual environment first
pip install -r requirements.txt
uvicorn backend.main:app --reload

# slackbot - same virtual environment as backend
python slackbot/main.py 

# frontend 
cd frontend
npm i
npm run dev
```

## Env File Contents
`.env` in root directory
```
GEMINI_API_KEY=<insert key here>

SLACK_BOT_TOKEN=<get from slackbot>

SLACK_WEB_HOOK_SOCIAL=<web hook for slack channel>

SLACK_WEB_HOOK_TEAM_TECH=<web hook for slack channel>

SLACK_CHANNEL_ID_SOCIAL=<channel id, can get from Slack gui>
```

Besides that, a `credentials.json` is required in the root directory. This file can be obtained from Google Cloud, and a redacted version of the contents is below.

```
{"installed":{"client_id":"<redacted>","project_id":"<redacted>","auth_uri":"https://accounts.google.com/o/oauth2/auth","token_uri":"https://oauth2.googleapis.com/token","auth_provider_x509_cert_url":"https://www.googleapis.com/oauth2/v1/certs","client_secret":"<redacted>","redirect_uris":["http://localhost"]}}
```

## Set Up - Backend
1. Ensure you have set up [PSQL and PGVector](https://github.com/pgvector/pgvector)
2. Create a virtualenvironment to install `requirements.txt`
3. Ensure you have the needed `.env` and `credential.json` files in root. `.env` contains `GEMINI_API_KEY` and `credential.json` contains `OAuth2` details for Goole Drive and Doc access. There may be a `token.pickle` file that is created too.
4. Amend database password in `backend > model > db.py` under the `get_db_connection()` function.
5. Run `uvicorn backend.main:app --reload` to start backend server.
> When running for the first time, there will be a pop up for Google authentication. It will be creating a folder called `Summaries` in root, might override things.
6. Refer to **http://127.0.0.1:8000/docs** for documentation on endpoints.
7. Ensure that a Google cloud project has been set up with Google Drive and Google Doc API keys enabled. The credentials should be stored in `credentials.json`.

## Set Up - Slackbot
Here are some guidelines for setting up the SlackBot.

The bot was set up in **Socket Mode** with **Slash Commands**  and **Event Subscriptions** set up. 

Under **App Home > Messages Tab**, `Allow users to send Slash commands and messages from the messages tab` is checked.

Incoming webhooks are set up for the various channels to send to, and the `.envs` are prefixed with `SLACK_WEB_HOOK`. 

Slash commands are set up for `/upload-link` and `/plan-event`.

Under **OAuth & Permissions**, the following scopes are active:

**Bot Token Scopes**
1. app_mentions:read
2. channels:read
3. chat:write
4. commands
5. im:write
6. incoming-webhook

If you face any issues with Slack, try reinstall the bot into the workspace. That might help refresh the configuration.

Make sure the relevant `.env` keys are set up in the file.

