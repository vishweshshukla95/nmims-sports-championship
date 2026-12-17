"""Fetches the website's knowledge base and splits it into retrievable chunks."""

from __future__ import annotations

import logging
from dataclasses import dataclass

import httpx

log = logging.getLogger(__name__)


@dataclass(frozen=True)
class Chunk:
    doc_id: str
    title: str
    text: str
    source: str  # site-relative page URL used as the citation link

    @property
    def search_text(self) -> str:
        # Title words are strong signals ("Accommodation", "Meal timings").
        return f"{self.title}. {self.text}"


def chunk_docs(docs: list[dict], max_words: int = 120, overlap: int = 20) -> list[Chunk]:
    """Docs from the site are mostly short; long ones are split with overlap."""
    chunks: list[Chunk] = []
    for doc in docs:
        title = str(doc.get("title", "")).strip()
        text = " ".join(str(doc.get("text", "")).split())
        source = str(doc.get("source", "/"))
        doc_id = str(doc.get("id", title))
        if not text:
            continue
        words = text.split()
        if len(words) <= max_words:
            chunks.append(Chunk(doc_id, title, text, source))
            continue
        step = max_words - overlap
        for i, start in enumerate(range(0, len(words), step)):
            piece = " ".join(words[start : start + max_words])
            chunks.append(Chunk(f"{doc_id}#{i}", title, piece, source))
            if start + max_words >= len(words):
                break
    return chunks


async def fetch_docs(url: str, key: str, timeout: float = 30.0) -> list[dict]:
    async with httpx.AsyncClient(timeout=timeout) as client:
        res = await client.get(url, headers={"x-chatbot-key": key})
        res.raise_for_status()
        data = res.json()
    docs = data.get("docs", [])
    log.info("Fetched %d knowledge docs from %s", len(docs), url)
    return docs
