"""FastAPI application entrypoint for MY BUSINESS EMPIRE.

Includes a child-safe 3–4 player WebSocket room manager for real-time shop competitions.
No unrestricted stranger text chat is permitted — only structured game state sync.
"""

from __future__ import annotations

import json
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, Response
from fastapi.staticfiles import StaticFiles

from app.api.routes import router as api_router
from app.config import settings
from app.db.database import SessionLocal, init_db
from app.db.seed import seed_database


class MultiplayerRoomManager:
    """Manages up to 4 concurrent players per competition room."""

    def __init__(self, max_players_per_room: int = 4) -> None:
        self.max_players = max_players_per_room
        self.rooms: dict[str, dict[str, dict[str, Any]]] = {}

    async def connect(self, room_code: str, player_id: str, ws: WebSocket) -> bool:
        code = room_code.upper()[:8]
        room = self.rooms.setdefault(code, {})
        if player_id not in room and len(room) >= self.max_players:
            await ws.accept()
            await ws.send_text(json.dumps({"event": "room_full", "max_players": self.max_players}))
            await ws.close(code=1008)
            return False
        await ws.accept()
        room[player_id] = {
            "ws": ws,
            "state": {
                "id": player_id,
                "name": "Player",
                "shop_name": "Toy Shop",
                "color": "#ff6b35",
                "x": 0.0,
                "z": 2.2,
                "rot": 0.0,
                "daily_sales": 0.0,
                "net_worth": 5000.0,
                "trophies": 0,
                "stage": 1,
            },
        }
        await self.broadcast(code)
        return True

    def disconnect(self, room_code: str, player_id: str) -> None:
        code = room_code.upper()[:8]
        room = self.rooms.get(code)
        if room and player_id in room:
            del room[player_id]
            if not room:
                del self.rooms[code]

    async def update_state(self, room_code: str, player_id: str, incoming: dict[str, Any]) -> None:
        code = room_code.upper()[:8]
        entry = self.rooms.get(code, {}).get(player_id)
        if not entry:
            return
        st = entry["state"]
        # Whitelist numeric/short fields only — prevents unsafe chat injection
        for num_field in ("x", "z", "rot", "daily_sales", "net_worth"):
            if num_field in incoming:
                try:
                    st[num_field] = round(float(incoming[num_field]), 2)
                except (TypeError, ValueError):
                    pass
        for int_field in ("trophies", "stage"):
            if int_field in incoming:
                try:
                    st[int_field] = max(0, int(incoming[int_field]))
                except (TypeError, ValueError):
                    pass
        if isinstance(incoming.get("name"), str):
            st["name"] = incoming["name"].strip()[:24]
        if isinstance(incoming.get("shop_name"), str):
            st["shop_name"] = incoming["shop_name"].strip()[:32]
        if isinstance(incoming.get("color"), str) and incoming["color"].startswith("#"):
            st["color"] = incoming["color"][:9]
        await self.broadcast(code)

    async def broadcast(self, room_code: str) -> None:
        code = room_code.upper()[:8]
        room = self.rooms.get(code, {})
        players = sorted(
            [e["state"] for e in room.values()],
            key=lambda p: (p["daily_sales"], p["net_worth"]),
            reverse=True,
        )
        king_id = players[0]["id"] if players and players[0]["daily_sales"] > 0 else None
        payload = json.dumps(
            {
                "event": "room_state",
                "room_code": code,
                "max_players": self.max_players,
                "king_id": king_id,
                "players": players,
            }
        )
        stale: list[str] = []
        for pid, entry in list(room.items()):
            try:
                await entry["ws"].send_text(payload)
            except Exception:
                stale.append(pid)
        for pid in stale:
            self.disconnect(code, pid)


room_manager = MultiplayerRoomManager(max_players_per_room=4)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    with SessionLocal() as db:
        seed_database(db)
    yield


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description="Deterministic business simulation engine + multilingual AI dialogue + 4-player competition API.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins + ["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router)


@app.get("/api/v1/rooms/{room_code}")
def get_room_info(room_code: str):
    code = room_code.upper()[:8]
    room = room_manager.rooms.get(code, {})
    return {
        "room_code": code,
        "player_count": len(room),
        "max_players": room_manager.max_players,
        "players": [e["state"] for e in room.values()],
    }


@app.websocket("/ws/game/{player_id}")
async def game_websocket(websocket: WebSocket, player_id: str):
    await websocket.accept()
    await websocket.send_text(
        json.dumps({"event": "connected", "player_id": player_id, "ai_mode": settings.ai_mode_label})
    )
    try:
        while True:
            msg = await websocket.receive_text()
            await websocket.send_text(json.dumps({"event": "ack", "echo": msg[:120]}))
    except WebSocketDisconnect:
        pass


@app.websocket("/ws/room/{room_code}/{player_id}")
async def multiplayer_room_ws(websocket: WebSocket, room_code: str, player_id: str):
    """Real-time 3–4 player open-world & shop competition sync (safe structured data only)."""
    joined = await room_manager.connect(room_code, player_id, websocket)
    if not joined:
        return
    try:
        while True:
            raw = await websocket.receive_text()
            data = json.loads(raw)
            if isinstance(data, dict):
                await room_manager.update_state(room_code, player_id, data)
    except WebSocketDisconnect:
        room_manager.disconnect(room_code, player_id)
        await room_manager.broadcast(room_code)
    except Exception:
        room_manager.disconnect(room_code, player_id)
        await room_manager.broadcast(room_code)


@app.get("/favicon.ico", include_in_schema=False)
def favicon():
    return Response(status_code=204)


# Serve the playable 3D game at `/` (supports both /static/* and relative ./css, ./js paths)
_GAME_DIR = Path(__file__).resolve().parent.parent.parent / "game-3d"
if _GAME_DIR.exists():
    app.mount("/static", StaticFiles(directory=str(_GAME_DIR)), name="game-static")
    for sub in ("css", "js", "assets"):
        if (_GAME_DIR / sub).exists():
            app.mount(f"/{sub}", StaticFiles(directory=str(_GAME_DIR / sub)), name=f"game-{sub}")

    @app.get("/", include_in_schema=False)
    def serve_game_index():
        return FileResponse(str(_GAME_DIR / "index.html"))
