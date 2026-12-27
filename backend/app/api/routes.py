"""REST API routes for MY BUSINESS EMPIRE."""

from __future__ import annotations

import hashlib
import random
import uuid
from datetime import datetime, timezone
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.ai.dialogue import handle_customer_turn, handle_supplier_turn
from app.ai.tools import AI_TOOL_SCHEMAS
from app.api.schemas import (
    BuyRewardRequest,
    ClaimMissionRequest,
    CompleteLessonRequest,
    CreatePlayerRequest,
    CustomerChatRequest,
    CustomerSellRequest,
    ParentControlsRequest,
    ResolveEventRequest,
    SupplierBuyRequest,
    SupplierNegotiateRequest,
    UpdatePriceRequest,
    UpdateSettingsRequest,
)
from app.config import settings
from app.db.database import get_db
from app.db.models import (
    Achievement,
    Business,
    BusinessCategory,
    BusinessReputation,
    Conversation,
    Customer,
    GameLevel,
    InventoryItem,
    LearningAssessment,
    Mission,
    ParentAccount,
    PlayerMission,
    PlayerProfile,
    PlayerProgress,
    PlayerReward,
    PlayerSettings,
    Product,
    Property,
    Reward,
    Supplier,
    Transaction,
    User,
)
from app.engine.analytics import ensure_player_skills, record_skill_event
from app.engine.economy import (
    EconomyError,
    claim_mission_reward,
    compute_business_snapshot,
    execute_customer_sale,
    execute_supplier_purchase,
    purchase_reward_item,
)
from app.engine.events import BUSINESS_EVENTS, pick_random_event
from app.engine.finance import D, ZERO, calculate_unit_profit, format_inr
from app.engine.negotiation import (
    CustomerNegotiationState,
    SupplierQuote,
    compute_customer_budget,
)
from app.engine.progression import LevelRequirement, evaluate_progression
from app.i18n.manager import load_bundle, localized_field, t

router = APIRouter(prefix="/api/v1")


def _hash_pin(pin: str) -> str:
    return hashlib.sha256(f"mbe-salt-{pin}".encode("utf-8")).hexdigest()


def _get_player_and_business(db: Session, player_id: str, business_id: str | None = None):
    player = db.get(PlayerProfile, player_id)
    if not player:
        raise HTTPException(status_code=404, detail="Player not found.")
    if business_id:
        biz = db.get(Business, business_id)
        if not biz or biz.owner_id != player.id:
            raise HTTPException(status_code=404, detail="Business not found.")
    else:
        biz = db.query(Business).filter(Business.owner_id == player.id).first()
    return player, biz


@router.get("/health")
def health():
    return {
        "status": "ok",
        "app": settings.app_name,
        "version": settings.app_version,
        "ai_mode": settings.ai_mode_label,
        "ai_provider": settings.llm_provider,
        "retain_voice_recordings": settings.retain_voice_recordings,
        "languages": ["en", "hi", "mr"],
    }


@router.get("/i18n/{lang_code}")
def get_i18n(lang_code: str):
    if lang_code not in {"en", "hi", "mr"}:
        lang_code = "en"
    return {"language": lang_code, "strings": load_bundle(lang_code)}


@router.get("/ai/tools")
def get_ai_tools():
    return {"ai_mode": settings.ai_mode_label, "tools": AI_TOOL_SCHEMAS}


