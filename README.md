# MY BUSINESS EMPIRE

**Start Small. Think Smart. Build Big.**

> *"Don't just play to become rich. Play to learn how to build something valuable."*

AI-Powered **3D Business Simulation & Financial Literacy Game** for children (ages 8–16), built with a **deterministic Decimal economy engine**, **multilingual support (English, Hindi, Marathi)**, **voice interaction (STT/TTS + captions)**, **parent/teacher controls**, and a **Unity 3D C# URP blueprint**.

## What Is Included & Playable Right Now

- **`backend/`** — Python FastAPI + SQLAlchemy (PostgreSQL/MySQL/SQLite) backend with:
  - Deterministic `Decimal` financial & economy engine (Revenue, COGS, Gross/Net Profit, Margin, Tax, Rent, Break-even, ROI, Compound Interest, Loan EMI, Depreciation, Opportunity Cost, Net Worth, Cash Flow).
  - Strict guards: no negative inventory, no duplicate payments (`idempotency_key`), no invalid discounts, no money creation by AI, supplier floor enforcement.
  - All 7 business levels, 20 business categories, 8 Toy Shop products, 5 suppliers, all 12 customer personalities with memory, missions, random business events, rewards (productive vs luxury), achievements, real estate preview, and 11 educational skills.
  - Env-driven LLM adapter (`gemini` / `openai`) + **transparent `mock_dev` rule-based mode** when no API key is set.
  - Child-safety filter + Parent PIN controls + zero voice recording retention.
  - Full `en`, `hi`, `mr` localization bundles with Indian rupee formatting (`₹1,00,000`).
- **`game-3d/`** — Immediately playable 3D WebGL game (local **Three.js**, zero CDN dependency) served directly by FastAPI at `/`:
  - Vibrant 3D virtual city with Toy Shop, Supplier Depot, Bank, Academy, Mall & Corporate towers, animated vehicles, trees, park fountain, day/sunset/night cycle, monsoon rain, and graphics quality toggle.
  - Walkable custom player avatar (WASD / Arrow keys / mobile touch joystick / tap-to-walk).
  - Unlockable 3D shop upgrades (Display Shelf, Delivery Bicycle, LED Glow Sign, Mascot Puppy).
  - AI Customer negotiation with push-to-talk **microphone voice (STT/TTS)**, captions, text fallback, and live profit preview calculator.
  - Supplier negotiation, Shop pricing manager, Financial P&L Dashboard with SVG chart & Transaction History, Missions & Random Events, Business Academy quizzes, 7-Level Roadmap, Real Estate preview, Parent Dashboard, and Settings.
- **`unity-client/`** — Ready-to-import Unity 3D (C# / URP / Android-first) scripts & `StreamingAssets/Localization/` JSONs synced with the backend contracts.

## Quick Start (Play in 1 Command)

```powershell
cd C:\Users\atish\.gemini\antigravity\scratch\my-business-empire\backend
python run.py
```

Open **`http://127.0.0.1:8000`** in Chrome or Edge (Chrome/Edge also support `en-IN`, `hi-IN`, and `mr-IN` Web Speech API voice input!).

API docs (Swagger UI): **`http://127.0.0.1:8000/docs`**

## Running Tests

```powershell
cd C:\Users\atish\.gemini\antigravity\scratch\my-business-empire\backend
python -m pytest -v
```

## Enabling Live AI Dialogue (Optional)

Copy `backend/.env.example` to `backend/.env` and set:

```env
LLM_PROVIDER=gemini   # or openai
LLM_MODEL=gemini-2.0-flash
LLM_API_KEY=your_api_key_here
```

Never place API keys inside `game-3d/` or `unity-client/`. Without an API key, the app explicitly displays **`Dev Dialogue Mode (Rule-Based)`** (`ai_mode: "mock_dev"`).
