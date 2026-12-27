"""Central localization manager with fallback to English."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from app.engine.finance import format_inr

_I18N_DIR = Path(__file__).resolve().parent
_CACHE: dict[str, dict[str, str]] = {}
SUPPORTED_LANGUAGES = ("en", "hi", "mr")


def load_bundle(lang_code: str) -> dict[str, str]:
    code = lang_code if lang_code in SUPPORTED_LANGUAGES else "en"
    if code not in _CACHE:
        path = _I18N_DIR / f"{code}.json"
        if path.exists():
            _CACHE[code] = json.loads(path.read_text(encoding="utf-8"))
        else:
            _CACHE[code] = {}
    return _CACHE[code]


def t(key: str, lang_code: str = "en", **kwargs: Any) -> str:
    bundle = load_bundle(lang_code)
    fallback = load_bundle("en")
    template = bundle.get(key) or fallback.get(key) or key
    if kwargs:
        try:
            return template.format(**kwargs)
        except (KeyError, ValueError):
            return template
    return template


def localized_field(obj: Any, base_name: str, lang_code: str = "en") -> str:
    code = lang_code if lang_code in SUPPORTED_LANGUAGES else "en"
    val = getattr(obj, f"{base_name}_{code}", None)
    if val:
        return val
    return getattr(obj, f"{base_name}_en", "")


def format_currency(amount: Any, lang_code: str = "en") -> str:
    # Indian rupee numbering is shared across EN, HI, MR in India
    _ = lang_code
    return format_inr(amount)
