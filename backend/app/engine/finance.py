"""Pure Decimal financial calculation engine.

All money calculations in MY BUSINESS EMPIRE MUST flow through this module.
The AI/LLM layer may never invent or mutate balances, prices, costs, or profits.
"""

from __future__ import annotations

from dataclasses import dataclass
from decimal import Decimal, InvalidOperation, ROUND_HALF_UP

TWO_DP = Decimal("0.01")
ZERO = Decimal("0.00")
HUNDRED = Decimal("100")


def D(value: Decimal | int | float | str) -> Decimal:
    """Convert any numeric input safely into a 2-decimal quantized Decimal."""
    if isinstance(value, Decimal):
        return value.quantize(TWO_DP, rounding=ROUND_HALF_UP)
    try:
        return Decimal(str(value)).quantize(TWO_DP, rounding=ROUND_HALF_UP)
    except (InvalidOperation, ValueError, TypeError) as exc:
        raise ValueError(f"Invalid monetary value: {value!r}") from exc


def format_inr(amount: Decimal | int | float | str, include_paise: bool = False) -> str:
    """Format a number using standard Indian numbering (e.g., ₹1,00,000 or ₹5,000)."""
    val = D(amount)
    sign = "-" if val < ZERO else ""
    abs_val = abs(val)
    whole_str, frac_str = f"{abs_val:.2f}".split(".")
    if len(whole_str) > 3:
        last_three = whole_str[-3:]
        rest = whole_str[:-3]
        groups = []
        while len(rest) > 2:
            groups.insert(0, rest[-2:])
            rest = rest[:-2]
        if rest:
            groups.insert(0, rest)
        formatted_whole = ",".join(groups) + "," + last_three
    else:
        formatted_whole = whole_str

    if include_paise or frac_str != "00":
        return f"{sign}₹{formatted_whole}.{frac_str}"
    return f"{sign}₹{formatted_whole}"


@dataclass(frozen=True)
class ProfitBreakdown:
    revenue: Decimal
    cost_of_goods: Decimal
    variable_expenses: Decimal
    gross_profit: Decimal
    gross_margin_pct: Decimal
    fixed_expenses: Decimal
    tax_amount: Decimal
    net_profit: Decimal
    net_margin_pct: Decimal
    is_loss: bool
    loss_reason_key: str | None


def calculate_unit_profit(
    selling_price: Decimal | int | float | str,
    cost_price: Decimal | int | float | str,
    variable_expense: Decimal | int | float | str = 0,
    discount: Decimal | int | float | str = 0,
) -> ProfitBreakdown:
    """Calculate exact profit/loss for a single unit sale."""
    sp = D(selling_price)
    cp = D(cost_price)
    ve = D(variable_expense)
    disc = D(discount)
    if sp < ZERO or cp < ZERO or ve < ZERO or disc < ZERO:
        raise ValueError("Prices, costs, expenses, and discounts cannot be negative.")
    if disc > sp:
        raise ValueError("Discount cannot exceed selling price.")

    revenue = D(sp - disc)
    gross_profit = D(revenue - cp - ve)
    gross_margin = D((gross_profit / revenue) * HUNDRED) if revenue > ZERO else ZERO
    is_loss = gross_profit < ZERO
    reason = None
    if is_loss:
        if disc > ZERO and (sp - cp - ve) >= ZERO:
            reason = "loss_reason_excessive_discount"
        elif revenue < cp:
            reason = "loss_reason_sold_below_cost"
        else:
            reason = "loss_reason_high_variable_cost"

    return ProfitBreakdown(
        revenue=revenue,
        cost_of_goods=cp,
        variable_expenses=ve,
        gross_profit=gross_profit,
        gross_margin_pct=gross_margin,
        fixed_expenses=ZERO,
        tax_amount=ZERO,
        net_profit=gross_profit,
        net_margin_pct=gross_margin,
        is_loss=is_loss,
        loss_reason_key=reason,
    )


