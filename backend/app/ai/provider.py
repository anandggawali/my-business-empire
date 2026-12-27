"""Environment-driven LLM provider adapter with transparent mock fallback.

When LLM_API_KEY is missing or LLM_PROVIDER=mock, this explicitly reports
`ai_mode = "mock_dev"` so the game never pretends rule-based dialogue is live LLM.
"""

from __future__ import annotations

import httpx

from app.config import settings


def generate_live_llm_line(
    system_prompt: str,
    user_message: str,
    fallback_text: str,
) -> tuple[str, str]:
    """Attempt live LLM call if configured; otherwise return fallback + 'mock_dev'."""
    if not settings.is_live_llm_enabled:
        return fallback_text, "mock_dev"

    try:
        if settings.llm_provider == "gemini":
            url = (
                f"https://generativelanguage.googleapis.com/v1beta/models/"
                f"{settings.llm_model}:generateContent"
            )
            payload = {
                "systemInstruction": {"parts": [{"text": system_prompt}]},
                "contents": [{"role": "user", "parts": [{"text": user_message}]}],
                "generationConfig": {"temperature": 0.6, "maxOutputTokens": 140},
            }
            with httpx.Client(timeout=8.0) as client:
                resp = client.post(url, params={"key": settings.llm_api_key}, json=payload)
                resp.raise_for_status()
                data = resp.json()
                text = (
                    data["candidates"][0]["content"]["parts"][0]["text"].strip()
                )
                return text, "live_llm"

        if settings.llm_provider == "openai":
            url = "https://api.openai.com/v1/chat/completions"
            headers = {"Authorization": f"Bearer {settings.llm_api_key}"}
            payload = {
                "model": settings.llm_model,
                "messages": [
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_message},
                ],
                "max_tokens": 140,
                "temperature": 0.6,
            }
            with httpx.Client(timeout=8.0) as client:
                resp = client.post(url, headers=headers, json=payload)
                resp.raise_for_status()
                data = resp.json()
                text = data["choices"][0]["message"]["content"].strip()
                return text, "live_llm"
    except Exception:
        # Gracefully degrade to clearly tagged rule-based mode
        return fallback_text, "mock_dev"

    return fallback_text, "mock_dev"
