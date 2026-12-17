"""Settings read from environment variables (see .env.example)."""

import os
from dataclasses import dataclass


@dataclass(frozen=True)
class Settings:
    knowledge_url: str
    service_key: str
    groq_api_key: str
    groq_model: str
    refresh_seconds: int
    use_embeddings: bool
    embedding_model: str = "sentence-transformers/all-MiniLM-L6-v2"
    top_k: int = 4
    max_attempts: int = 2  # retrieve -> (rewrite -> retrieve) at most twice


def load_settings() -> Settings:
    return Settings(
        knowledge_url=os.getenv("KNOWLEDGE_URL", "http://localhost:3000/api/chat/knowledge"),
        service_key=os.getenv("CHATBOT_SERVICE_KEY", ""),
        groq_api_key=os.getenv("GROQ_API_KEY", ""),
        groq_model=os.getenv("GROQ_MODEL", "openai/gpt-oss-20b"),
        refresh_seconds=int(os.getenv("REFRESH_SECONDS", "600")),
        use_embeddings=os.getenv("USE_EMBEDDINGS", "1") != "0",
    )
