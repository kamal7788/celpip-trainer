# Homelab deploy

Single-user Next.js app + Postgres + a private audio volume. Everything runs from `docker compose`.

## First run

```sh
cd "CELPIP HELP/celpip-trainer"
cp .env.example .env
openssl rand -base64 32   # paste into AUTH_SECRET
# set DEV_PASSCODE, optionally POSTGRES_PASSWORD
docker compose up -d --build
```

Open `http://<homelab-ip>:3000`, sign in with `DEV_PASSCODE`. The entrypoint runs migrations and an idempotent seed on every start.

## Add the OpenAI key later

Edit `.env`, set `OPENAI_API_KEY=sk-...`, then:

```sh
docker compose up -d
```

This turns on the LLM rater (writing + speaking transcripts) and the Whisper button in the speaking recorder. Without a key everything still works with deterministic grading, manual transcripts, and browser dictation.

## Data

- Postgres: `pgdata` volume.
- Audio: `uploads` volume, mounted at `/data/uploads`. Keep it private; audio is served only through authenticated `/api/attempts/:id/audio`.
- Backup database: `docker compose exec db pg_dump -U celpip celpip > celpip-$(date +%F).sql`
- Backup audio: `docker run --rm -v celpip-trainer_uploads:/data -v "$PWD":/backup alpine tar czf /backup/uploads-$(date +%F).tgz -C /data .`

## Notes

- Listening uses the browser speech synthesizer (Chrome/Edge recommended) because no audio assets are bundled yet. The script is revealed after scoring.
- Set `PORT` to change the host port. The container always listens on 3000.
- Uploads are capped at 20 MB per speaking attempt.
