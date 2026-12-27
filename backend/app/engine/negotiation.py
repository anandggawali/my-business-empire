"""Deterministic negotiation logic for AI customers and suppliers.

The LLM renders natural language in English/Hindi/Marathi, while THIS module
decides budgets, minimum acceptable prices, acceptance/rejection, counteroffers,
walk-aways, satisfaction deltas, and customer memory.
"""

from __future__ import annotations

from dataclasses import dataclass
from decimal import Decimal, ROUND_HALF_UP

from app.engine.finance import D, ZERO


@dataclass(frozen=True)
class CustomerNegotiationState:
    customer_id: str
    personality_id: str
    suggested_price: Decimal
    unit_cost: Decimal
    quantity: int
    budget_per_unit: Decimal
    price_sensitivity: Decimal
    quality_focus: Decimal
    product_quality: int  # 1..5
    patience: int
    round_number: int
    reputation_score: int  # 0..100
    previous_purchases: int


@dataclass(frozen=True)
class NegotiationOutcome:
    decision: str  # "accept" | "counter" | "walk_away"
    customer_offer_unit: Decimal | None
    customer_offer_total: Decimal | None
    satisfaction_delta: int
    reason_code: str
    teaching_tip_key: str


def compute_customer_budget(
    suggested_price: Decimal,
    max_willing_pct: Decimal,
    reputation_score: int,
    product_quality: int,
    previous_purchases: int,
) -> Decimal:
    """Compute a customer's hidden max willingness to pay per unit."""
    rep_bonus = Decimal(str(max(-10, min(15, (reputation_score - 60) * 0.25)))) / Decimal("100")
    quality_bonus = Decimal(str((product_quality - 3) * 0.03))
    loyalty_bonus = Decimal("0.04") if previous_purchases >= 2 else ZERO
    multiplier = max(Decimal("0.75"), max_willing_pct + rep_bonus + quality_bonus + loyalty_bonus)
    return (D(suggested_price) * multiplier).quantize(Decimal("1"), rounding=ROUND_HALF_UP)


def evaluate_customer_response(
    state: CustomerNegotiationState,
    player_offer_unit: Decimal,
) -> NegotiationOutcome:
    """Evaluate a player's offered unit price deterministically."""
    offer = D(player_offer_unit)
    if offer <= ZERO:
        return NegotiationOutcome(
            decision="walk_away",
            customer_offer_unit=None,
            customer_offer_total=None,
            satisfaction_delta=-10,
            reason_code="invalid_zero_offer",
            teaching_tip_key="tip_never_price_zero",
        )

    budget = D(state.budget_per_unit)
    suggested = D(state.suggested_price)
    ratio_to_budget = offer / budget if budget > ZERO else Decimal("9.99")

    # Extremely high price -> immediate walk-away for price-sensitive buyers
    if offer > D(suggested * Decimal("1.45")):
        return NegotiationOutcome(
            decision="walk_away",
            customer_offer_unit=None,
            customer_offer_total=None,
            satisfaction_delta=-12,
            reason_code="price_way_too_high",
            teaching_tip_key="tip_fair_pricing",
        )

    # Offer fits inside customer's budget
    if offer <= budget:
        # Bargainers still like to haggle on round 1 unless price is already great
        if (
            state.personality_id in {"bargainer", "price_sensitive", "difficult"}
            and state.round_number == 1
            and offer > D(budget * Decimal("0.90"))
        ):
            counter = (offer * Decimal("0.90")).quantize(Decimal("5"), rounding=ROUND_HALF_UP)
            counter = max(D(suggested * Decimal("0.70")), min(counter, budget))
            return NegotiationOutcome(
                decision="counter",
                customer_offer_unit=D(counter),
                customer_offer_total=D(counter * state.quantity),
                satisfaction_delta=0,
                reason_code="bargainer_counter",
                teaching_tip_key="tip_check_profit_before_discount",
            )

        sat_bonus = 12 if offer <= D(budget * Decimal("0.92")) else 6
        if offer < state.unit_cost:
            tip = "tip_warning_sold_below_cost"
        elif ratio_to_budget <= Decimal("0.92"):
            tip = "tip_happy_customer_repeat"
        else:
            tip = "tip_great_negotiation"

        return NegotiationOutcome(
            decision="accept",
            customer_offer_unit=offer,
            customer_offer_total=D(offer * state.quantity),
            satisfaction_delta=sat_bonus,
            reason_code="deal_accepted",
            teaching_tip_key=tip,
        )

    # Offer exceeds budget: check patience
    if state.round_number >= state.patience:
        return NegotiationOutcome(
            decision="walk_away",
            customer_offer_unit=None,
            customer_offer_total=None,
            satisfaction_delta=-8,
            reason_code="budget_exceeded_patience_out",
            teaching_tip_key="tip_walk_away_learn",
        )

    # Otherwise make a realistic counteroffer moving slightly toward the player
    gap = offer - budget
    stretch = gap * Decimal("0.20") if state.quality_focus >= Decimal("0.60") else ZERO
    raw_counter = min(offer - Decimal("10"), budget + stretch)
    raw_counter = max(D(suggested * Decimal("0.65")), raw_counter)
    counter_unit = (raw_counter / Decimal("10")).quantize(Decimal("1"), rounding=ROUND_HALF_UP) * Decimal("10")
    if counter_unit <= ZERO:
        counter_unit = D(budget)

    return NegotiationOutcome(
        decision="counter",
        customer_offer_unit=D(counter_unit),
        customer_offer_total=D(counter_unit * state.quantity),
        satisfaction_delta=-2 if offer > D(budget * Decimal("1.15")) else 1,
        reason_code="over_budget_counter",
        teaching_tip_key="tip_split_the_difference",
    )


@dataclass(frozen=True)
class SupplierQuote:
    supplier_id: str
    base_unit_price: Decimal
    quantity: int
    bulk_discount_qty: int
    bulk_discount_pct: Decimal
    delivery_charge: Decimal
    min_acceptable_pct: Decimal

    @property
    def quoted_unit_price(self) -> Decimal:
        if self.quantity >= self.bulk_discount_qty:
            discount = self.base_unit_price * (self.bulk_discount_pct / Decimal("100"))
            return D(self.base_unit_price - discount)
        return D(self.base_unit_price)

    @property
    def min_acceptable_unit_price(self) -> Decimal:
        return D(self.base_unit_price * self.min_acceptable_pct)


def evaluate_supplier_negotiation(
    quote: SupplierQuote,
    player_offer_unit: Decimal,
) -> dict:
    """Evaluate a player's wholesale counteroffer against supplier rules."""
    offer = D(player_offer_unit)
    quoted = quote.quoted_unit_price
    floor = quote.min_acceptable_unit_price

    if offer >= quoted:
        return {
            "decision": "accept",
            "agreed_unit_price": offer,
            "delivery_charge": quote.delivery_charge,
            "total_cost": D(offer * quote.quantity + quote.delivery_charge),
            "reason_code": "accepted_at_or_above_quote",
        }
    if offer >= floor:
        return {
            "decision": "accept",
            "agreed_unit_price": offer,
            "delivery_charge": quote.delivery_charge,
            "total_cost": D(offer * quote.quantity + quote.delivery_charge),
            "reason_code": "accepted_within_margin",
        }
    counter = D((floor + quoted) / Decimal("2"))
    return {
        "decision": "counter",
        "counter_unit_price": counter,
        "min_hint_met": False,
        "delivery_charge": quote.delivery_charge,
        "total_cost": D(counter * quote.quantity + quote.delivery_charge),
        "reason_code": "below_supplier_floor",
    }
