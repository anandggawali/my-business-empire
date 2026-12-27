"""Deterministic economy service that validates and records all transactions.

Enforces invariants:
- No negative inventory
- No duplicate payments (idempotency_key)
- No invalid discounts
- No money creation without an authorized game rule/reward
- Exact Decimal arithmetic everywhere
"""

from __future__ import annotations

import uuid
from decimal import Decimal

from sqlalchemy.orm import Session

from app.db.models import (
    Asset,
    Business,
    BusinessReputation,
    Customer,
    InventoryItem,
    PlayerMission,
    PlayerProfile,
    PlayerProgress,
    PlayerReward,
    Product,
    Reward,
    Supplier,
    Transaction,
)
from app.engine.analytics import record_skill_event
from app.engine.finance import (
    D,
    ZERO,
    calculate_net_worth,
    calculate_period_pnl,
    calculate_unit_profit,
    calculate_weighted_avg_cost,
    validate_discount,
)


class EconomyError(ValueError):
    """Domain error raised when a business rule blocks a transaction."""

    def __init__(self, code: str, message: str):
        super().__init__(message)
        self.code = code
        self.message = message


def _check_idempotency(db: Session, key: str) -> Transaction | None:
    return db.query(Transaction).filter(Transaction.idempotency_key == key).first()


def _advance_mission(
    db: Session,
    player_id: str,
    mission_types: set[str],
    delta: Decimal,
    absolute: bool = False,
) -> None:
    rows = (
        db.query(PlayerMission)
        .filter(PlayerMission.player_id == player_id, PlayerMission.completed.is_(False))
        .all()
    )
    for pm in rows:
        if pm.mission.mission_type in mission_types:
            pm.progress = D(delta) if absolute else D(pm.progress + delta)
            if pm.progress >= D(pm.mission.target_value):
                pm.progress = D(pm.mission.target_value)
                pm.completed = True
                pm.feedback_json = {
                    "skill": pm.mission.skill_tag,
                    "summary_en": f"Great job completing '{pm.mission.title_en}'! Claim your reward in the Mission Centre.",
                    "summary_hi": f"शाबाश! आपने '{pm.mission.title_hi}' पूरा किया। इनाम लेने के लिए मिशन सेंटर खोलें।",
                    "summary_mr": f"शाब्बास! तुम्ही '{pm.mission.title_mr}' पूर्ण केले. बक्षीस घेण्यासाठी मिशन सेंटर उघडा.",
                }


