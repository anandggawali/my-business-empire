"""Multilingual AI customer, supplier, and advisor dialogue orchestrator."""

from __future__ import annotations

import re
from decimal import Decimal

from app.ai.provider import generate_live_llm_line
from app.ai.safety import check_child_safe, sanitize_player_input
from app.engine.finance import D, format_inr
from app.engine.negotiation import (
    CustomerNegotiationState,
    SupplierQuote,
    evaluate_customer_response,
    evaluate_supplier_negotiation,
)
from app.i18n.manager import t

_NUM_RE = re.compile(r"(\d+(?:\.\d{1,2})?)")


def extract_price_from_text(text: str) -> Decimal | None:
    """Extract a realistic rupee price spoken/typed by the child (e.g. '₹650' or '650 rupees')."""
    matches = _NUM_RE.findall(text.replace(",", ""))
    if not matches:
        return None
    # Prefer the largest number in negotiation sentences (avoids grabbing quantity like '2 cars')
    candidates = [Decimal(m) for m in matches if Decimal(m) >= Decimal("10")]
    if candidates:
        return D(candidates[-1])
    return D(matches[-1])


def handle_customer_turn(
    player_message: str,
    customer_name: str,
    personality_name: str,
    product_name: str,
    product_description: str,
    state: CustomerNegotiationState,
    explicit_offer_unit: Decimal | None,
    lang_code: str,
    code_switching: bool = False,
) -> dict:
    """Process one player utterance with an AI customer using deterministic negotiation."""
    cleaned = sanitize_player_input(player_message)
    is_safe, _ = check_child_safe(cleaned)
    if not is_safe:
        return {
            "reply": t("safety_redirect", lang_code),
            "decision": "chat",
            "ai_mode": "mock_dev",
            "structured_action": {"action": "safety_redirect"},
            "teaching_tip": t("tip_check_profit_before_discount", lang_code),
        }

    lower = cleaned.lower()
    offer = explicit_offer_unit if explicit_offer_unit is not None else extract_price_from_text(cleaned)

    # Question about quality / features
    if offer is None and any(
        w in lower for w in ("quality", "feature", "detail", "how", "क्वालिटी", "कैसा", "दर्जा", "कसे", "माहिती")
    ):
        replies = {
            "en": f"That sounds interesting! {product_description} What's the best price you can offer for {state.quantity}x {product_name}?",
            "hi": f"अच्छा लगता है! {product_description} {state.quantity} {product_name} का सबसे अच्छा दाम क्या होगा?",
            "mr": f"छान वाटतेय! {product_description} {state.quantity} {product_name} साठी सर्वोत्तम भाव काय असेल?",
        }
        base = replies.get(lang_code, replies["en"])
        return {
            "reply": base,
            "decision": "chat",
            "ai_mode": "mock_dev",
            "structured_action": {"action": "check_product_price", "product_id": state.customer_id},
            "teaching_tip": t("tip_check_profit_before_discount", lang_code),
        }

    # No numeric offer given -> gently prompt for a price
    if offer is None:
        prompts = {
            "en": f"I'd love to buy {state.quantity}x {product_name}. Could you tell me your price in ₹?",
            "hi": f"मुझे {state.quantity} {product_name} लेना है। कृपया ₹ में अपना दाम बताएं।",
            "mr": f"मला {state.quantity} {product_name} घ्यायचे आहे. कृपया ₹ मध्ये तुमची किंमत सांगा.",
        }
        return {
            "reply": prompts.get(lang_code, prompts["en"]),
            "decision": "chat",
            "ai_mode": "mock_dev",
            "structured_action": {"action": "request_price"},
            "teaching_tip": t("tip_check_profit_before_discount", lang_code),
        }

    outcome = evaluate_customer_response(state, offer)
    if outcome.decision == "accept":
        fallback = t("cust_accept", lang_code, price=format_inr(offer))
        action = {
            "action": "finalize_sale",
            "unit_price": str(offer),
            "quantity": state.quantity,
            "total": str(D(offer * state.quantity)),
            "satisfaction_delta": outcome.satisfaction_delta,
        }
    elif outcome.decision == "counter":
        fallback = t(
            "cust_counter",
            lang_code,
            price=format_inr(outcome.customer_offer_unit or offer),
        )
        action = {
            "action": "propose_counteroffer",
            "customer_offer_unit": str(outcome.customer_offer_unit),
            "quantity": state.quantity,
            "customer_offer_total": str(outcome.customer_offer_total),
            "satisfaction_delta": outcome.satisfaction_delta,
        }
    else:
        fallback = t("cust_walk_away", lang_code)
        action = {
            "action": "walk_away",
            "satisfaction_delta": outcome.satisfaction_delta,
            "reason_code": outcome.reason_code,
        }

    lang_hint = {"en": "English", "hi": "natural conversational Hindi (Devanagari)", "mr": "natural conversational Marathi (Devanagari)"}.get(lang_code, "English")
    if code_switching and lang_code != "en":
        lang_hint += " with friendly everyday English business words mixed naturally"
    system_prompt = (
        f"You are {customer_name}, a {personality_name} customer in a children's 3D toy shop game. "
        f"Speak in {lang_hint}. Keep it short (1-2 friendly sentences), age-appropriate, and NEVER change numbers. "
        f"The game engine already decided: {outcome.decision}. "
        f"If counteroffer, quote {format_inr(outcome.customer_offer_unit or offer)} per unit. "
        f"If accepted, confirm {format_inr(offer)} per unit."
    )
    reply, mode = generate_live_llm_line(system_prompt, cleaned, fallback)

    return {
        "reply": reply,
        "decision": outcome.decision,
        "customer_offer_unit": str(outcome.customer_offer_unit) if outcome.customer_offer_unit else None,
        "customer_offer_total": str(outcome.customer_offer_total) if outcome.customer_offer_total else None,
        "satisfaction_delta": outcome.satisfaction_delta,
        "reason_code": outcome.reason_code,
        "teaching_tip": t(outcome.teaching_tip_key, lang_code),
        "structured_action": action,
        "ai_mode": mode,
    }


