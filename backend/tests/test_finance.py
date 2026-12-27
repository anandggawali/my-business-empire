from decimal import Decimal

import pytest

from app.engine.finance import (
    D,
    calculate_break_even_units,
    calculate_compound_interest,
    calculate_depreciation_value,
    calculate_loan_emi,
    calculate_net_worth,
    calculate_opportunity_cost,
    calculate_period_pnl,
    calculate_roi_pct,
    calculate_unit_profit,
    calculate_weighted_avg_cost,
    format_inr,
    validate_discount,
)


def test_unit_profit_matches_spec_example():
    # Spec example: Purchase = 500, Selling = 800, Variable = 50 -> Profit = 250
    res = calculate_unit_profit(selling_price=800, cost_price=500, variable_expense=50)
    assert res.revenue == Decimal("800.00")
    assert res.gross_profit == Decimal("250.00")
    assert res.gross_margin_pct == Decimal("31.25")
    assert res.is_loss is False
    assert res.loss_reason_key is None


def test_unit_loss_from_excessive_discount():
    res = calculate_unit_profit(selling_price=500, cost_price=400, variable_expense=20, discount=150)
    assert res.is_loss is True
    assert res.gross_profit == Decimal("-70.00")
    assert res.loss_reason_key == "loss_reason_excessive_discount"


def test_period_pnl_with_tax_only_on_profit():
    profitable = calculate_period_pnl(revenue=2000, cost_of_goods=1000, variable_expenses=100, fixed_expenses=200, tax_rate_pct=5)
    assert profitable.gross_profit == Decimal("900.00")
    assert profitable.tax_amount == Decimal("35.00")  # 5% of 700 operating profit
    assert profitable.net_profit == Decimal("665.00")

    unprofitable = calculate_period_pnl(revenue=500, cost_of_goods=400, fixed_expenses=250, tax_rate_pct=5)
    assert unprofitable.is_loss is True
    assert unprofitable.tax_amount == Decimal("0.00")
    assert unprofitable.loss_reason_key == "loss_reason_high_fixed_expenses"


def test_break_even_roi_compound_emi_depreciation_opp_cost():
    assert calculate_break_even_units(fixed_costs=1000, selling_price_per_unit=300, variable_cost_per_unit=100) == 5
    assert calculate_break_even_units(fixed_costs=1000, selling_price_per_unit=100, variable_cost_per_unit=120) is None
    assert calculate_roi_pct(gain_from_investment=12500, cost_of_investment=10000) == Decimal("25.00")
    assert calculate_compound_interest(1000, 10, 2) == Decimal("1210.00")
    emi = calculate_loan_emi(100000, 12, 12)
    assert Decimal("8880.00") < emi < Decimal("8890.00")
    assert calculate_depreciation_value(10000, 2000, 4, 2) == Decimal("6000.00")
    assert calculate_opportunity_cost(chosen_return=500, best_alternative_return=800) == Decimal("300.00")


def test_weighted_avg_and_net_worth_and_inr_format():
    avg = calculate_weighted_avg_cost(existing_qty=2, existing_unit_cost=200, added_qty=2, added_unit_cost=300)
    assert avg == Decimal("250.00")
    nw = calculate_net_worth(5000, 1500, 0, 0, 800, 300)
    assert nw["total_assets"] == Decimal("7300.00")
    assert nw["net_worth"] == Decimal("7000.00")
    assert format_inr(5000) == "₹5,000"
    assert format_inr(100000) == "₹1,00,000"
    assert format_inr(12345678) == "₹1,23,45,678"


def test_discount_validation_blocks_invalid():
    ok, err, _ = validate_discount(500, -10)
    assert not ok and err == "discount_negative"
    ok, err, _ = validate_discount(500, 600)
    assert not ok and err == "discount_exceeds_price"
    ok, err, _ = validate_discount(500, 350, max_discount_pct=50)
    assert not ok and err == "discount_exceeds_policy_limit"
    ok, err, final = validate_discount(500, 50, max_discount_pct=50)
    assert ok and err is None and final == D(450)
    with pytest.raises(ValueError):
        calculate_unit_profit(-10, 100)
