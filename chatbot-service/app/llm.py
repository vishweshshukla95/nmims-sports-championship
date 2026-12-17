"""Thin wrapper around Groq's chat API so the pipeline can be tested with a fake."""

from __future__ import annotations


class GroqLLM:
    def __init__(self, api_key: str, model: str, timeout: float = 30.0):
        from groq import Groq

        self._client = Groq(api_key=api_key, timeout=timeout)
        self._model = model

    def complete(self, system: str, messages: list[dict], max_tokens: int = 400) -> str:
        res = self._client.chat.completions.create(
            model=self._model,
            messages=[{"role": "system", "content": system}, *messages],
            temperature=0.2,
            max_tokens=max_tokens,
        )
        return res.choices[0].message.content or ""
