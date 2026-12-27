"""Child-safety filter for player messages and AI responses."""

from __future__ import annotations

import re

_BLOCKED_PATTERNS = [
    r"\b(kill|murder|weapon|gun|bomb|drug|alcohol|beer|wine|gamble|betting|casino|porn|sex|nude|suicide|self[- ]harm)\b",
    r"\b(password|credit\s*card|debit\s*card|bank\s*account|otp|cvv|home\s*address|phone\s*number)\b",
    r"(गाली|मार डाल|जुआ|शराब|हथियार)",
    r"(मारणे|जुगार|दारू|शस्त्र)",
]

_COMPILED = [re.compile(pat, re.IGNORECASE) for pat in _BLOCKED_PATTERNS]


def check_child_safe(text: str) -> tuple[bool, str | None]:
    """Return (is_safe, reason). Strips unsafe or PII-seeking content."""
    if not text or not text.strip():
        return True, None
    for pat in _COMPILED:
        if pat.search(text):
            return False, "unsafe_or_pii_content"
    return True, None


def sanitize_player_input(text: str, max_len: int = 320) -> str:
    """Trim whitespace and enforce safe length limit."""
    return " ".join(text.strip().split())[:max_len]
