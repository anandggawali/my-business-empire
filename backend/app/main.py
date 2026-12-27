"""FastAPI application entrypoint for MY BUSINESS EMPIRE."""

from __future__ import annotations

import json
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, Response
from fastapi.staticfiles import StaticFiles

from app.api.routes import router as api_router
from app.config import settings
from app.db.database import SessionLocal, init_db
from app.db.seed import seed_database


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    with SessionLocal() as db:
        seed_database(db)
    yield


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description="Deterministic business simulation engine + multilingual AI dialogue API for MY BUSINESS EMPIRE.",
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


@app.websocket("/ws/game/{player_id}")
async def game_websocket(websocket: WebSocket, player_id: str):
    """Lightweight real-time notification channel for live shop/city events."""
    await websocket.accept()
    await websocket.send_text(
        json.dumps(
            {
                "event": "connected",
                "player_id": player_id,
                "ai_mode": settings.ai_mode_label,
            }
        )
    )
    try:
        while True:
            msg = await websocket.receive_text()
            await websocket.send_text(json.dumps({"event": "ack", "echo": msg[:120]}))
    except WebSocketDisconnect:
        pass


@app.get("/favicon.ico", include_in_schema=False)
def favicon():
    return Response(status_code=204)


# Serve the playable 3D game at `/` (supports both /static/* and relative ./css, ./js paths)
_GAME_DIR = Path(__file__).resolve().parent.parent.parent / "game-3d"
if _GAME_DIR.exists():
    app.mount("/static", StaticFiles(directory=str(_GAME_DIR)), name="game-static")
    if (_GAME_DIR / "css").exists():
        app.mount("/css", StaticFiles(directory=str(_GAME_DIR / "css")), name="game-css")
    if (_GAME_DIR / "js").exists():
        app.mount("/js", StaticFiles(directory=str(_GAME_DIR / "js")), name="game-js")

    @app.get("/", include_in_schema=False)
    def serve_game_index():
        return FileResponse(str(_GAME_DIR / "index.html"))
