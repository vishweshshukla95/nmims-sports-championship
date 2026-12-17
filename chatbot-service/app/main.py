"""FastAPI entry point for the Championship FAQ chatbot.

Endpoints
  GET  /health  -> index status (public, used by Render health checks)
  POST /ask     -> {"answer", "sources", "grounded"}  (requires x-chatbot-key)
  POST /reindex -> rebuilds the index now               (requires x-chatbot-key)
"""

from __future__ import annotations

import asyncio
import hmac
import logging
import time
from contextlib import asynccontextmanager
from typing import Literal

from fastapi import Depends, FastAPI, Header, HTTPException
from pydantic import BaseModel, Field

from .config import load_settings
from .knowledge import chunk_docs, fetch_docs
from .llm import GroqLLM
from .pipeline import RagPipeline
from .retriever import HybridRetriever, load_embedder

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
log = logging.getLogger("chatbot")

settings = load_settings()


class State:
    pipeline: RagPipeline | None = None
    embedder = None
    llm = None
    chunk_count = 0
    last_indexed: float | None = None
    last_error: str | None = None


state = State()
_reindex_lock = asyncio.Lock()


async def reindex() -> None:
    async with _reindex_lock:
        try:
            docs = await fetch_docs(settings.knowledge_url, settings.service_key)
            chunks = chunk_docs(docs)
            # Embedding is CPU-bound; keep the event loop free.
            retriever = await asyncio.to_thread(HybridRetriever, chunks, state.embedder)
            state.pipeline = RagPipeline(retriever, state.llm, settings.top_k, settings.max_attempts)
            state.chunk_count = len(chunks)
            state.last_indexed = time.time()
            state.last_error = None
            log.info("Indexed %d chunks (embeddings=%s)", len(chunks), retriever.has_embeddings)
        except Exception as exc:  # noqa: BLE001 - keep serving the previous index
            state.last_error = str(exc)
            log.exception("Reindex failed; keeping previous index")


async def _refresh_loop() -> None:
    while True:
        await asyncio.sleep(settings.refresh_seconds)
        await reindex()


@asynccontextmanager
async def lifespan(_: FastAPI):
    if len(settings.service_key) < 16:
        raise RuntimeError("CHATBOT_SERVICE_KEY must be set (16+ characters)")
    if settings.use_embeddings:
        state.embedder = await asyncio.to_thread(load_embedder, settings.embedding_model)
    if settings.groq_api_key:
        state.llm = GroqLLM(settings.groq_api_key, settings.groq_model)
    else:
        log.warning("GROQ_API_KEY not set: running in offline (extractive) mode")
    await reindex()
    task = asyncio.create_task(_refresh_loop())
    yield
    task.cancel()


app = FastAPI(title="NMIMS Championship FAQ Chatbot", lifespan=lifespan)


def require_key(x_chatbot_key: str = Header(default="")) -> None:
    if not hmac.compare_digest(x_chatbot_key.encode(), settings.service_key.encode()):
        raise HTTPException(status_code=401, detail="Unauthorized")


class Turn(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(max_length=1500)


class AskRequest(BaseModel):
    question: str = Field(min_length=2, max_length=500)
    history: list[Turn] = Field(default_factory=list, max_length=6)


class Source(BaseModel):
    title: str
    url: str


class AskResponse(BaseModel):
    answer: str
    sources: list[Source]
    grounded: bool


@app.get("/health")
async def health():
    return {
        "status": "ok" if state.pipeline else "starting",
        "chunks": state.chunk_count,
        "embeddings": bool(state.pipeline and state.pipeline.retriever.has_embeddings),
        "llm": state.llm is not None,
        "last_indexed": state.last_indexed,
        "last_error": state.last_error,
    }


@app.post("/ask", response_model=AskResponse, dependencies=[Depends(require_key)])
async def ask(body: AskRequest):
    if state.pipeline is None:
        raise HTTPException(status_code=503, detail="Index not ready")
    history = [t.model_dump() for t in body.history]
    result = await asyncio.to_thread(state.pipeline.answer, body.question, history)
    return AskResponse(answer=result.answer, sources=result.sources, grounded=result.grounded)


@app.post("/reindex", dependencies=[Depends(require_key)])
async def reindex_now():
    await reindex()
    return {"chunks": state.chunk_count, "error": state.last_error}