@router.get("/catalog")
def get_catalog(lang: str = Query(default="en"), db: Session = Depends(get_db)):
    levels = db.query(GameLevel).order_by(GameLevel.level).all()
    categories = db.query(BusinessCategory).order_by(BusinessCategory.unlock_level).all()
    products = db.query(Product).all()
    suppliers = db.query(Supplier).all()
    rewards = db.query(Reward).order_by(Reward.level_required, Reward.cost).all()
    achievements = db.query(Achievement).all()
    properties = db.query(Property).all()

    return {
        "ai_mode": settings.ai_mode_label,
        "levels": [
            {
                "level": l.level,
                "slug": l.slug,
                "title": t(l.title_key, lang),
                "required_net_worth": str(D(l.required_net_worth)),
                "required_reputation": l.required_reputation,
                "required_missions": l.required_missions,
                "max_debt_ratio": str(D(l.max_debt_ratio)),
                "unlock_summary": l.unlock_summary,
            }
            for l in levels
        ],
        "categories": [
            {
                "id": c.id,
                "name": t(c.name_key, lang),
                "unlock_level": c.unlock_level,
                "startup_cost": str(D(c.startup_cost)),
                "daily_rent": str(D(c.daily_rent)),
                "tax_rate_pct": str(D(c.tax_rate_pct)),
                "mechanics": c.mechanics_json,
                "is_mvp_playable": c.is_mvp_playable,
            }
            for c in categories
        ],
        "products": [
            {
                "id": p.id,
                "category_id": p.category_id,
                "name": localized_field(p, "name", lang),
                "name_en": p.name_en,
                "name_hi": p.name_hi,
                "name_mr": p.name_mr,
                "icon": p.icon_emoji,
                "color": p.color_hex,
                "base_cost": str(D(p.base_cost)),
                "suggested_price": str(D(p.suggested_price)),
                "variable_expense": str(D(p.variable_expense)),
                "quality_rating": p.quality_rating,
                "description": localized_field(p, "description", lang),
            }
            for p in products
        ],
        "suppliers": [
            {
                "id": s.id,
                "name": s.name,
                "supplier_type": s.supplier_type,
                "quality_rating": s.quality_rating,
                "min_order_qty": s.min_order_qty,
                "bulk_discount_qty": s.bulk_discount_qty,
                "bulk_discount_pct": str(D(s.bulk_discount_pct)),
                "delivery_charge": str(D(s.delivery_charge)),
                "delivery_days": s.delivery_days,
                "price_multiplier": str(s.price_multiplier),
                "greeting": localized_field(s, "greeting", lang),
            }
            for s in suppliers
        ],
        "rewards": [
            {
                "id": r.id,
                "name": localized_field(r, "name", lang),
                "icon": r.icon_emoji,
                "reward_type": r.reward_type,
                "cost": str(D(r.cost)),
                "level_required": r.level_required,
                "reputation_bonus": r.reputation_bonus,
            }
            for r in rewards
        ],
        "achievements": [
            {
                "id": a.id,
                "emoji": a.badge_emoji,
                "title": localized_field(a, "title", lang),
                "description": localized_field(a, "desc", lang),
            }
            for a in achievements
        ],
        "properties": [
            {
                "id": pr.id,
                "name": pr.name,
                "property_type": pr.property_type,
                "purchase_price": str(D(pr.purchase_price)),
                "current_value": str(D(pr.current_value)),
                "monthly_rent_income": str(D(pr.monthly_rent_income)),
                "maintenance_cost": str(D(pr.maintenance_cost)),
                "location_score": pr.location_score,
            }
            for pr in properties
        ],
    }