def handle_supplier_turn(
    supplier_name: str,
    product_name: str,
    quote: SupplierQuote,
    player_offer_unit: Decimal,
    lang_code: str,
) -> dict:
    """Process one wholesale supplier negotiation round deterministically."""
    result = evaluate_supplier_negotiation(quote, player_offer_unit)
    if result["decision"] == "accept":
        unit = format_inr(result["agreed_unit_price"])
        fallback_map = {
            "en": f"Agreed! {supplier_name} can supply {quote.quantity}x {product_name} at {unit} each (+ {format_inr(quote.delivery_charge)} delivery).",
            "hi": f"मंज़ूर! {supplier_name} आपको {quote.quantity} {product_name}, {unit} प्रति पीस (+ {format_inr(quote.delivery_charge)} डिलीवरी) में देगा।",
            "mr": f"मंजूर! {supplier_name} तुम्हाला {quote.quantity} {product_name}, {unit} प्रति नग (+ {format_inr(quote.delivery_charge)} डिलिव्हरी) मध्ये देईल.",
        }
        return {
            "reply": fallback_map.get(lang_code, fallback_map["en"]),
            "decision": "accept",
            "agreed_unit_price": str(result["agreed_unit_price"]),
            "delivery_charge": str(result["delivery_charge"]),
            "total_cost": str(result["total_cost"]),
            "ai_mode": "mock_dev",
        }

    counter = format_inr(result["counter_unit_price"])
    fallback_map = {
        "en": f"That's below my cost! The lowest I can offer for {quote.quantity}x {product_name} is {counter} each.",
        "hi": f"इतने कम दाम में मुझे नुकसान होगा। {quote.quantity} {product_name} के लिए मेरा आख़िरी दाम {counter} प्रति पीस है।",
        "mr": f"एवढ्या कमी भावात मला तोटा होईल. {quote.quantity} {product_name} साठी माझा शेवटचा भाव {counter} प्रति नग आहे.",
    }
    return {
        "reply": fallback_map.get(lang_code, fallback_map["en"]),
        "decision": "counter",
        "counter_unit_price": str(result["counter_unit_price"]),
        "delivery_charge": str(result["delivery_charge"]),
        "total_cost": str(result["total_cost"]),
        "ai_mode": "mock_dev",
    }
