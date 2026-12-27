"""Normalized SQLAlchemy ORM schema for MY BUSINESS EMPIRE.

Compatible with PostgreSQL, MySQL, and zero-config SQLite.
Uses Numeric(14, 2) for all monetary fields to prevent floating-point errors.
"""

from __future__ import annotations

from datetime import datetime, timezone
from decimal import Decimal

from sqlalchemy import (
    Boolean,
    DateTime,
    ForeignKey,
    Integer,
    JSON,
    Numeric,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.database import Base


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Language(Base):
    __tablename__ = "languages"

    code: Mapped[str] = mapped_column(String(10), primary_key=True)
    name_english: Mapped[str] = mapped_column(String(64), nullable=False)
    name_native: Mapped[str] = mapped_column(String(64), nullable=False)
    tts_locale: Mapped[str] = mapped_column(String(16), nullable=False)
    stt_locale: Mapped[str] = mapped_column(String(16), nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)


class LocalizationString(Base):
    __tablename__ = "localization_strings"
    __table_args__ = (UniqueConstraint("lang_code", "key", name="uq_loc_lang_key"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    lang_code: Mapped[str] = mapped_column(ForeignKey("languages.code"), index=True, nullable=False)
    key: Mapped[str] = mapped_column(String(128), index=True, nullable=False)
    value: Mapped[str] = mapped_column(Text, nullable=False)


class ParentAccount(Base):
    __tablename__ = "parent_accounts"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    guardian_name: Mapped[str] = mapped_column(String(100), nullable=False)
    pin_hash: Mapped[str] = mapped_column(String(128), nullable=False)
    consent_given: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    consent_timestamp: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    voice_allowed: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    max_daily_minutes: Mapped[int] = mapped_column(Integer, default=90, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)

    players: Mapped[list["PlayerProfile"]] = relationship(back_populates="parent")


class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    username: Mapped[str] = mapped_column(String(64), unique=True, index=True, nullable=False)
    role: Mapped[str] = mapped_column(String(20), default="player", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)


class GameLevel(Base):
    __tablename__ = "game_levels"

    level: Mapped[int] = mapped_column(Integer, primary_key=True)
    slug: Mapped[str] = mapped_column(String(40), unique=True, nullable=False)
    title_key: Mapped[str] = mapped_column(String(80), nullable=False)
    required_net_worth: Mapped[Decimal] = mapped_column(Numeric(16, 2), nullable=False)
    required_reputation: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    required_missions: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    max_debt_ratio: Mapped[Decimal] = mapped_column(Numeric(6, 2), default=Decimal("0.60"), nullable=False)
    unlock_summary: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)


class PlayerProfile(Base):
    __tablename__ = "player_profiles"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"), unique=True, nullable=False)
    parent_id: Mapped[str | None] = mapped_column(ForeignKey("parent_accounts.id"), nullable=True)
    display_name: Mapped[str] = mapped_column(String(64), nullable=False)
    age_band: Mapped[str] = mapped_column(String(16), default="8-10", nullable=False)
    language_code: Mapped[str] = mapped_column(ForeignKey("languages.code"), default="en", nullable=False)
    avatar_config: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    tutorial_completed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    tutorial_skipped: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    cash_balance: Mapped[Decimal] = mapped_column(Numeric(16, 2), default=Decimal("5000.00"), nullable=False)
    current_level: Mapped[int] = mapped_column(ForeignKey("game_levels.level"), default=1, nullable=False)
    day_number: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    play_minutes_today: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, onupdate=_utcnow, nullable=False)

    parent: Mapped[ParentAccount | None] = relationship(back_populates="players")
    businesses: Mapped[list["Business"]] = relationship(back_populates="owner", cascade="all, delete-orphan")
    settings: Mapped["PlayerSettings | None"] = relationship(back_populates="player", uselist=False, cascade="all, delete-orphan")


class PlayerSettings(Base):
    __tablename__ = "settings"

    player_id: Mapped[str] = mapped_column(ForeignKey("player_profiles.id"), primary_key=True)
    language_code: Mapped[str] = mapped_column(ForeignKey("languages.code"), default="en", nullable=False)
    sound_volume: Mapped[int] = mapped_column(Integer, default=80, nullable=False)
    music_volume: Mapped[int] = mapped_column(Integer, default=45, nullable=False)
    graphics_quality: Mapped[str] = mapped_column(String(16), default="medium", nullable=False)
    voice_enabled: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    code_switching_enabled: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    captions_enabled: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, onupdate=_utcnow, nullable=False)

    player: Mapped[PlayerProfile] = relationship(back_populates="settings")


