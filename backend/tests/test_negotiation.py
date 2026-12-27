from decimal import Decimal

from app.engine.negotiation import (
    CustomerNegotiationState,
    SupplierQuote,
    evaluate_customer_response,
    evaluate_supplier_negotiation,
)


def _state(personality="loyal", budget=750, patience=3, round_no=1):
    return CustomerNegotiationState(
        customer_id="c1",
        personality_id=personality,
        suggested_price=Decimal("750"),
        unit_cost=Decimal("450"),
        quantity=1,
        budget_per_unit=Decimal(str(budget)),
        price_sensitivity=Decimal("0.6"),
        quality_focus=Decimal("0.5"),
        product_quality=4,
        patience=patience,
        round_number=round_no,
        reputation_score=70,
        previous_purchases=1,
    )


def test_accepts_fair_offer_within_budget():
    out = evaluate_customer_response(_state("loyal", budget=750), Decimal("720"))
    assert out.decision == "accept"
    assert out.satisfaction_delta > 0


def test_bargainer_counters_round_one():
    out = evaluate_customer_response(_state("bargainer", budget=750, round_no=1), Decimal("740"))
    assert out.decision == "counter"
    assert out.customer_offer_unit < Decimal("740")


def test_walks_away_when_over_budget_and_out_of_patience():
    out = evaluate_customer_response(_state("impatient", budget=700, patience=1, round_no=1), Decimal("820"))
    assert out.decision == "walk_away"
    assert out.satisfaction_delta < 0


def test_walks_away_when_price_absurdly_high():
    out = evaluate_customer_response(_state("premium", budget=900, patience=4, round_no=1), Decimal("1500"))
    assert out.decision == "walk_away"


def test_supplier_bulk_discount_and_floor():
    quote = SupplierQuote(
        supplier_id="s1",
        base_unit_price=Decimal("500"),
        quantity=10,
        bulk_discount_qty=10,
        bulk_discount_pct=Decimal("10"),
        delivery_charge=Decimal("50"),
        min_acceptable_pct=Decimal("0.85"),
    )
    assert quote.quoted_unit_price == Decimal("450.00")
    assert quote.min_acceptable_unit_price == Decimal("425.00")

    ok = evaluate_supplier_negotiation(quote, Decimal("430"))
    assert ok["decision"] == "accept"
    assert ok["total_cost"] == Decimal("4350.00")

    low = evaluate_supplier_negotiation(quote, Decimal("300"))
    assert low["decision"] == "counter"
    assert low["counter_unit_price"] >= quote.min_acceptable_unit_price
