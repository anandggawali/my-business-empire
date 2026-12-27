"""Application configuration loaded strictly from environment variables."""

from __future__ import annotations

import os
from dataclasses import dataclass, field
from pathlib import Path

try:
    from dotenv import load_dotenv

    load_dotenv(Path(__file__).resolve().parent.parent / ".env")
except ImportError:
    pass


def _parse_bool(value: str | None, default: bool = False) -> bool:
    if value is None:
        return default
    return value.strip().lower() in {"1", "true", "yes", "on"}


def _parse_origins(value: str | None) -> list[str]:
    if not value:
        return [
            "http://localhost:8000",
            "http://127.0.0.1:8000",
            "http://localhost:5173",
            "http://127.0.0.1:5173",
        ]
    return [item.strip() for item in value.split(",") if item.strip()]


@dataclass(frozen=True)
class Settings:
    app_name: str = "MY BUSINESS EMPIRE API"
    app_version: str = "1.0.0"
    app_env: str = field(default_factory=lambda: os.getenv("APP_ENV", "development"))
    host: str = field(default_factory=lambda: os.getenv("APP_HOST", "127.0.0.1"))
    port: int = field(default_factory=lambda: int(os.getenv("APP_PORT", "8000")))
    database_url: str = field(
        default_factory=lambda: os.getenv(
            "DATABASE_URL",
            f"sqlite:///{(Path(__file__).resolve().parent.parent / 'my_business_empire.db').as_posix()}",
        )
    )
    llm_provider: str = field(
        default_factory=lambda: os.getenv("LLM_PROVIDER", "mock").strip().lower()
    )
    llm_model: str = field(
        default_factory=lambda: os.getenv("LLM_MODEL", "gemini-2.0-flash").strip()
    )
    llm_api_key: str = field(default_factory=lambda: os.getenv("LLM_API_KEY", "").strip())
    cors_origins: list[str] = field(
        default_factory=lambda: _parse_origins(os.getenv("CORS_ORIGINS"))
    )
    max_daily_play_minutes: int = field(
        default_factory=lambda: int(os.getenv("MAX_DAILY_PLAY_MINUTES", "90"))
    )
    retain_voice_recordings: bool = field(
        default_factory=lambda: _parse_bool(os.getenv("RETAIN_VOICE_RECORDINGS"), False)
    )

    @property
    def is_live_llm_enabled(self) -> bool:
        return self.llm_provider in {"gemini", "openai"} and bool(self.llm_api_key)

    @property
    def ai_mode_label(self) -> str:
        return "live_llm" if self.is_live_llm_enabled else "mock_dev"


settings = Settings()