class BusinessCategory(Base):
    __tablename__ = "business_categories"

    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    name_key: Mapped[str] = mapped_column(String(80), nullable=False)
    unlock_level: Mapped[int] = mapped_column(ForeignKey("game_levels.level"), default=1, nullable=False)
    startup_cost: Mapped[Decimal] = mapped_column(Numeric(14, 2), nullable=False)
    daily_rent: Mapped[Decimal] = mapped_column(Numeric(12, 2), default=Decimal("50.00"), nullable=False)
    tax_rate_pct: Mapped[Decimal] = mapped_column(Numeric(5, 2), default=Decimal("5.00"), nullable=False)
    mechanics_json: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    is_mvp_playable: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)


class Business(Base):
    __tablename__ = "businesses"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    owner_id: Mapped[str] = mapped_column(ForeignKey("player_profiles.id"), index=True, nullable=False)
    category_id: Mapped[str] = mapped_column(ForeignKey("business_categories.id"), nullable=False)
    name: Mapped[str] = mapped_column(String(80), nullable=False)
    tagline: Mapped[str] = mapped_column(String(120), default="Quality & Care", nullable=False)
    brand_color: Mapped[str] = mapped_column(String(16), default="#ff6b35", nullable=False)
    level_upgrade: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    reputation_score: Mapped[int] = mapped_column(Integer, default=65, nullable=False)
    total_revenue: Mapped[Decimal] = mapped_column(Numeric(16, 2), default=Decimal("0.00"), nullable=False)
    total_cogs: Mapped[Decimal] = mapped_column(Numeric(16, 2), default=Decimal("0.00"), nullable=False)
    total_expenses: Mapped[Decimal] = mapped_column(Numeric(16, 2), default=Decimal("0.00"), nullable=False)
    total_tax: Mapped[Decimal] = mapped_column(Numeric(16, 2), default=Decimal("0.00"), nullable=False)
    daily_rent: Mapped[Decimal] = mapped_column(Numeric(12, 2), default=Decimal("50.00"), nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)

    owner: Mapped[PlayerProfile] = relationship(back_populates="businesses")
    inventory_items: Mapped[list["InventoryItem"]] = relationship(back_populates="business", cascade="all, delete-orphan")


class Product(Base):
    __tablename__ = "products"

    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    category_id: Mapped[str] = mapped_column(ForeignKey("business_categories.id"), index=True, nullable=False)
    name_en: Mapped[str] = mapped_column(String(80), nullable=False)
    name_hi: Mapped[str] = mapped_column(String(80), nullable=False)
    name_mr: Mapped[str] = mapped_column(String(80), nullable=False)
    icon_emoji: Mapped[str] = mapped_column(String(16), default="🧸", nullable=False)
    color_hex: Mapped[str] = mapped_column(String(16), default="#3b82f6", nullable=False)
    base_cost: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    suggested_price: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    variable_expense: Mapped[Decimal] = mapped_column(Numeric(12, 2), default=Decimal("10.00"), nullable=False)
    quality_rating: Mapped[int] = mapped_column(Integer, default=4, nullable=False)
    description_en: Mapped[str] = mapped_column(Text, default="", nullable=False)
    description_hi: Mapped[str] = mapped_column(Text, default="", nullable=False)
    description_mr: Mapped[str] = mapped_column(Text, default="", nullable=False)