def calculate_period_pnl(
    revenue: Decimal | int | float | str,
    cost_of_goods: Decimal | int | float | str,
    variable_expenses: Decimal | int | float | str = 0,
    fixed_expenses: Decimal | int | float | str = 0,
    tax_rate_pct: Decimal | int | float | str = 5,
) -> ProfitBreakdown:
    """Calculate period Profit & Loss (P&L) with educational tax simulation.

    Tax applies only to positive operating profit.
    """
    rev = D(revenue)
    cogs = D(cost_of_goods)
    ve = D(variable_expenses)
    fe = D(fixed_expenses)
    tax_rate = D(tax_rate_pct)
    if tax_rate < ZERO or tax_rate > Decimal("60.00"):
        raise ValueError("Tax rate must be between 0% and 60%.")

    gross_profit = D(rev - cogs - ve)
    gross_margin = D((gross_profit / rev) * HUNDRED) if rev > ZERO else ZERO
    operating_profit = D(gross_profit - fe)
    tax_amount = D(operating_profit * tax_rate / HUNDRED) if operating_profit > ZERO else ZERO
    net_profit = D(operating_profit - tax_amount)
    net_margin = D((net_profit / rev) * HUNDRED) if rev > ZERO else ZERO
    is_loss = net_profit < ZERO

    reason = None
    if is_loss:
        if rev == ZERO and fe > ZERO:
            reason = "loss_reason_no_sales_fixed_costs"
        elif gross_profit < ZERO:
            reason = "loss_reason_sold_below_cost"
        else:
            reason = "loss_reason_high_fixed_expenses"

    return ProfitBreakdown(
        revenue=rev,
        cost_of_goods=cogs,
        variable_expenses=ve,
        gross_profit=gross_profit,
        gross_margin_pct=gross_margin,
        fixed_expenses=fe,
        tax_amount=tax_amount,
        net_profit=net_profit,
        net_margin_pct=net_margin,
        is_loss=is_loss,
        loss_reason_key=reason,
    )


def calculate_break_even_units(
    fixed_costs: Decimal | int | float | str,
    selling_price_per_unit: Decimal | int | float | str,
    variable_cost_per_unit: Decimal | int | float | str,
) -> int | None:
    """Return ceiling integer units needed to break even, or None if contribution <= 0."""
    fc = D(fixed_costs)
    sp = D(selling_price_per_unit)
    vc = D(variable_cost_per_unit)
    contribution = D(sp - vc)
    if fc <= ZERO:
        return 0
    if contribution <= ZERO:
        return None
    units = fc / contribution
    rounded = int(units)
    return rounded if units == rounded else rounded + 1


def calculate_roi_pct(
    gain_from_investment: Decimal | int | float | str,
    cost_of_investment: Decimal | int | float | str,
) -> Decimal:
    """Calculate Return on Investment percentage: (Gain - Cost) / Cost * 100."""
    gain = D(gain_from_investment)
    cost = D(cost_of_investment)
    if cost <= ZERO:
        raise ValueError("Investment cost must be positive.")
    return D(((gain - cost) / cost) * HUNDRED)


def calculate_compound_interest(
    principal: Decimal | int | float | str,
    annual_rate_pct: Decimal | int | float | str,
    years: int,
    compounds_per_year: int = 1,
) -> Decimal:
    """Return final maturity amount under compound interest."""
    if years < 0 or compounds_per_year <= 0:
        raise ValueError("Years must be >= 0 and compounds_per_year must be > 0.")
    p = Decimal(str(principal))
    r = Decimal(str(annual_rate_pct)) / HUNDRED
    n = Decimal(str(compounds_per_year))
    factor = (Decimal("1") + r / n) ** (n * years)
    return (p * factor).quantize(TWO_DP, rounding=ROUND_HALF_UP)


