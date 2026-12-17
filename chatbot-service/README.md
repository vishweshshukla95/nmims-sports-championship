# Championship FAQ Chatbot (RAG service)

A small Python service that answers visitor questions about the championship
(reporting, travel and pick-up, accommodation, meals, eligibility, rules,
contacts, sports, campuses, match results) using only the website's own content.

```
Chat widget (Next.js)  ──POST /api/chat──▶  Next.js API route  ──POST /ask──▶  this service
                                                                                   │
                       ◀── GET /api/chat/knowledge (every 10 min) ─────────────────┘
```

## How it works

1. **Knowledge base.** On startup, and every `REFRESH_SECONDS`, the service downloads
   `/api/chat/knowledge` from the website. That endpoint builds documents from the
   site config, the admin-editable FAQs and the live match list, so edits in the
   admin panel reach the bot automatically.
2. **Hybrid retrieval** (`app/retriever.py`).
   - BM25 keyword search, with domain synonyms for paraphrased questions.
   - FAISS semantic search over `all-MiniLM-L6-v2` embeddings. These run through
     fastembed/ONNX, so the service doesn't need PyTorch and fits on a free-tier server.
   - Both rankings are merged with Reciprocal Rank Fusion.
3. **Agentic loop** (`app/pipeline.py`): condense the follow-up question → retrieve →
   grade relevance → if the results are weak, rewrite the query and retrieve again
   (at most 2 attempts) → generate a grounded answer with Groq → otherwise refuse
   and point to the Organising Committee.
4. **Offline mode.** Without `GROQ_API_KEY`, the service returns the best-matching
   passage word for word, with its source link.

## Run locally

```bash
cd chatbot-service
python -m venv .venv && source .venv/bin/activate
pip install -r requirements-dev.txt
cp .env.example .env            # fill in CHATBOT_SERVICE_KEY (and GROQ_API_KEY)
set -a && source .env && set +a
uvicorn app.main:app --reload --port 8000
```

The website must be running (`npm run dev`), with the same `CHATBOT_SERVICE_KEY`
and `CHATBOT_SERVICE_URL=http://localhost:8000` in its `.env.local`.

To generate a key:

```bash
python -c "import secrets; print(secrets.token_urlsafe(32))"
```

## Test and measure

```bash
pytest -q                                              # unit tests (offline, no keys needed)
python eval/evaluate.py --key $CHATBOT_SERVICE_KEY     # accuracy + latency on eval/questions.json
```

Add every question the bot gets wrong to `eval/questions.json`. That way you can
show the accuracy improving.

## Deploy on Render

New → **Web Service** → this repo, with these settings:

| Setting | Value |
|---|---|
| Root Directory | `chatbot-service` |
| Runtime | Python 3 |
| Build Command | `pip install -r requirements.txt` |
| Start Command | `uvicorn app.main:app --host 0.0.0.0 --port $PORT` |
| Health Check Path | `/health` |

Environment variables:
- `KNOWLEDGE_URL=https://nmimsintercampus.online/api/chat/knowledge`
- `CHATBOT_SERVICE_KEY`
- `GROQ_API_KEY`
- `GROQ_MODEL` (optional)

Then add `CHATBOT_SERVICE_URL` (this service's Render URL) and the same
`CHATBOT_SERVICE_KEY` to the **website's** Render environment, and redeploy it.

A free Render instance sleeps after 15 minutes without traffic. The first question
after that can take about 30–50 seconds while it wakes up; the website waits up
to 55 seconds.

## Endpoints

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/health` | none | Index status: chunks, embeddings and LLM on/off, last error |
| POST | `/ask` | `x-chatbot-key` | `{question, history?}` → `{answer, sources, grounded}` |
| POST | `/reindex` | `x-chatbot-key` | Rebuild the index now (e.g. right after editing FAQs) |