class InventoryItem(Base):
    __tablename__ = "inventory"
    __table_args__ = (UniqueConstraint("business_id", "product_id", name="uq_inv_biz_prod"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    business_id: Mapped[str] = mapped_column(ForeignKey("businesses.id"), index=True, nullable=False)
    product_id: Mapped[str] = mapped_column(ForeignKey("products.id"), index=True, nullable=False)
    quantity: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    avg_unit_cost: Mapped[Decimal] = mapped_column(Numeric(12, 2), default=Decimal("0.00"), nullable=False)
    selling_price: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, onupdate=_utcnow, nullable=False)

    business: Mapped[Business] = relationship(back_populates="inventory_items")
    product: Mapped[Product] = relationship()


class Supplier(Base):
    __tablename__ = "suppliers"

    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    name: Mapped[str] = mapped_column(String(80), nullable=False)
    supplier_type: Mapped[str] = mapped_column(String(40), nullable=False)
    quality_rating: Mapped[int] = mapped_column(Integer, default=4, nullable=False)
    min_order_qty: Mapped[int] = mapped_column(Integer, default=5, nullable=False)
    bulk_discount_qty: Mapped[int] = mapped_column(Integer, default=10, nullable=False)
    bulk_discount_pct: Mapped[Decimal] = mapped_column(Numeric(5, 2), default=Decimal("8.00"), nullable=False)
    delivery_charge: Mapped[Decimal] = mapped_column(Numeric(10, 2), default=Decimal("50.00"), nullable=False)
    delivery_days: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    price_multiplier: Mapped[Decimal] = mapped_column(Numeric(5, 2), default=Decimal("1.00"), nullable=False)
    min_acceptable_pct: Mapped[Decimal] = mapped_column(Numeric(5, 2), default=Decimal("0.88"), nullable=False)
    greeting_en: Mapped[str] = mapped_column(Text, default="", nullable=False)
    greeting_hi: Mapped[str] = mapped_column(Text, default="", nullable=False)
    greeting_mr: Mapped[str] = mapped_column(Text, default="", nullable=False)


class CustomerPersonality(Base):
    __tablename__ = "customer_personalities"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    name_en: Mapped[str] = mapped_column(String(64), nullable=False)
    name_hi: Mapped[str] = mapped_column(String(64), nullable=False)
    name_mr: Mapped[str] = mapped_column(String(64), nullable=False)
    price_sensitivity: Mapped[Decimal] = mapped_column(Numeric(4, 2), nullable=False)  # 0.2..1.0
    patience: Mapped[int] = mapped_column(Integer, default=3, nullable=False)  # max counter rounds
    quality_focus: Mapped[Decimal] = mapped_column(Numeric(4, 2), nullable=False)
    max_willing_pct: Mapped[Decimal] = mapped_column(Numeric(4, 2), nullable=False)  # multiplier vs suggested
    initial_offer_pct: Mapped[Decimal] = mapped_column(Numeric(4, 2), nullable=False)
    bulk_bonus_qty: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    voice_pitch: Mapped[Decimal] = mapped_column(Numeric(4, 2), default=Decimal("1.00"), nullable=False)
    voice_rate: Mapped[Decimal] = mapped_column(Numeric(4, 2), default=Decimal("1.00"), nullable=False)


class Customer(Base):
    __tablename__ = "customers"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    name: Mapped[str] = mapped_column(String(64), nullable=False)
    personality_id: Mapped[str] = mapped_column(ForeignKey("customer_personalities.id"), nullable=False)
    shirt_color: Mapped[str] = mapped_column(String(16), default="#3b82f6", nullable=False)
    age_group: Mapped[str] = mapped_column(String(20), default="parent", nullable=False)
    preferred_product_id: Mapped[str | None] = mapped_column(ForeignKey("products.id"), nullable=True)
    visits_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    total_spent: Mapped[Decimal] = mapped_column(Numeric(14, 2), default=Decimal("0.00"), nullable=False)
    satisfaction_avg: Mapped[int] = mapped_column(Integer, default=75, nullable=False)
    memory_json: Mapped[list] = mapped_column(JSON, default=list, nullable=False)

    personality: Mapped[CustomerPersonality] = relationship()


class Conversation(Base):
    __tablename__ = "conversations"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    player_id: Mapped[str] = mapped_column(ForeignKey("player_profiles.id"), index=True, nullable=False)
    business_id: Mapped[str] = mapped_column(ForeignKey("businesses.id"), index=True, nullable=False)
    counterpart_type: Mapped[str] = mapped_column(String(20), nullable=False)  # customer | supplier | advisor | investor
    counterpart_id: Mapped[str] = mapped_column(String(40), nullable=False)
    language_code: Mapped[str] = mapped_column(String(10), default="en", nullable=False)
    speaker: Mapped[str] = mapped_column(String(20), nullable=False)  # player | ai | system
    message: Mapped[str] = mapped_column(Text, nullable=False)
    ai_mode: Mapped[str] = mapped_column(String(20), default="mock_dev", nullable=False)
    structured_action: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)


class Transaction(Base):
    __tablename__ = "transactions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    idempotency_key: Mapped[str] = mapped_column(String(80), unique=True, index=True, nullable=False)
    player_id: Mapped[str] = mapped_column(ForeignKey("player_profiles.id"), index=True, nullable=False)
    business_id: Mapped[str | None] = mapped_column(ForeignKey("businesses.id"), index=True, nullable=True)
    tx_type: Mapped[str] = mapped_column(String(32), index=True, nullable=False)  # sale | purchase | rent | tax | refund | reward | luxury | loan | investment | event
    amount: Mapped[Decimal] = mapped_column(Numeric(16, 2), nullable=False)  # + inflow, - outflow
    cogs_amount: Mapped[Decimal] = mapped_column(Numeric(16, 2), default=Decimal("0.00"), nullable=False)
    variable_expense: Mapped[Decimal] = mapped_column(Numeric(16, 2), default=Decimal("0.00"), nullable=False)
    discount_amount: Mapped[Decimal] = mapped_column(Numeric(16, 2), default=Decimal("0.00"), nullable=False)
    profit_delta: Mapped[Decimal] = mapped_column(Numeric(16, 2), default=Decimal("0.00"), nullable=False)
    quantity: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    product_id: Mapped[str | None] = mapped_column(ForeignKey("products.id"), nullable=True)
    related_entity_id: Mapped[str | None] = mapped_column(String(40), nullable=True)
    description: Mapped[str] = mapped_column(String(240), nullable=False)
    day_number: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)


