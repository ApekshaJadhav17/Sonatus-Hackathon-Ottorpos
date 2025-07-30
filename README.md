# OttorPos

## Set Up - Backend
1. Ensure you have set up [PSQL and PGVector](https://github.com/pgvector/pgvector)
2. Create a virtualenvironment to install `requirements.txt`
3. Ensure you have the needed `.env` and `credential.json` files in root. `.env` contains `GEMINI_API_KEY` and `credential.json` contains `OAuth2` details for Goole Drive and Doc access. There may be a `token.pickle` file that is created too.
4. Amend database password in `backend > model > db.py` under the `get_db_connection()` function.
5. Run `uvicorn backend.main:app --reload` to start backend server.
> When running for the first time, there will be a pop up for Google authentication. It will be creating a folder called `Summaries` in root, might override things.
6. Refer to **http://127.0.0.1:8000/docs** for documentation on endpoints.


### TODO

* [Done] Create an endpoint for apek that gives l1|l2|closeness
* Link deduplicator
* Go through team tech to curate a list of links and write a script to prepopulate
* Create events thing
* Slides


### Slackbot Notes

1. App Home > Check `Allow users to send Slash commands and messages from the messages tab`
2. Scopes so far
channels:read
chat:write
im:write    