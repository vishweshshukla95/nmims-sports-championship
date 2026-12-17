"""Hybrid retrieval: BM25 keyword search + FAISS semantic search, fused with
Reciprocal Rank Fusion (RRF).

Semantic search catches paraphrases ("where do we sleep?" -> Accommodation);
keyword search catches exact names and numbers ("Match 12", "Nardana").
If the embedding model can't load, the retriever falls back to BM25 only.
"""

from __future__ import annotations

import logging
import re
from dataclasses import dataclass

import numpy as np
from rank_bm25 import BM25Okapi

from .knowledge import Chunk

log = logging.getLogger(__name__)

STOPWORDS = {
    "a", "an", "the", "is", "are", "was", "were", "be", "to", "of", "and", "or", "in", "on",
    "at", "for", "with", "by", "from", "do", "does", "did", "i", "we", "our", "my", "you",
    "your", "it", "this", "that", "what", "which", "who", "whom", "when", "where", "how", "time", "need", "allowed", "available",
    "can", "will", "should", "there", "any", "me", "us", "about", "please", "tell", "know",
}

RRF_K = 60  # standard RRF constant

# Everyday words -> the words the championship pages actually use. Applied to
# queries only, so keyword search still works when people paraphrase.
SYNONYMS = {
    "sleep": ["stay", "accommodation"], "stay": ["accommodation"], "hostel": ["accommodation"],
    "room": ["accommodation"], "lodging": ["accommodation"],
    "pack": ["carry", "checklist"], "bring": ["carry", "checklist"],
    "food": ["meal"], "eat": ["meal"], "breakfast": ["meal"], "lunch": ["meal"], "dinner": ["meal"],
    "medical": ["first", "aid", "ambulance"], "doctor": ["medical", "ambulance"],
    "injury": ["medical", "first", "aid"], "hurt": ["medical", "first", "aid"],
    "far": ["km", "distance"], "distance": ["km"],
    "phone": ["contact"], "number": ["phone", "contact"], "call": ["phone", "contact"],
    "pickup": ["pick", "up"], "airport": ["pick", "up", "transit"], "station": ["railway", "pick", "up"],
    "document": ["eligibility", "proforma"], "id": ["identity", "card"],
    "result": ["winner", "match"], "won": ["winner"], "win": ["winner"], "score": ["result"],
}


def tokenize(text: str) -> list[str]:
    tokens = re.findall(r"[a-z0-9]+", text.lower())
    out = []
    for t in tokens:
        if t in STOPWORDS:
            continue
        # light plural stemming so "meals" matches "meal"
        if len(t) > 3 and t.endswith("s") and not t.endswith("ss"):
            t = t[:-1]
        out.append(t)
    return out


@dataclass
class Hit:
    chunk: Chunk
    score: float          # fused RRF score (for ranking)
    semantic: float       # cosine similarity, 0 if embeddings disabled
    keyword_overlap: int  # query terms found in the chunk


class HybridRetriever:
    def __init__(self, chunks: list[Chunk], embedder=None):
        self.chunks = chunks
        self._tokens = [tokenize(c.search_text) for c in chunks]
        self._bm25 = BM25Okapi(self._tokens) if chunks else None
        self._embedder = embedder
        self._index = None
        if embedder is not None and chunks:
            self._build_dense_index()

    @property
    def has_embeddings(self) -> bool:
        return self._index is not None

    def _embed(self, texts: list[str]) -> np.ndarray:
        vecs = np.array(list(self._embedder.embed(texts)), dtype="float32")
        norms = np.linalg.norm(vecs, axis=1, keepdims=True)
        return vecs / np.clip(norms, 1e-12, None)

    def _build_dense_index(self) -> None:
        try:
            import faiss

            vecs = self._embed([c.search_text for c in self.chunks])
            index = faiss.IndexFlatIP(vecs.shape[1])  # inner product on unit vectors = cosine
            index.add(vecs)
            self._index = index
        except Exception:  # noqa: BLE001 - degrade to keyword-only search
            log.exception("Dense index build failed; using BM25 only")
            self._index = None

    def search(self, query: str, k: int = 4) -> list[Hit]:
        if not self.chunks:
            return []
        n = len(self.chunks)
        q_tokens = tokenize(query)
        q_set = set(q_tokens)
        expanded = q_tokens + [syn for t in q_tokens for syn in SYNONYMS.get(t, [])]

        rrf = np.zeros(n)
        semantic = np.zeros(n)

        if self._bm25 is not None and q_tokens:
            bm25_scores = self._bm25.get_scores(expanded)
            for rank, idx in enumerate(np.argsort(-bm25_scores)):
                if bm25_scores[idx] <= 0:
                    break
                rrf[idx] += 1.0 / (RRF_K + rank + 1)

        if self._index is not None:
            qv = self._embed([query])
            sims, ids = self._index.search(qv, n)
            for rank, (idx, sim) in enumerate(zip(ids[0], sims[0])):
                if idx < 0:
                    continue
                semantic[idx] = float(sim)
                rrf[idx] += 1.0 / (RRF_K + rank + 1)

        order = np.argsort(-rrf)[:k]
        return [
            Hit(
                chunk=self.chunks[i],
                score=float(rrf[i]),
                semantic=float(semantic[i]),
                keyword_overlap=len(
                    {t for t in q_set if t in self._tokens[i]
                     or set(SYNONYMS.get(t, [])) & set(self._tokens[i])}
                ),
            )
            for i in order
            if rrf[i] > 0
        ]


def load_embedder(model_name: str):
    """Loads the ONNX build of all-MiniLM-L6-v2 via fastembed (no PyTorch needed,
    so it fits in a small free-tier server). Returns None if unavailable."""
    try:
        from fastembed import TextEmbedding

        return TextEmbedding(model_name=model_name)
    except Exception:  # noqa: BLE001
        log.exception("Could not load embedding model %s", model_name)
        return None
