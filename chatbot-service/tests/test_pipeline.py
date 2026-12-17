"""Run with:  pytest -q   (from chatbot-service/)"""

import hashlib

import numpy as np
import pytest

from app.knowledge import chunk_docs
from app.pipeline import NOT_FOUND, RagPipeline, is_relevant
from app.retriever import HybridRetriever, tokenize

DOCS = [
    {"id": "reporting", "title": "Reporting time and venue", "source": "/travel",
     "text": "Teams must report on 26th October 2026, 12:00 Noon. Venue address: Mukesh Patel Technology Park - Shirpur Campus, Babulde, Shirpur 425405."},
    {"id": "meals", "title": "Food and meal timings", "source": "/travel",
     "text": "Vegetarian meals are served daily in the dining hall. Breakfast: 7:00 AM - 9:30 AM; Lunch: 12:00 PM - 2:00 PM; Campus Canteen: 4:00 PM - 7:00 PM; Dinner: 8:00 PM - 10:00 PM."},
    {"id": "accommodation", "title": "Accommodation", "source": "/travel",
     "text": "Accommodation (sharing basis, with comfortable bedding) is provided at MPTP Shirpur Campus hostels and MRP School."},
    {"id": "pickup", "title": "Travel pick-up", "source": "/travel",
     "text": "Complimentary pick-up is arranged from all the nearest railway stations and airports. Nearest hubs: Nardana Railway Station (~15 km), Indore International Airport (~200 km)."},
    {"id": "contacts", "title": "Organising committee contacts", "source": "/contact",
     "text": "Tushar Jain, Sports Incharge, phone +91 95886 75238; Aryan Pawar, Sports Council Member, phone +91 91569 88019."},
    {"id": "eligibility", "title": "Player eligibility and documents", "source": "/rules",
     "text": "Eligibility requirements: proof of fee payment with previous mark sheet, signed photo identity card, and one typed signed Eligibility Proforma submitted on arrival."},
    {"id": "match-1", "title": "Cricket Men - Match 12 (final)", "source": "/sports/cricket",
     "text": "Match 12: Cricket Men, final round. NMIMS Mumbai vs NMIMS Shirpur. Status: completed. Winner: NMIMS Shirpur. Result: Shirpur won by 6 wickets."},
]


class FakeEmbedder:
    """Deterministic bag-of-words hashing embedder so FAISS code runs offline."""

    def embed(self, texts):
        for t in texts:
            v = np.zeros(256, dtype="float32")
            for tok in tokenize(t):
                v[int(hashlib.md5(tok.encode()).hexdigest(), 16) % 256] += 1
            yield v


class FakeLLM:
    def __init__(self, rewrite_to=None):
        self.rewrite_to = rewrite_to
        self.calls = []

    def complete(self, system, messages, max_tokens=400):
        self.calls.append(system[:20])
        if system.startswith("Rewrite"):
            return self.rewrite_to or messages[-1]["content"].split("Latest question: ")[-1]
        ctx = messages[-1]["content"]
        if "Dinner" in ctx and "dinner" in ctx.lower():
            return "Dinner is served from 8:00 PM to 10:00 PM."
        return "NOT_FOUND"


@pytest.fixture
def chunks():
    return chunk_docs(DOCS)


@pytest.mark.parametrize("embedder", [None, FakeEmbedder()], ids=["bm25-only", "hybrid"])
@pytest.mark.parametrize(
    "question,expected_doc",
    [
        ("When should teams report?", "reporting"),
        ("What are the meal timings?", "meals"),
        ("Where will we stay? accommodation", "accommodation"),
        ("Is pick up available from Nardana station?", "pickup"),
        ("Phone number of Tushar Jain", "contacts"),
        ("What documents are needed for eligibility?", "eligibility"),
        ("Who won the cricket final?", "match-1"),
    ],
)
def test_retrieval_top1(chunks, embedder, question, expected_doc):
    hits = HybridRetriever(chunks, embedder).search(question, k=3)
    assert hits and hits[0].chunk.doc_id == expected_doc


def test_offline_mode_returns_best_passage_with_source(chunks):
    result = RagPipeline(HybridRetriever(chunks)).answer("What are the meal timings?")
    assert result.grounded
    assert "Dinner: 8:00 PM" in result.answer
    assert result.sources == [{"title": "Food and meal timings", "url": "/travel"}]


def test_off_topic_question_is_refused(chunks):
    result = RagPipeline(HybridRetriever(chunks)).answer("What is the capital of France?")
    assert not result.grounded and result.answer == NOT_FOUND


def test_weak_query_is_rewritten_then_answered(chunks):
    llm = FakeLLM(rewrite_to="dinner meal timings")
    pipeline = RagPipeline(HybridRetriever(chunks), llm, max_attempts=2)
    result = pipeline.answer("when do we get grub at night?")
    assert result.attempts == 2
    assert result.answer == "Dinner is served from 8:00 PM to 10:00 PM."
    assert any(s["url"] == "/travel" for s in result.sources)


def test_llm_not_found_maps_to_refusal(chunks):
    pipeline = RagPipeline(HybridRetriever(chunks), FakeLLM())
    result = pipeline.answer("What are the accommodation details?")
    assert not result.grounded


def test_relevance_grading_needs_query_terms(chunks):
    retriever = HybridRetriever(chunks)
    assert is_relevant(retriever.search("meal timings"), "meal timings", False)
    assert not is_relevant(retriever.search("quantum physics"), "quantum physics", False)


def test_long_docs_are_split_with_overlap():
    long = [{"id": "x", "title": "T", "text": " ".join(f"w{i}" for i in range(300)), "source": "/"}]
    pieces = chunk_docs(long, max_words=120, overlap=20)
    assert len(pieces) == 3
    assert pieces[1].text.split()[0] == "w100"