def execute_supplier_purchase(
    db: Session,
    player: PlayerProfile,
    business: Business,
    supplier: Supplier,
    product: Product,
    quantity: int,
    agreed_unit_price: Decimal | int | float | str,
    idempotency_key: str,
    delivery_charge: Decimal | int | float | str | None = None,
) -> dict:
    """Validate and execute a wholesale purchase from a supplier."""
    existing = _check_idempotency(db, idempotency_key)
    if existing:
        return {"duplicate": True, "transaction_id": existing.id, "amount": str(existing.amount)}

    if quantity <= 0:
        raise EconomyError("invalid_quantity", "Order quantity must be greater than zero.")
    if quantity < supplier.min_order_qty:
        raise EconomyError(
            "below_moq",
            f"Minimum order quantity for {supplier.name} is {supplier.min_order_qty}.",
        )

    unit_price = D(agreed_unit_price)
    if unit_price <= ZERO:
        raise EconomyError("invalid_price", "Unit purchase price must be positive.")

    # Enforce supplier floor to prevent AI or tampered client prices
    base_supplier_price = D(product.base_cost * supplier.price_multiplier)
    floor_price = D(base_supplier_price * supplier.min_acceptable_pct)
    if unit_price < floor_price:
        raise EconomyError(
            "below_supplier_floor",
            f"Supplier minimum price is ₹{floor_price}. Negotiate fairly!",
        )

    deliv = D(supplier.delivery_charge if delivery_charge is None else delivery_charge)
    if deliv < ZERO:
        raise EconomyError("invalid_delivery_charge", "Delivery charge cannot be negative.")

    total_cost = D(unit_price * quantity + deliv)
    if D(player.cash_balance) < total_cost:
        raise EconomyError(
            "insufficient_funds",
            f"Need ₹{total_cost}, but cash balance is ₹{D(player.cash_balance)}.",
        )

    # Update cash & inventory weighted-average cost
    player.cash_balance = D(D(player.cash_balance) - total_cost)
    inv = (
        db.query(InventoryItem)
        .filter(
            InventoryItem.business_id == business.id,
            InventoryItem.product_id == product.id,
        )
        .first()
    )
    effective_unit_cost = D(total_cost / Decimal(str(quantity)))
    if inv is None:
        inv = InventoryItem(
            business_id=business.id,
            product_id=product.id,
            quantity=quantity,
            avg_unit_cost=effective_unit_cost,
            selling_price=D(product.suggested_price),
        )
        db.add(inv)
    else:
        inv.avg_unit_cost = calculate_weighted_avg_cost(
            inv.quantity, inv.avg_unit_cost, quantity, effective_unit_cost
        )
        inv.quantity += quantity

    business.total_expenses = D(D(business.total_expenses) + deliv)

    tx = Transaction(
        id=str(uuid.uuid4()),
        idempotency_key=idempotency_key,
        player_id=player.id,
        business_id=business.id,
        tx_type="purchase",
        amount=-total_cost,
        cogs_amount=ZERO,
        variable_expense=deliv,
        discount_amount=ZERO,
        profit_delta=-deliv,
        quantity=quantity,
        product_id=product.id,
        related_entity_id=supplier.id,
        description=f"Bought {quantity}x {product.name_en} from {supplier.name} (incl. delivery ₹{deliv})",
        day_number=player.day_number,
    )
    db.add(tx)

    record_skill_event(db, player.id, "planning", 3)
    record_skill_event(db, player.id, "negotiation", 2 if unit_price < base_supplier_price else 1)
    _advance_mission(db, player.id, {"buy_stock"}, Decimal(quantity))
    db.commit()

    return {
        "duplicate": False,
        "transaction_id": tx.id,
        "product_id": product.id,
        "quantity_added": quantity,
        "new_quantity": inv.quantity,
        "avg_unit_cost": str(inv.avg_unit_cost),
        "delivery_charge": str(deliv),
        "total_paid": str(total_cost),
        "cash_balance": str(player.cash_balance),
    }


