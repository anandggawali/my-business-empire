"""Pydantic v2 request and response schemas."""

from __future__ import annotations

from decimal import Decimal
from pydantic import BaseModel, Field


class CreatePlayerRequest(BaseModel):
    display_name: str = Field(min_length=2, max_length=40)
    language_code: str = Field(default="en", pattern="^(en|hi|mr)$")
    age_band: str = Field(default="8-10", pattern="^(8-10|11-13|14-16)$")
    avatar_config: dict = Field(default_factory=dict)
    shop_name: str = Field(default="Wonder Toy Shop", min_length=2, max_length=60)
    parent_consent: bool = Field(default=True)
    guardian_name: str = Field(default="Parent", max_length=60)
    parent_pin: str = Field(default="1234", min_length=4, max_length=12)
    tutorial_skipped: bool = Field(default=False)


class UpdateSettingsRequest(BaseModel):
    language_code: str | None = Field(default=None, pattern="^(en|hi|mr)$")
    sound_volume: int | None = Field(default=None, ge=0, le=100)
    music_volume: int | None = Field(default=None, ge=0, le=100)
    graphics_quality: str | None = Field(default=None, pattern="^(low|medium|high)$")
    voice_enabled: bool | None = None
    code_switching_enabled: bool | None = None
    captions_enabled: bool | None = None


class ParentControlsRequest(BaseModel):
    parent_pin: str = Field(min_length=4, max_length=12)
    age_band: str | None = Field(default=None, pattern="^(8-10|11-13|14-16)$")
    voice_allowed: bool | None = None
    max_daily_minutes: int | None = Field(default=None, ge=10, le=240)
    language_code: str | None = Field(default=None, pattern="^(en|hi|mr)$")


class UpdatePriceRequest(BaseModel):
    business_id: str
    product_id: str
    selling_price: Decimal = Field(gt=0)


class SupplierNegotiateRequest(BaseModel):
    player_id: str
    business_id: str
    supplier_id: str
    product_id: str
    quantity: int = Field(gt=0, le=500)
    offer_unit_price: Decimal = Field(gt=0)


class SupplierBuyRequest(BaseModel):
    player_id: str
    business_id: str
    supplier_id: str
    product_id: str
    quantity: int = Field(gt=0, le=500)
    agreed_unit_price: Decimal = Field(gt=0)
    idempotency_key: str = Field(min_length=4, max_length=80)


class CustomerChatRequest(BaseModel):
    player_id: str
    business_id: str
    customer_id: str
    product_id: str
    quantity: int = Field(gt=0, le=50)
    round_number: int = Field(default=1, ge=1, le=10)
    message: str = Field(default="", max_length=320)
    explicit_offer_unit: Decimal | None = None
    customer_budget_unit: Decimal | None = None


class CustomerSellRequest(BaseModel):
    player_id: str
    business_id: str
    customer_id: str
    product_id: str
    quantity: int = Field(gt=0, le=50)
    agreed_unit_price: Decimal = Field(gt=0)
    discount_total: Decimal = Field(default=Decimal("0"), ge=0)
    satisfaction_delta: int = Field(default=6, ge=-15, le=15)
    idempotency_key: str = Field(min_length=4, max_length=80)


class ClaimMissionRequest(BaseModel):
    player_id: str
    business_id: str
    mission_id: str


class BuyRewardRequest(BaseModel):
    player_id: str
    business_id: str
    reward_id: str


class ResolveEventRequest(BaseModel):
    player_id: str
    business_id: str
    event_id: str
    choice_id: str


class CompleteLessonRequest(BaseModel):
    player_id: str
    lesson_id: str
