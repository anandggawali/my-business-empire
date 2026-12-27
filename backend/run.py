"""Convenience launcher for the MY BUSINESS EMPIRE backend & 3D game server."""

import socket

import uvicorn

from app.config import settings


def _get_lan_ip() -> str:
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(("8.8.8.8", 80))
            return s.getsockname()[0]
    except OSError:
        return "127.0.0.1"


if __name__ == "__main__":
    host = "0.0.0.0" if settings.host in {"127.0.0.1", "localhost"} else settings.host
    lan_ip = _get_lan_ip()
    print(f"Starting {settings.app_name}")
    print(f"  PC:    http://127.0.0.1:{settings.port}")
    if lan_ip != "127.0.0.1":
        print(f"  Phone: http://{lan_ip}:{settings.port}  (same Wi-Fi)")
    print(f"AI Mode: {settings.ai_mode_label} (provider={settings.llm_provider})")
    uvicorn.run("app.main:app", host=host, port=settings.port, reload=False)