def execute_customer_sale(
    db: Session,
    player: PlayerProfile,
    business: Business,
    product: Product,
    quantity: int,
    agreed_unit_price: Decimal | int | float | str,
    discount_total: Decimal | int | float | str = 0,
    customer: Customer | None = None,
    idempotency_key: str = "",
    satisfaction_delta: int = 5,
    review_text: str | None = None,
    language_code: str = "en",
) -> dict:
    """Validate and execute a customer sale with exact COGS/tax/profit math."""
    if not idempotency_key:
        idempotency_key = f"sale-{uuid.uuid4()}"
    existing = _check_idempotency(db, idempotency_key)
    if existing:
        return {"duplicate": True, "transaction_id": existing.id, "amount": str(existing.amount)}

    if quantity <= 0:
        raise EconomyError("invalid_quantity", "Sale quantity must be greater than zero.")

    inv = (
        db.query(InventoryItem)
        .filter(
            InventoryItem.business_id == business.id,
            InventoryItem.product_id == product.id,
        )
        .first()
    )
    if inv is None or inv.quantity < quantity:
        avail = inv.quantity if inv else 0
        raise EconomyError(
            "insufficient_inventory",
            f"Not enough stock of {product.name_en}. Available: {avail}, Requested: {quantity}.",
        )

    unit_sp = D(agreed_unit_price)
    if unit_sp <= ZERO:
        raise EconomyError("invalid_price", "Selling price must be positive.")

    total_before_discount = D(unit_sp * quantity)
    disc_ok, disc_err, final_revenue = validate_discount(
        total_before_discount, discount_total, max_discount_pct=Decimal("60")
    )
    if not disc_ok:
        raise EconomyError(disc_err or "invalid_discount", "Invalid discount amount.")

    unit_disc = D(D(discount_total) / Decimal(str(quantity)))
    breakdown = calculate_unit_profit(
        selling_price=unit_sp,
        cost_price=inv.avg_unit_cost,
        variable_expense=product.variable_expense,
        discount=unit_disc,
    )
    total_cogs = D(inv.avg_unit_cost * quantity)
    total_var_exp = D(product.variable_expense * quantity)
    total_profit = D(breakdown.gross_profit * quantity)
    tax_amount = D(total_profit * Decimal("0.05")) if total_profit > ZERO else ZERO
    net_profit = D(total_profit - tax_amount)

    # Mutate deterministically
    inv.quantity -= quantity
    player.cash_balance = D(D(player.cash_balance) + final_revenue - tax_amount)
    business.total_revenue = D(D(business.total_revenue) + final_revenue)
    business.total_cogs = D(D(business.total_cogs) + total_cogs)
    business.total_expenses = D(D(business.total_expenses) + total_var_exp)
    business.total_tax = D(D(business.total_tax) + tax_amount)
    business.reputation_score = max(0, min(100, business.reputation_score + (2 if satisfaction_delta >= 5 else -1)))

    # Update customer memory
    if customer is not None:
        customer.visits_count += 1
        customer.total_spent = D(D(customer.total_spent) + final_revenue)
        customer.satisfaction_avg = max(
            0, min(100, int((customer.satisfaction_avg + max(0, min(100, 70 + satisfaction_delta))) / 2))
        )
        mem = list(customer.memory_json or [])
        mem.append(
            {
                "day": player.day_number,
                "product_id": product.id,
                "qty": quantity,
                "paid": str(final_revenue),
                "discount": str(D(discount_total)),
                "happy": satisfaction_delta >= 0,
            }
        )
        customer.memory_json = mem[-8:]

        rating = 5 if satisfaction_delta >= 8 else (4 if satisfaction_delta >= 2 else (3 if satisfaction_delta >= -2 else 2))
        db.add(
            BusinessReputation(
                business_id=business.id,
                customer_id=customer.id,
                rating=rating,
                review_text=review_text
                or (
                    "Friendly service and fair price!"
                    if rating >= 4
                    else "Hope to see better deals next time."
                ),
                language_code=language_code,
            )
        )

    prog = db.query(PlayerProgress).filter(PlayerProgress.player_id == player.id).first()
    if prog:
        prog.total_sales_count += 1
        if net_profit >= ZERO:
            prog.total_negotiations_won += 1
        else:
            prog.loss_sales_count += 1

    tx = Transaction(
        id=str(uuid.uuid4()),
        idempotency_key=idempotency_key,
        player_id=player.id,
        business_id=business.id,
        tx_type="sale",
        amount=final_revenue,
        cogs_amount=total_cogs,
        variable_expense=total_var_exp,
        discount_amount=D(discount_total),
        profit_delta=net_profit,
        quantity=quantity,
        product_id=product.id,
        related_entity_id=customer.id if customer else None,
        description=f"Sold {quantity}x {product.name_en} for ₹{final_revenue} (Net profit ₹{net_profit})",
        day_number=player.day_number,
    )
    db.add(tx)
    if tax_amount > ZERO:
        db.add(
            Transaction(
                id=str(uuid.uuid4()),
                idempotency_key=f"{idempotency_key}-tax",
                player_id=player.id,
                business_id=business.id,
                tx_type="tax",
                amount=-tax_amount,
                profit_delta=ZERO,
                description=f"Educational GST/Tax (5%) on profit from {product.name_en}",
                day_number=player.day_number,
            )
        )

    # Learning analytics
    record_skill_event(db, player.id, "mathematics", 3)
    record_skill_event(db, player.id, "communication", 2)
    record_skill_event(db, player.id, "financial_awareness", 4 if net_profit > ZERO else -2)
    record_skill_event(db, player.id, "negotiation", 3 if not breakdown.is_loss else -1)

    _advance_mission(db, player.id, {"sell_units"}, Decimal(quantity))
    if net_profit > ZERO:
        _advance_mission(db, player.id, {"earn_profit"}, net_profit)
    _advance_mission(db, player.id, {"reputation_target"}, Decimal(business.reputation_score), absolute=True)
    if customer is not None:
        _advance_mission(db, player.id, {"serve_customers"}, Decimal("1"))

    db.commit()

    return {
        "duplicate": False,
        "transaction_id": tx.id,
        "product_id": product.id,
        "quantity_sold": quantity,
        "remaining_stock": inv.quantity,
        "revenue": str(final_revenue),
        "cogs": str(total_cogs),
        "variable_expense": str(total_var_exp),
        "tax": str(tax_amount),
        "gross_profit": str(total_profit),
        "net_profit": str(net_profit),
        "is_loss": breakdown.is_loss,
        "loss_reason_key": breakdown.loss_reason_key,
        "cash_balance": str(player.cash_balance),
        "reputation_score": business.reputation_score,
    }