class BusinessReputation(Base):
    __tablename__ = "business_reputation"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    business_id: Mapped[str] = mapped_column(ForeignKey("businesses.id"), index=True, nullable=False)
    customer_id: Mapped[str | None] = mapped_column(ForeignKey("customers.id"), nullable=True)
    rating: Mapped[int] = mapped_column(Integer, nullable=False)  # 1..5
    review_text: Mapped[str] = mapped_column(String(240), nullable=False)
    language_code: Mapped[str] = mapped_column(String(10), default="en", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)


class Employee(Base):
    __tablename__ = "employees"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    business_id: Mapped[str] = mapped_column(ForeignKey("businesses.id"), index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(64), nullable=False)
    role: Mapped[str] = mapped_column(String(40), nullable=False)
    salary_monthly: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    skill_level: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    productivity: Mapped[int] = mapped_column(Integer, default=70, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)


class Property(Base):
    __tablename__ = "properties"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    owner_id: Mapped[str | None] = mapped_column(ForeignKey("player_profiles.id"), nullable=True)
    name: Mapped[str] = mapped_column(String(80), nullable=False)
    property_type: Mapped[str] = mapped_column(String(32), nullable=False)  # shop | land | apartment | mall | factory
    purchase_price: Mapped[Decimal] = mapped_column(Numeric(16, 2), nullable=False)
    current_value: Mapped[Decimal] = mapped_column(Numeric(16, 2), nullable=False)
    monthly_rent_income: Mapped[Decimal] = mapped_column(Numeric(14, 2), default=Decimal("0.00"), nullable=False)
    maintenance_cost: Mapped[Decimal] = mapped_column(Numeric(12, 2), default=Decimal("0.00"), nullable=False)
    location_score: Mapped[int] = mapped_column(Integer, default=70, nullable=False)
    condition_score: Mapped[int] = mapped_column(Integer, default=80, nullable=False)


class Asset(Base):
    __tablename__ = "assets"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    player_id: Mapped[str] = mapped_column(ForeignKey("player_profiles.id"), index=True, nullable=False)
    reward_id: Mapped[str] = mapped_column(String(40), nullable=False)
    name: Mapped[str] = mapped_column(String(80), nullable=False)
    asset_type: Mapped[str] = mapped_column(String(24), nullable=False)  # productive | luxury
    purchase_cost: Mapped[Decimal] = mapped_column(Numeric(14, 2), nullable=False)
    current_value: Mapped[Decimal] = mapped_column(Numeric(14, 2), nullable=False)
    acquired_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)


class Loan(Base):
    __tablename__ = "loans"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    player_id: Mapped[str] = mapped_column(ForeignKey("player_profiles.id"), index=True, nullable=False)
    principal: Mapped[Decimal] = mapped_column(Numeric(16, 2), nullable=False)
    remaining_balance: Mapped[Decimal] = mapped_column(Numeric(16, 2), nullable=False)
    annual_rate_pct: Mapped[Decimal] = mapped_column(Numeric(5, 2), nullable=False)
    term_months: Mapped[int] = mapped_column(Integer, nullable=False)
    monthly_emi: Mapped[Decimal] = mapped_column(Numeric(14, 2), nullable=False)
    status: Mapped[str] = mapped_column(String(20), default="active", nullable=False)


class Investment(Base):
    __tablename__ = "investments"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    player_id: Mapped[str] = mapped_column(ForeignKey("player_profiles.id"), index=True, nullable=False)
    instrument_type: Mapped[str] = mapped_column(String(24), nullable=False)  # savings | fd | bond | share
    name: Mapped[str] = mapped_column(String(80), nullable=False)
    invested_amount: Mapped[Decimal] = mapped_column(Numeric(16, 2), nullable=False)
    current_value: Mapped[Decimal] = mapped_column(Numeric(16, 2), nullable=False)
    risk_level: Mapped[str] = mapped_column(String(16), default="low", nullable=False)
    annual_expected_return_pct: Mapped[Decimal] = mapped_column(Numeric(5, 2), default=Decimal("6.00"), nullable=False)