@router.post("/players")
def create_player(req: CreatePlayerRequest, db: Session = Depends(get_db)):
    if not req.parent_consent:
        raise HTTPException(
            status_code=400,
            detail="Parental/guardian consent is required for child accounts.",
        )

    player_id = str(uuid.uuid4())
    user_id = str(uuid.uuid4())
    parent_id = str(uuid.uuid4())
    business_id = str(uuid.uuid4())

    db.add(User(id=user_id, username=f"{req.display_name.lower().replace(' ', '_')}_{user_id[:6]}"))
    db.add(
        ParentAccount(
            id=parent_id,
            guardian_name=req.guardian_name,
            pin_hash=_hash_pin(req.parent_pin),
            consent_given=True,
            consent_timestamp=datetime.now(timezone.utc),
            voice_allowed=True,
            max_daily_minutes=settings.max_daily_play_minutes,
        )
    )
    db.flush()

    player = PlayerProfile(
        id=player_id,
        user_id=user_id,
        parent_id=parent_id,
        display_name=req.display_name,
        age_band=req.age_band,
        language_code=req.language_code,
        avatar_config=req.avatar_config or {"shirt": "#ff6b35", "skin": "#f1c27d", "hair": "#2d1b0e", "accessory": "cap"},
        tutorial_skipped=req.tutorial_skipped,
        cash_balance=Decimal("5000.00"),
        current_level=1,
        day_number=1,
    )
    db.add(player)
    db.flush()

    db.add(PlayerSettings(player_id=player_id, language_code=req.language_code))
    db.add(PlayerProgress(player_id=player_id))

    biz = Business(
        id=business_id,
        owner_id=player_id,
        category_id="toy_shop",
        name=req.shop_name,
        tagline="Smart Fun, Fair Prices!",
        brand_color="#ff6b35",
        reputation_score=65,
        daily_rent=Decimal("50.00"),
    )
    db.add(biz)
    db.flush()

    # Starter inventory: 2 units of 3 popular toys so the child can sell immediately or restock first
    starter_stock = [("teddy_bear", 2), ("puzzle_board", 2), ("color_pencils", 3)]
    for prod_id, qty in starter_stock:
        prod = db.get(Product, prod_id)
        if prod:
            db.add(
                InventoryItem(
                    business_id=business_id,
                    product_id=prod.id,
                    quantity=qty,
                    avg_unit_cost=D(prod.base_cost),
                    selling_price=D(prod.suggested_price),
                )
            )

    # Assign starter missions
    for mission in db.query(Mission).filter(Mission.level_required <= 1).all():
        db.add(PlayerMission(player_id=player_id, mission_id=mission.id))

    # Record opening capital transaction
    db.add(
        Transaction(
            id=str(uuid.uuid4()),
            idempotency_key=f"opening-{player_id}",
            player_id=player_id,
            business_id=business_id,
            tx_type="reward",
            amount=Decimal("5000.00"),
            profit_delta=ZERO,
            description="Starting virtual capital (Level 1: Young Entrepreneur)",
            day_number=1,
        )
    )
    ensure_player_skills(db, player_id)
    db.commit()

    return get_player_state(player_id, db)