def claim_mission_reward(db: Session, player: PlayerProfile, business: Business, mission_id: str) -> dict:
    """Claim reward once for a completed mission."""
    pm = (
        db.query(PlayerMission)
        .filter(PlayerMission.player_id == player.id, PlayerMission.mission_id == mission_id)
        .first()
    )
    if pm is None:
        raise EconomyError("mission_not_found", "Mission not found.")
    if not pm.completed:
        raise EconomyError("mission_incomplete", "Complete the mission before claiming its reward.")
    if pm.claimed:
        raise EconomyError("already_claimed", "Mission reward already claimed.")

    reward_cash = D(pm.mission.reward_cash)
    pm.claimed = True
    player.cash_balance = D(D(player.cash_balance) + reward_cash)
    business.reputation_score = min(100, business.reputation_score + pm.mission.reward_reputation)

    tx = Transaction(
        id=str(uuid.uuid4()),
        idempotency_key=f"mission-{player.id}-{mission_id}",
        player_id=player.id,
        business_id=business.id,
        tx_type="reward",
        amount=reward_cash,
        profit_delta=reward_cash,
        description=f"Mission reward: {pm.mission.title_en}",
        day_number=player.day_number,
    )
    db.add(tx)
    record_skill_event(db, player.id, pm.mission.skill_tag if pm.mission.skill_tag in {
        "mathematics", "financial_awareness", "logical_reasoning", "decision_making",
        "negotiation", "communication", "planning", "problem_solving", "creativity",
        "leadership", "risk_awareness",
    } else "decision_making", 5)
    db.commit()

    return {
        "mission_id": mission_id,
        "reward_cash": str(reward_cash),
        "reputation_bonus": pm.mission.reward_reputation,
        "cash_balance": str(player.cash_balance),
        "reputation_score": business.reputation_score,
    }


def purchase_reward_item(db: Session, player: PlayerProfile, business: Business, reward_id: str) -> dict:
    """Purchase a productive business upgrade or luxury reward."""
    reward = db.query(Reward).filter(Reward.id == reward_id).first()
    if reward is None:
        raise EconomyError("reward_not_found", "Reward item not found.")
    existing = (
        db.query(PlayerReward)
        .filter(PlayerReward.player_id == player.id, PlayerReward.reward_id == reward_id)
        .first()
    )
    if existing:
        raise EconomyError("already_owned", "You already own this item!")
    if player.current_level < reward.level_required:
        raise EconomyError("level_locked", f"Unlocks at Level {reward.level_required}.")
    cost = D(reward.cost)
    if D(player.cash_balance) < cost:
        raise EconomyError("insufficient_funds", f"Need ₹{cost}, have ₹{D(player.cash_balance)}.")

    player.cash_balance = D(D(player.cash_balance) - cost)
    business.reputation_score = min(100, business.reputation_score + reward.reputation_bonus)
    if reward.reward_type == "productive":
        business.level_upgrade += 1

    db.add(PlayerReward(player_id=player.id, reward_id=reward_id))
    db.add(
        Asset(
            id=str(uuid.uuid4()),
            player_id=player.id,
            reward_id=reward_id,
            name=reward.name_en,
            asset_type=reward.reward_type,
            purchase_cost=cost,
            current_value=cost if reward.reward_type == "productive" else D(cost * Decimal("0.80")),
        )
    )
    db.add(
        Transaction(
            id=str(uuid.uuid4()),
            idempotency_key=f"reward-{player.id}-{reward_id}",
            player_id=player.id,
            business_id=business.id,
            tx_type="luxury" if reward.reward_type == "luxury" else "purchase",
            amount=-cost,
            profit_delta=ZERO,
            description=f"Acquired {reward.reward_type} item: {reward.name_en}",
            day_number=player.day_number,
        )
    )
    record_skill_event(
        db,
        player.id,
        "financial_awareness",
        4 if reward.reward_type == "productive" else -1,
    )
    db.commit()

    return {
        "reward_id": reward_id,
        "reward_type": reward.reward_type,
        "cost": str(cost),
        "cash_balance": str(player.cash_balance),
        "reputation_score": business.reputation_score,
    }


