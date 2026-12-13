# SITR (سِتْر) — AI-Powered Desert Protection Console for Al Dhafra

**Tatweer Hackathon · Track 1: Environment**

SITR (Arabic for *shield / protective screen*) is a full-stack aeolian engineering and GIS telemetry console designed for Al Dhafra, Abu Dhabi. It models circular desert infrastructure that repurposes annual date-palm pruning waste (*Arish / Jarid*) into aerodynamically tuned porous sand barriers paired with **Ma Hawa** solar atmospheric water generation (AWG) for permanent native shrub root-stabilization.

## Core Capabilities

- **Bagnold Sand-Transport Physics (`backend/physics.py`):**
  - Humidity-adjusted quartz-carbonate mobilization threshold ($u_t \approx 5.5\text{–}6.55\text{ m/s}$).
  - Corridor-normal wind vector projection ($u_\perp = u \cdot |\sin(\theta_{\text{wind}} - \theta_{\text{corridor}})|$).
  - Hourly cubic saltation flux scaling with $(u - u_t)^3$ when $u > u_t$.
- **2D Downwind Aerodynamic Wake Profile ($-5H$ to $+20H$):**
  - Compares `Dense Weave (~22%)`, `Cross-Lattice (~40% — Optimal)`, `Spaced Vertical (~56%)`, and `Unobstructed Control (100%)`.
  - Demonstrates why 40% porosity minimizes leeward turbulent kinetic energy (TKE), prevents rapid self-burial, and achieves sheltered leeward zones up to `~15H`.
- **Live & Stress-Test Weather Telemetry (`backend/weather.py`):**
  - Live 24h hourly wind speed (`m/s`), wind direction (`deg`), temperature (`°C`), and relative humidity (`%`) from Open-Meteo.
  - Serverless-safe offline fallback (`backend/data/offline_cache.json`).
  - Instant `15 m/s NW Shamal Gust` storm stress-test override.
- **Circular Economy & Ma Hawa AWG Restoration:**
  - Calculates annual sand blocked (`t/yr`), Al Dhafra date-palm waste repurposed (`t`), mechanical clearing cost & CO₂e avoided (`AED` / `kg`), and daily freshwater (`L/day`) needed from Ma Hawa AWG units to irrigate native *Ghaf*, *Arta*, and *Rimth* shrubs in the sheltered leeward zone.
- **SCADA / GIS Console (`frontend/`):**
  - Interactive MapLibre GL dark basemap with click-to-drop-pin anywhere in Al Dhafra, dynamic corridor overlay, and live wind-bearing vector HUD.
  - 1-click CSV / JSON Bill of Materials (`Export Site Spec`).

## Local Development

### Backend (FastAPI · Python 3.13)
```powershell
py -3.13 -m venv backend\.venv
backend\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
backend\.venv\Scripts\python.exe -m pytest -v
cd backend; .\.venv\Scripts\python.exe -m uvicorn main:app --reload --port 8000
```

### Frontend (React + TypeScript + Vite)
```powershell
cd frontend
npm install
npm run dev
```

## Deployment (Vercel Services)
Configured via root `vercel.json` using Vercel Services (`frontend/` Vite + `backend/` FastAPI `main:app` routed under `/api/:path*`).