@router.get("/players/{player_id}/state")
def get_player_state(player_id: str, db: Session = Depends(get_db)):
    player, biz = _get_player_and_business(db, player_id)
    if biz is None:
        raise HTTPException(status_code=404, detail="No business found for player.")
    lang = player.language_code
    p_settings = db.get(PlayerSettings, player.id)
    parent = db.get(ParentAccount, player.parent_id) if player.parent_id else None
    prog = db.get(PlayerProgress, player.id)

    inv_rows = (
        db.query(InventoryItem).filter(InventoryItem.business_id == biz.id).all()
    )
    inv_map = {r.product_id: r for r in inv_rows}
    all_products = db.query(Product).filter(Product.category_id == "toy_shop").all()
    inventory_list = []
    for p in all_products:
        item = inv_map.get(p.id)
        qty = item.quantity if item else 0
        avg_cost = D(item.avg_unit_cost) if item else D(p.base_cost)
        sp = D(item.selling_price) if item else D(p.suggested_price)
        unit_pb = calculate_unit_profit(sp, avg_cost, p.variable_expense)
        inventory_list.append(
            {
                "product_id": p.id,
                "name": localized_field(p, "name", lang),
                "icon": p.icon_emoji,
                "color": p.color_hex,
                "description": localized_field(p, "description", lang),
                "quality_rating": p.quality_rating,
                "quantity": qty,
                "avg_unit_cost": str(avg_cost),
                "selling_price": str(sp),
                "suggested_price": str(D(p.suggested_price)),
                "variable_expense": str(D(p.variable_expense)),
                "unit_profit": str(unit_pb.gross_profit),
                "unit_margin_pct": str(unit_pb.gross_margin_pct),
            }
        )

    snapshot = compute_business_snapshot(db, player, biz)
    missions_rows = db.query(PlayerMission).filter(PlayerMission.player_id == player.id).all()
    missions_data = [
        {
            "id": pm.mission_id,
            "title": localized_field(pm.mission, "title", lang),
            "description": localized_field(pm.mission, "desc", lang),
            "progress": str(D(pm.progress)),
            "target": str(D(pm.mission.target_value)),
            "completed": pm.completed,
            "claimed": pm.claimed,
            "reward_cash": str(D(pm.mission.reward_cash)),
            "reward_reputation": pm.mission.reward_reputation,
            "skill_tag": pm.mission.skill_tag,
            "feedback": pm.feedback_json,
        }
        for pm in missions_rows
    ]
    completed_count = sum(1 for m in missions_data if m["completed"])

    owned_rewards = {
        r.reward_id
        for r in db.query(PlayerReward).filter(PlayerReward.player_id == player.id).all()
    }
    skills = ensure_player_skills(db, player.id)
    levels = db.query(GameLevel).order_by(GameLevel.level).all()
    progression = evaluate_progression(
        current_level=player.current_level,
        net_worth=Decimal(snapshot["net_worth"]),
        total_assets=Decimal(snapshot["total_assets"]),
        total_liabilities=Decimal(snapshot["total_liabilities"]),
        reputation=biz.reputation_score,
        completed_missions=completed_count,
        levels=[
            LevelRequirement(
                level=l.level,
                slug=l.slug,
                required_net_worth=D(l.required_net_worth),
                required_reputation=l.required_reputation,
                required_missions=l.required_missions,
                max_debt_ratio=D(l.max_debt_ratio),
            )
            for l in levels
        ],
    )
    reviews = (
        db.query(BusinessReputation)
        .filter(BusinessReputation.business_id == biz.id)
        .order_by(BusinessReputation.created_at.desc())
        .limit(8)
        .all()
    )

    return {
        "ai_mode": settings.ai_mode_label,
        "player": {
            "id": player.id,
            "display_name": player.display_name,
            "age_band": player.age_band,
            "language_code": player.language_code,
            "avatar_config": player.avatar_config,
            "cash_balance": str(D(player.cash_balance)),
            "current_level": player.current_level,
            "day_number": player.day_number,
            "tutorial_completed": player.tutorial_completed,
            "tutorial_skipped": player.tutorial_skipped,
        },
        "business": {
            "id": biz.id,
            "name": biz.name,
            "category_id": biz.category_id,
            "tagline": biz.tagline,
            "brand_color": biz.brand_color,
            "level_upgrade": biz.level_upgrade,
            "reputation_score": biz.reputation_score,
            "daily_rent": str(D(biz.daily_rent)),
        },
        "inventory": inventory_list,
        "finance": snapshot,
        "missions": missions_data,
        "owned_rewards": sorted(owned_rewards),
        "progression": progression,
        "skills": [
            {
                "skill_name": s.skill_name,
                "score": s.score,
                "events_count": s.events_count,
                "mistakes_corrected": s.mistakes_corrected,
            }
            for s in skills
        ],
        "reviews": [
            {"rating": rv.rating, "text": rv.review_text, "created_at": rv.created_at.isoformat()}
            for rv in reviews
        ],
        "progress_stats": {
            "completed_lessons": prog.completed_lessons if prog else [],
            "total_sales_count": prog.total_sales_count if prog else 0,
            "total_negotiations_won": prog.total_negotiations_won if prog else 0,
            "total_walkaways": prog.total_walkaways if prog else 0,
            "loss_sales_count": prog.loss_sales_count if prog else 0,
            "active_event": prog.active_event_json if prog else None,
        },
        "settings": {
            "language_code": p_settings.language_code if p_settings else "en",
            "sound_volume": p_settings.sound_volume if p_settings else 80,
            "music_volume": p_settings.music_volume if p_settings else 45,
            "graphics_quality": p_settings.graphics_quality if p_settings else "medium",
            "voice_enabled": (p_settings.voice_enabled if p_settings else True) and (parent.voice_allowed if parent else True),
            "code_switching_enabled": p_settings.code_switching_enabled if p_settings else False,
            "captions_enabled": p_settings.captions_enabled if p_settings else True,
        },
        "parent_controls": {
            "consent_given": parent.consent_given if parent else True,
            "voice_allowed": parent.voice_allowed if parent else True,
            "max_daily_minutes": parent.max_daily_minutes if parent else 90,
            "play_minutes_today": player.play_minutes_today,
        },
    }