def compute_business_snapshot(db: Session, player: PlayerProfile, business: Business) -> dict:
    """Compute authoritative financial snapshot for a player and business."""
    inv_items = (
        db.query(InventoryItem).filter(InventoryItem.business_id == business.id).all()
    )
    inventory_value = sum((D(i.avg_unit_cost) * i.quantity for i in inv_items), ZERO)
    assets = db.query(Asset).filter(Asset.player_id == player.id).all()
    other_assets_value = sum((D(a.current_value) for a in assets), ZERO)

    nw = calculate_net_worth(
        cash=player.cash_balance,
        inventory_value=inventory_value,
        property_value=ZERO,
        investments_value=ZERO,
        other_assets_value=other_assets_value,
        liabilities=ZERO,
    )
    pnl = calculate_period_pnl(
        revenue=business.total_revenue,
        cost_of_goods=business.total_cogs,
        variable_expenses=D(business.total_expenses),
        fixed_expenses=D(business.daily_rent * (player.day_number - 1)),
        tax_rate_pct=Decimal("5.00"),
    )

    txs = (
        db.query(Transaction)
        .filter(Transaction.player_id == player.id)
        .order_by(Transaction.created_at.desc())
        .limit(40)
        .all()
    )
    inflows = sum((D(t.amount) for t in txs if D(t.amount) > ZERO), ZERO)
    outflows = sum((abs(D(t.amount)) for t in txs if D(t.amount) < ZERO), ZERO)

    return {
        "cash": str(nw["cash"]),
        "inventory_value": str(nw["inventory_value"]),
        "other_assets_value": str(nw["other_assets_value"]),
        "total_assets": str(nw["total_assets"]),
        "total_liabilities": str(nw["total_liabilities"]),
        "net_worth": str(nw["net_worth"]),
        "total_revenue": str(pnl.revenue),
        "total_cogs": str(pnl.cost_of_goods),
        "total_expenses": str(D(pnl.variable_expenses + pnl.fixed_expenses)),
        "gross_profit": str(pnl.gross_profit),
        "gross_margin_pct": str(pnl.gross_margin_pct),
        "tax_paid": str(D(business.total_tax)),
        "net_profit": str(pnl.net_profit),
        "net_margin_pct": str(pnl.net_margin_pct),
        "is_loss": pnl.is_loss,
        "loss_reason_key": pnl.loss_reason_key,
        "cash_flow_in": str(inflows),
        "cash_flow_out": str(outflows),
        "net_cash_flow": str(D(inflows - outflows)),
        "reputation_score": business.reputation_score,
        "day_number": player.day_number,
        "transactions": [
            {
                "id": t.id,
                "tx_type": t.tx_type,
                "amount": str(D(t.amount)),
                "profit_delta": str(D(t.profit_delta)),
                "description": t.description,
                "day_number": t.day_number,
                "created_at": t.created_at.isoformat(),
            }
            for t in txs
        ],
    }
