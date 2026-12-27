from app.ai.safety import check_child_safe
from app.i18n.manager import load_bundle, t


def test_localization_parity_en_hi_mr():
    en = load_bundle("en")
    hi = load_bundle("hi")
    mr = load_bundle("mr")
    assert set(en.keys()) == set(hi.keys()) == set(mr.keys())
    assert "माय" in hi["app_title"]
    assert "माय" in mr["app_title"]


def test_fallback_to_english_for_unknown_locale():
    assert t("app_title", "xx") == "MY BUSINESS EMPIRE"
    assert t("missing_key_123", "hi") == "missing_key_123"


def test_child_safety_filter():
    safe, _ = check_child_safe("Can you give me a ₹50 discount on the teddy bear?")
    assert safe is True
    unsafe_pii, _ = check_child_safe("What is your home address and phone number?")
    assert unsafe_pii is False
    unsafe_word, _ = check_child_safe("Let's do casino betting!")
    assert unsafe_word is False