@router.put("/players/{player_id}/settings")
def update_settings(player_id: str, req: UpdateSettingsRequest, db: Session = Depends(get_db)):
    player, _ = _get_player_and_business(db, player_id)
    p_settings = db.get(PlayerSettings, player.id)
    if p_settings is None:
        p_settings = PlayerSettings(player_id=player.id)
        db.add(p_settings)
    if req.language_code is not None:
        p_settings.language_code = req.language_code
        player.language_code = req.language_code
    for field in ("sound_volume", "music_volume", "graphics_quality", "voice_enabled", "code_switching_enabled", "captions_enabled"):
        val = getattr(req, field)
        if val is not None:
            setattr(p_settings, field, val)
    db.commit()
    return {"status": "ok", "language_code": player.language_code}


@router.put("/players/{player_id}/parent-controls")
def update_parent_controls(player_id: str, req: ParentControlsRequest, db: Session = Depends(get_db)):
    player, _ = _get_player_and_business(db, player_id)
    parent = db.get(ParentAccount, player.parent_id) if player.parent_id else None
    if parent is None:
        raise HTTPException(status_code=404, detail="Parent account not found.")
    if _hash_pin(req.parent_pin) != parent.pin_hash:
        raise HTTPException(status_code=403, detail="Incorrect parent PIN.")
    if req.age_band is not None:
        player.age_band = req.age_band
    if req.voice_allowed is not None:
        parent.voice_allowed = req.voice_allowed
    if req.max_daily_minutes is not None:
        parent.max_daily_minutes = req.max_daily_minutes
    if req.language_code is not None:
        player.language_code = req.language_code
    db.commit()
    return {"status": "ok"}


@router.post("/shop/price")
def update_product_price(req: UpdatePriceRequest, db: Session = Depends(get_db)):
    biz = db.get(Business, req.business_id)
    prod = db.get(Product, req.product_id)
    if not biz or not prod:
        raise HTTPException(status_code=404, detail="Business or product not found.")
    inv = (
        db.query(InventoryItem)
        .filter(InventoryItem.business_id == biz.id, InventoryItem.product_id == prod.id)
        .first()
    )
    if inv is None:
        inv = InventoryItem(
            business_id=biz.id,
            product_id=prod.id,
            quantity=0,
            avg_unit_cost=D(prod.base_cost),
            selling_price=D(req.selling_price),
        )
        db.add(inv)
    else:
        inv.selling_price = D(req.selling_price)
    db.commit()
    pb = calculate_unit_profit(inv.selling_price, inv.avg_unit_cost, prod.variable_expense)
    return {
        "product_id": prod.id,
        "selling_price": str(inv.selling_price),
        "unit_profit": str(pb.gross_profit),
        "unit_margin_pct": str(pb.gross_margin_pct),
        "is_loss": pb.is_loss,
    }


@router.post("/suppliers/negotiate")
def negotiate_supplier(req: SupplierNegotiateRequest, db: Session = Depends(get_db)):
    player, _ = _get_player_and_business(db, req.player_id, req.business_id)
    supplier = db.get(Supplier, req.supplier_id)
    product = db.get(Product, req.product_id)
    if not supplier or not product:
        raise HTTPException(status_code=404, detail="Supplier or product not found.")
    base_unit = D(product.base_cost * supplier.price_multiplier)
    quote = SupplierQuote(
        supplier_id=supplier.id,
        base_unit_price=base_unit,
        quantity=req.quantity,
        bulk_discount_qty=supplier.bulk_discount_qty,
        bulk_discount_pct=supplier.bulk_discount_pct,
        delivery_charge=supplier.delivery_charge,
        min_acceptable_pct=supplier.min_acceptable_pct,
    )
    return handle_supplier_turn(
        supplier_name=supplier.name,
        product_name=localized_field(product, "name", player.language_code),
        quote=quote,
        player_offer_unit=req.offer_unit_price,
        lang_code=player.language_code,
    )