class Mission(Base):
    __tablename__ = "missions"

    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    level_required: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    mission_type: Mapped[str] = mapped_column(String(32), nullable=False)
    target_value: Mapped[Decimal] = mapped_column(Numeric(14, 2), nullable=False)
    reward_cash: Mapped[Decimal] = mapped_column(Numeric(12, 2), default=Decimal("250.00"), nullable=False)
    reward_reputation: Mapped[int] = mapped_column(Integer, default=5, nullable=False)
    skill_tag: Mapped[str] = mapped_column(String(32), default="finance", nullable=False)
    title_en: Mapped[str] = mapped_column(String(140), nullable=False)
    title_hi: Mapped[str] = mapped_column(String(140), nullable=False)
    title_mr: Mapped[str] = mapped_column(String(140), nullable=False)
    desc_en: Mapped[str] = mapped_column(Text, nullable=False)
    desc_hi: Mapped[str] = mapped_column(Text, nullable=False)
    desc_mr: Mapped[str] = mapped_column(Text, nullable=False)


class PlayerMission(Base):
    __tablename__ = "player_missions"
    __table_args__ = (UniqueConstraint("player_id", "mission_id", name="uq_pm_player_mission"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    player_id: Mapped[str] = mapped_column(ForeignKey("player_profiles.id"), index=True, nullable=False)
    mission_id: Mapped[str] = mapped_column(ForeignKey("missions.id"), nullable=False)
    progress: Mapped[Decimal] = mapped_column(Numeric(14, 2), default=Decimal("0.00"), nullable=False)
    completed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    claimed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    feedback_json: Mapped[dict | None] = mapped_column(JSON, nullable=True)

    mission: Mapped[Mission] = relationship()


class Achievement(Base):
    __tablename__ = "achievements"

    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    badge_emoji: Mapped[str] = mapped_column(String(16), default="🏆", nullable=False)
    title_en: Mapped[str] = mapped_column(String(100), nullable=False)
    title_hi: Mapped[str] = mapped_column(String(100), nullable=False)
    title_mr: Mapped[str] = mapped_column(String(100), nullable=False)
    desc_en: Mapped[str] = mapped_column(Text, nullable=False)
    desc_hi: Mapped[str] = mapped_column(Text, nullable=False)
    desc_mr: Mapped[str] = mapped_column(Text, nullable=False)


class Reward(Base):
    __tablename__ = "rewards"

    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    name_en: Mapped[str] = mapped_column(String(80), nullable=False)
    name_hi: Mapped[str] = mapped_column(String(80), nullable=False)
    name_mr: Mapped[str] = mapped_column(String(80), nullable=False)
    icon_emoji: Mapped[str] = mapped_column(String(16), default="🎁", nullable=False)
    reward_type: Mapped[str] = mapped_column(String(24), nullable=False)  # productive | luxury | badge
    cost: Mapped[Decimal] = mapped_column(Numeric(14, 2), default=Decimal("0.00"), nullable=False)
    level_required: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    reputation_bonus: Mapped[int] = mapped_column(Integer, default=0, nullable=False)


class PlayerReward(Base):
    __tablename__ = "player_rewards"
    __table_args__ = (UniqueConstraint("player_id", "reward_id", name="uq_pr_player_reward"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    player_id: Mapped[str] = mapped_column(ForeignKey("player_profiles.id"), index=True, nullable=False)
    reward_id: Mapped[str] = mapped_column(ForeignKey("rewards.id"), nullable=False)
    unlocked_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)

    reward: Mapped[Reward] = relationship()


class LearningAssessment(Base):
    __tablename__ = "learning_assessments"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    player_id: Mapped[str] = mapped_column(ForeignKey("player_profiles.id"), index=True, nullable=False)
    skill_name: Mapped[str] = mapped_column(String(40), index=True, nullable=False)
    score: Mapped[int] = mapped_column(Integer, default=50, nullable=False)  # 0..100
    events_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    mistakes_corrected: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    last_updated: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, onupdate=_utcnow, nullable=False)


class PlayerProgress(Base):
    __tablename__ = "player_progress"

    player_id: Mapped[str] = mapped_column(ForeignKey("player_profiles.id"), primary_key=True)
    completed_lessons: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    unlocked_achievements: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    active_event_json: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    total_sales_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    total_negotiations_won: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    total_walkaways: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    loss_sales_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, onupdate=_utcnow, nullable=False)
