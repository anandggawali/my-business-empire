"""Full 20-step Section 33 MVP acceptance scenario test across EN, HI, and MR."""

from decimal import Decimal
import tempfile
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker

from app.db.database import Base, get_db
from app.db.seed import seed_database
from app.main import app


@pytest.fixture()
def client():
    tmp = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
    tmp.close()
    url = f"sqlite:///{Path(tmp.name).as_posix()}"
    eng = create_engine(url, connect_args={"check_same_thread": False})

    @event.listens_for(eng, "connect")
    def _enable_sqlite_fks(dbapi_conn, _connection_record):
        cursor = dbapi_conn.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    TestingSession = sessionmaker(bind=eng, autoflush=False, autocommit=False, expire_on_commit=False)
    Base.metadata.create_all(bind=eng)
    with TestingSession() as db:
        seed_database(db)

    def override_get_db():
        db = TestingSession()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()
    eng.dispose()
    Path(tmp.name).unlink(missing_ok=True)


def test_health_reports_transparent_ai_mode(client):
    res = client.get("/api/v1/health")
    assert res.status_code == 200
    body = res.json()
    assert body["ai_mode"] in {"mock_dev", "live_llm"}
    assert body["retain_voice_recordings"] is False
    assert set(body["languages"]) == {"en", "hi", "mr"}


def test_parent_consent_required(client):
    res = client.post(
        "/api/v1/players",
        json={"display_name": "Kid", "language_code": "en", "parent_consent": False},
    )
    assert res.status_code == 400


@pytest.mark.parametrize("lang", ["en", "hi", "mr"])
def test_full_mvp_scenario_all_languages(client, lang):
    # 1-4. Onboarding, ₹5,000 starting capital, Toy Shop open
    created = client.post(
        "/api/v1/players",
        json={
            "display_name": "Aarav",
            "language_code": lang,
            "age_band": "11-13",
            "shop_name": "Star Toy Shop",
            "parent_consent": True,
            "parent_pin": "2468",
        },
    )
    assert created.status_code == 200
    state = created.json()
    pid = state["player"]["id"]
    bid = state["business"]["id"]
    assert Decimal(state["player"]["cash_balance"]) == Decimal("5000.00")

    # 5-7. Negotiate & purchase 5 Teddy Bears from supplier
    neg = client.post(
        "/api/v1/suppliers/negotiate",
        json={
            "player_id": pid,
            "business_id": bid,
            "supplier_id": "sup_pune_dist",
            "product_id": "teddy_bear",
            "quantity": 5,
            "offer_unit_price": 210,
        },
    )
    assert neg.status_code == 200
    buy_price = neg.json().get("agreed_unit_price") or neg.json().get("counter_unit_price")

    buy = client.post(
        "/api/v1/suppliers/buy",
        json={
            "player_id": pid,
            "business_id": bid,
            "supplier_id": "sup_pune_dist",
            "product_id": "teddy_bear",
            "quantity": 5,
            "agreed_unit_price": buy_price,
            "idempotency_key": f"buy-key-{lang}",
        },
    )
    assert buy.status_code == 200
    paid = Decimal(buy.json()["total_paid"])
    assert Decimal(buy.json()["cash_balance"]) == Decimal("5000.00") - paid

    # Duplicate payment guard
    dup = client.post(
        "/api/v1/suppliers/buy",
        json={
            "player_id": pid,
            "business_id": bid,
            "supplier_id": "sup_pune_dist",
            "product_id": "teddy_bear",
            "quantity": 5,
            "agreed_unit_price": buy_price,
            "idempotency_key": f"buy-key-{lang}",
        },
    )
    assert dup.status_code == 200 and dup.json()["duplicate"] is True

    # Negative inventory guard (economy engine 400 + schema cap 422)
    over = client.post(
        "/api/v1/customers/sell",
        json={
            "player_id": pid,
            "business_id": bid,
            "customer_id": "cust_aarav",
            "product_id": "teddy_bear",
            "quantity": 20,
            "agreed_unit_price": 400,
            "idempotency_key": f"over-{lang}",
        },
    )
    assert over.status_code == 400
    assert over.json()["detail"]["code"] == "insufficient_inventory"
    over_cap = client.post(
        "/api/v1/customers/sell",
        json={
            "player_id": pid,
            "business_id": bid,
            "customer_id": "cust_aarav",
            "product_id": "teddy_bear",
            "quantity": 99,
            "agreed_unit_price": 400,
            "idempotency_key": f"over-cap-{lang}",
        },
    )
    assert over_cap.status_code == 422

    # 8-13. Spawn AI customer, chat/negotiate
    spawn = client.post(f"/api/v1/customers/spawn?player_id={pid}&business_id={bid}")
    assert spawn.status_code == 200
    cust = spawn.json()

    chat = client.post(
        "/api/v1/customers/chat",
        json={
            "player_id": pid,
            "business_id": bid,
            "customer_id": cust["customer_id"],
            "product_id": "teddy_bear",
            "quantity": 1,
            "round_number": 1,
            "message": "I can offer ₹390",
            "explicit_offer_unit": 390,
            "customer_budget_unit": 450,
        },
    )
    assert chat.status_code == 200
    assert chat.json()["decision"] in {"accept", "counter"}
    assert chat.json()["ai_mode"] in {"mock_dev", "live_llm"}

    # 14-15. Execute 3 sales to complete missions and check P&L accuracy
    sale = client.post(
        "/api/v1/customers/sell",
        json={
            "player_id": pid,
            "business_id": bid,
            "customer_id": cust["customer_id"],
            "product_id": "teddy_bear",
            "quantity": 3,
            "agreed_unit_price": 400,
            "idempotency_key": f"sale-1-{lang}",
        },
    )
    assert sale.status_code == 200
    assert Decimal(sale.json()["revenue"]) == Decimal("1200.00")
    assert Decimal(sale.json()["net_profit"]) > Decimal("0.00")

    # 16-17. Claim completed stock & sales missions
    st2 = client.get(f"/api/v1/players/{pid}/state").json()
    buy_m = next(m for m in st2["missions"] if m["id"] == "m_buy_first_stock")
    assert buy_m["completed"] is True
    claim = client.post(
        "/api/v1/missions/claim",
        json={"player_id": pid, "business_id": bid, "mission_id": "m_buy_first_stock"},
    )
    assert claim.status_code == 200

    # Buy a productive 3D upgrade reward
    rew = client.post(
        "/api/v1/rewards/buy",
        json={"player_id": pid, "business_id": bid, "reward_id": "rew_display_shelf"},
    )
    assert rew.status_code == 200

    # 18-20. Reload player state — all progress persists!
    reloaded = client.get(f"/api/v1/players/{pid}/state").json()
    assert reloaded["player"]["language_code"] == lang
    assert "rew_display_shelf" in reloaded["owned_rewards"]
    assert Decimal(reloaded["finance"]["total_revenue"]) == Decimal("1200.00")
    assert len(reloaded["finance"]["transactions"]) >= 4

    # Parent PIN enforcement
    bad_pin = client.put(
        f"/api/v1/players/{pid}/parent-controls",
        json={"parent_pin": "0000", "max_daily_minutes": 60},
    )
    assert bad_pin.status_code == 403
    ok_pin = client.put(
        f"/api/v1/players/{pid}/parent-controls",
        json={"parent_pin": "2468", "max_daily_minutes": 60},
    )
    assert ok_pin.status_code == 200