@router.post("/suppliers/buy")
def buy_from_supplier(req: SupplierBuyRequest, db: Session = Depends(get_db)):
    player, biz = _get_player_and_business(db, req.player_id, req.business_id)
    supplier = db.get(Supplier, req.supplier_id)
    product = db.get(Product, req.product_id)
    if not supplier or not product:
        raise HTTPException(status_code=404, detail="Supplier or product not found.")
    try:
        return execute_supplier_purchase(
            db=db,
            player=player,
            business=biz,
            supplier=supplier,
            product=product,
            quantity=req.quantity,
            agreed_unit_price=req.agreed_unit_price,
            idempotency_key=req.idempotency_key,
        )
    except EconomyError as exc:
        raise HTTPException(status_code=400, detail={"code": exc.code, "message": exc.message}) from exc


@router.post("/customers/spawn")
def spawn_customer(
    player_id: str = Query(...),
    business_id: str = Query(...),
    db: Session = Depends(get_db),
):
    player, biz = _get_player_and_business(db, player_id, business_id)
    lang = player.language_code
    customers = db.query(Customer).all()
    if not customers:
        raise HTTPException(status_code=404, detail="No customers seeded.")
    customer = random.choice(customers)
    pers = customer.personality

    in_stock = (
        db.query(InventoryItem)
        .filter(InventoryItem.business_id == biz.id, InventoryItem.quantity > 0)
        .all()
    )
    if in_stock:
        inv = random.choice(in_stock)
        product = db.get(Product, inv.product_id)
        max_qty = min(inv.quantity, max(1, pers.bulk_bonus_qty))
        qty = random.randint(1, max_qty)
        selling_price = D(inv.selling_price)
        unit_cost = D(inv.avg_unit_cost)
    else:
        product = db.get(Product, customer.preferred_product_id) or db.query(Product).first()
        qty = 1
        selling_price = D(product.suggested_price)
        unit_cost = D(product.base_cost)

    budget_unit = compute_customer_budget(
        suggested_price=D(product.suggested_price),
        max_willing_pct=pers.max_willing_pct,
        reputation_score=biz.reputation_score,
        product_quality=product.quality_rating,
        previous_purchases=customer.visits_count,
    )
    opening_offer = (D(selling_price) * pers.initial_offer_pct).quantize(Decimal("1"))
    opening_offer = max(Decimal("50"), opening_offer)
    prod_name = localized_field(product, "name", lang)
    greeting = t("cust_greeting", lang, name=customer.name, qty=qty, product=prod_name)
    offer_line = t("cust_initial_offer", lang, qty=qty, product=prod_name, price=format_inr(opening_offer))

    return {
        "customer_id": customer.id,
        "name": customer.name,
        "personality_id": pers.id,
        "personality_name": localized_field(pers, "name", lang),
        "shirt_color": customer.shirt_color,
        "voice_pitch": float(pers.voice_pitch),
        "voice_rate": float(pers.voice_rate),
        "visits_count": customer.visits_count,
        "memory": customer.memory_json or [],
        "product_id": product.id,
        "product_name": prod_name,
        "product_icon": product.icon_emoji,
        "quantity": qty,
        "in_stock": bool(in_stock),
        "selling_price": str(selling_price),
        "unit_cost": str(unit_cost),
        "opening_offer_unit": str(opening_offer),
        "patience": pers.patience,
        "greeting": f"{greeting} {offer_line}",
        "budget_token": str(budget_unit),  # kept opaque on UI for dev/testing; server re-verifies bounds
    }