def calculate_loan_emi(
    principal: Decimal | int | float | str,
    annual_rate_pct: Decimal | int | float | str,
    months: int,
) -> Decimal:
    """Calculate monthly Equated Monthly Installment (EMI)."""
    if months <= 0:
        raise ValueError("Loan term in months must be positive.")
    p = Decimal(str(principal))
    if p <= ZERO:
        return ZERO
    annual_r = Decimal(str(annual_rate_pct)) / HUNDRED
    if annual_r == ZERO:
        return (p / Decimal(str(months))).quantize(TWO_DP, rounding=ROUND_HALF_UP)
    monthly_r = annual_r / Decimal("12")
    one_plus_r_n = (Decimal("1") + monthly_r) ** months
    emi = p * monthly_r * one_plus_r_n / (one_plus_r_n - Decimal("1"))
    return emi.quantize(TWO_DP, rounding=ROUND_HALF_UP)


def calculate_depreciation_value(
    purchase_value: Decimal | int | float | str,
    salvage_value: Decimal | int | float | str,
    useful_life_years: int,
    elapsed_years: int,
) -> Decimal:
    """Straight-line asset depreciation value clamped at salvage value."""
    if useful_life_years <= 0 or elapsed_years < 0:
        raise ValueError("Invalid useful life or elapsed years.")
    pv = D(purchase_value)
    sv = D(salvage_value)
    if sv > pv:
        raise ValueError("Salvage value cannot exceed purchase value.")
    annual_dep = (pv - sv) / Decimal(str(useful_life_years))
    remaining = pv - annual_dep * Decimal(str(elapsed_years))
    return max(sv, remaining).quantize(TWO_DP, rounding=ROUND_HALF_UP)


def calculate_opportunity_cost(
    chosen_return: Decimal | int | float | str,
    best_alternative_return: Decimal | int | float | str,
) -> Decimal:
    """Return value foregone by not choosing the best alternative."""
    return D(D(best_alternative_return) - D(chosen_return))


def calculate_net_worth(
    cash: Decimal | int | float | str,
    inventory_value: Decimal | int | float | str,
    property_value: Decimal | int | float | str,
    investments_value: Decimal | int | float | str,
    other_assets_value: Decimal | int | float | str,
    liabilities: Decimal | int | float | str,
) -> dict[str, Decimal]:
    """Return itemized assets, liabilities, and net worth."""
    total_assets = D(
        D(cash)
        + D(inventory_value)
        + D(property_value)
        + D(investments_value)
        + D(other_assets_value)
    )
    total_liabilities = D(liabilities)
    net_worth = D(total_assets - total_liabilities)
    return {
        "cash": D(cash),
        "inventory_value": D(inventory_value),
        "property_value": D(property_value),
        "investments_value": D(investments_value),
        "other_assets_value": D(other_assets_value),
        "total_assets": total_assets,
        "total_liabilities": total_liabilities,
        "net_worth": net_worth,
    }


def calculate_weighted_avg_cost(
    existing_qty: int,
    existing_unit_cost: Decimal | int | float | str,
    added_qty: int,
    added_unit_cost: Decimal | int | float | str,
) -> Decimal:
    """Calculate weighted average inventory unit cost after restocking."""
    total_qty = existing_qty + added_qty
    if total_qty <= 0:
        return ZERO
    total_value = D(existing_unit_cost) * existing_qty + D(added_unit_cost) * added_qty
    return (total_value / Decimal(str(total_qty))).quantize(TWO_DP, rounding=ROUND_HALF_UP)


def validate_discount(
    selling_price: Decimal | int | float | str,
    discount_amount: Decimal | int | float | str,
    max_discount_pct: Decimal | int | float | str = Decimal("50"),
) -> tuple[bool, str | None, Decimal]:
    """Validate discount bounds. Returns (is_valid, error_code, final_price)."""
    sp = D(selling_price)
    disc = D(discount_amount)
    max_pct = D(max_discount_pct)
    if disc < ZERO:
        return False, "discount_negative", sp
    if disc > sp:
        return False, "discount_exceeds_price", ZERO
    if sp > ZERO and (disc / sp) * HUNDRED > max_pct:
        return False, "discount_exceeds_policy_limit", D(sp - disc)
    return True, None, D(sp - disc)