@router.post("/customers/chat")
def chat_customer(req: CustomerChatRequest, db: Session = Depends(get_db)):
    player, biz = _get_player_and_business(db, req.player_id, req.business_id)
    customer = db.get(Customer, req.customer_id)
    product = db.get(Product, req.product_id)
    if not customer or not product:
        raise HTTPException(status_code=404, detail="Customer or product not found.")
    pers = customer.personality
    inv = (
        db.query(InventoryItem)
        .filter(InventoryItem.business_id == biz.id, InventoryItem.product_id == product.id)
        .first()
    )
    unit_cost = D(inv.avg_unit_cost) if inv else D(product.base_cost)
    budget_unit = (
        D(req.customer_budget_unit)
        if req.customer_budget_unit
        else compute_customer_budget(
            suggested_price=D(product.suggested_price),
            max_willing_pct=pers.max_willing_pct,
            reputation_score=biz.reputation_score,
            product_quality=product.quality_rating,
            previous_purchases=customer.visits_count,
        )
    )
    state = CustomerNegotiationState(
        customer_id=customer.id,
        personality_id=pers.id,
        suggested_price=D(product.suggested_price),
        unit_cost=unit_cost,
        quantity=req.quantity,
        budget_per_unit=budget_unit,
        price_sensitivity=pers.price_sensitivity,
        quality_focus=pers.quality_focus,
        product_quality=product.quality_rating,
        patience=pers.patience,
        round_number=req.round_number,
        reputation_score=biz.reputation_score,
        previous_purchases=customer.visits_count,
    )
    p_settings = db.get(PlayerSettings, player.id)
    result = handle_customer_turn(
        player_message=req.message,
        customer_name=customer.name,
        personality_name=localized_field(pers, "name", player.language_code),
        product_name=localized_field(product, "name", player.language_code),
        product_description=localized_field(product, "description", player.language_code),
        state=state,
        explicit_offer_unit=req.explicit_offer_unit,
        lang_code=player.language_code,
        code_switching=p_settings.code_switching_enabled if p_settings else False,
    )

    # Persist conversation log (text only — never audio recordings)
    db.add(
        Conversation(
            id=str(uuid.uuid4()),
            player_id=player.id,
            business_id=biz.id,
            counterpart_type="customer",
            counterpart_id=customer.id,
            language_code=player.language_code,
            speaker="player",
            message=req.message,
            ai_mode=result["ai_mode"],
        )
    )
    db.add(
        Conversation(
            id=str(uuid.uuid4()),
            player_id=player.id,
            business_id=biz.id,
            counterpart_type="customer",
            counterpart_id=customer.id,
            language_code=player.language_code,
            speaker="ai",
            message=result["reply"],
            ai_mode=result["ai_mode"],
            structured_action=result.get("structured_action"),
        )
    )
    if result.get("decision") == "walk_away":
        prog = db.get(PlayerProgress, player.id)
        if prog:
            prog.total_walkaways += 1
        biz.reputation_score = max(0, biz.reputation_score - 1)
    db.commit()
    return result


@router.post("/customers/sell")
def sell_to_customer(req: CustomerSellRequest, db: Session = Depends(get_db)):
    player, biz = _get_player_and_business(db, req.player_id, req.business_id)
    customer = db.get(Customer, req.customer_id)
    product = db.get(Product, req.product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found.")
    try:
        return execute_customer_sale(
            db=db,
            player=player,
            business=biz,
            product=product,
            quantity=req.quantity,
            agreed_unit_price=req.agreed_unit_price,
            discount_total=req.discount_total,
            customer=customer,
            idempotency_key=req.idempotency_key,
            satisfaction_delta=req.satisfaction_delta,
            language_code=player.language_code,
        )
    except EconomyError as exc:
        raise HTTPException(status_code=400, detail={"code": exc.code, "message": exc.message}) from exc


@router.post("/missions/claim")
def claim_mission(req: ClaimMissionRequest, db: Session = Depends(get_db)):
    player, biz = _get_player_and_business(db, req.player_id, req.business_id)
    try:
        return claim_mission_reward(db, player, biz, req.mission_id)
    except EconomyError as exc:
        raise HTTPException(status_code=400, detail={"code": exc.code, "message": exc.message}) from exc


@router.post("/rewards/buy")
def buy_reward(req: BuyRewardRequest, db: Session = Depends(get_db)):
    player, biz = _get_player_and_business(db, req.player_id, req.business_id)
    try:
        return purchase_reward_item(db, player, biz, req.reward_id)
    except EconomyError as exc:
        raise HTTPException(status_code=400, detail={"code": exc.code, "message": exc.message}) from exc


@router.post("/events/next")
def next_event(player_id: str = Query(...), business_id: str = Query(...), db: Session = Depends(get_db)):
    player, _ = _get_player_and_business(db, player_id, business_id)
    ev = pick_random_event(player.current_level)
    prog = db.get(PlayerProgress, player.id)
    if prog:
        prog.active_event_json = ev
        db.commit()
    return ev


@router.post("/events/resolve")
def resolve_event(req: ResolveEventRequest, db: Session = Depends(get_db)):
    player, biz = _get_player_and_business(db, req.player_id, req.business_id)
    ev = next((e for e in BUSINESS_EVENTS if e["id"] == req.event_id), None)
    if not ev:
        raise HTTPException(status_code=404, detail="Event not found.")
    choice = next((c for c in ev["choices"] if c["id"] == req.choice_id), None)
    if not choice:
        raise HTTPException(status_code=404, detail="Choice not found.")

    delta = D(choice["cash_delta"])
    if delta < ZERO and D(player.cash_balance) < abs(delta):
        raise HTTPException(status_code=400, detail="Insufficient cash for this option.")

    player.cash_balance = D(D(player.cash_balance) + delta)
    biz.reputation_score = max(0, min(100, biz.reputation_score + int(choice["reputation_delta"])))
    if delta != ZERO:
        db.add(
            Transaction(
                id=str(uuid.uuid4()),
                idempotency_key=f"ev-{player.id}-{req.event_id}-{uuid.uuid4().hex[:6]}",
                player_id=player.id,
                business_id=biz.id,
                tx_type="event",
                amount=delta,
                profit_delta=delta,
                description=f"Event decision: {ev['title']['en']} ({choice['id']})",
                day_number=player.day_number,
            )
        )
    prog = db.get(PlayerProgress, player.id)
    if prog:
        prog.active_event_json = None
    record_skill_event(db, player.id, "problem_solving", 4)
    db.commit()
    return {
        "cash_balance": str(player.cash_balance),
        "reputation_score": biz.reputation_score,
        "outcome": choice.get(f"outcome_{player.language_code}", choice["outcome_en"]),
    }


@router.post("/day/advance")
def advance_day(player_id: str = Query(...), business_id: str = Query(...), db: Session = Depends(get_db)):
    player, biz = _get_player_and_business(db, player_id, business_id)
    rent = D(biz.daily_rent)
    player.day_number += 1
    actual_rent_paid = min(D(player.cash_balance), rent)
    player.cash_balance = D(D(player.cash_balance) - actual_rent_paid)
    biz.total_expenses = D(D(biz.total_expenses) + actual_rent_paid)
    db.add(
        Transaction(
            id=str(uuid.uuid4()),
            idempotency_key=f"rent-{player.id}-day-{player.day_number}",
            player_id=player.id,
            business_id=biz.id,
            tx_type="rent",
            amount=-actual_rent_paid,
            profit_delta=-actual_rent_paid,
            description=f"Day {player.day_number} shop rent paid",
            day_number=player.day_number,
        )
    )
    db.commit()
    return {
        "day_number": player.day_number,
        "rent_paid": str(actual_rent_paid),
        "cash_balance": str(player.cash_balance),
    }


@router.post("/academy/complete")
def complete_lesson(req: CompleteLessonRequest, db: Session = Depends(get_db)):
    player, _ = _get_player_and_business(db, req.player_id)
    prog = db.get(PlayerProgress, player.id)
    if prog:
        lessons = list(prog.completed_lessons or [])
        if req.lesson_id not in lessons:
            lessons.append(req.lesson_id)
            prog.completed_lessons = lessons
            record_skill_event(db, player.id, "financial_awareness", 5)
            record_skill_event(db, player.id, "logical_reasoning", 3)
            db.commit()
    return {"completed_lessons": prog.completed_lessons if prog else []}
