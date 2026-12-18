"""SITR (سِتْر) FastAPI application for Al Dhafra desert protection telemetry."""

from __future__ import annotations

import asyncio
import time
from typing import Any, Literal

import httpx
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

try:
    from backend import physics, presets, weather
except ImportError:
    import physics, presets, weather  # type: ignore

app = FastAPI(
    title="SITR (سِتْر) — Al Dhafra Desert Protection API",
    version="1.0.0",
    description="Bagnold sand-transport physics, porous palm-frond wake aerodynamics, and Ma Hawa AWG restoration telemetry.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


class SimulationRequest(BaseModel):
    lat: float = Field(default=23.9680, ge=22.0, le=26.5)
    lon: float = Field(default=53.3100, ge=51.0, le=56.5)
    corridor_bearing_deg: float = Field(default=72.0, ge=0.0, le=360.0)
    corridor_length_m: float = Field(default=5000.0, ge=100.0, le=25000.0)
    barrier_height_m: float = Field(default=1.5, ge=0.5, le=5.0)
    design_id: Literal["dense_weave", "cross_lattice", "spaced_vertical", "control"] = "cross_lattice"
    shamal_override: bool = False
    ma_hawa_enabled: bool = True
    scenario_id: str | None = "etihad_rail"


@app.get("/api/health")
async def health() -> dict[str, str]:
    return {
        "status": "ok",
        "service": "sitr-al-dhafra-api",
        "version": "1.0.0",
    }


@app.get("/api/presets")
async def get_presets() -> dict[str, object]:
    return {
        "scenarios": presets.SCENARIOS,
        "designs": presets.BARRIER_DESIGNS,
    }


_REGIONAL_CACHE: dict[bool, tuple[float, dict[str, Any]]] = {}
REGIONAL_CACHE_TTL_SEC = 300.0


@app.get("/api/regional-status")
async def get_regional_status(shamal_override: bool = False) -> dict[str, Any]:
    now = time.monotonic()
    cached = _REGIONAL_CACHE.get(shamal_override)
    if cached is not None and (now - cached[0]) < REGIONAL_CACHE_TTL_SEC:
        return cached[1]

    async with httpx.AsyncClient(timeout=httpx.Timeout(5.0, connect=3.5)) as client:
        corridor_tasks = [
            weather.fetch_weather(
                lat=float(scenario["lat"]),
                lon=float(scenario["lon"]),
                shamal_override=shamal_override,
                client=client,
            )
            for scenario in presets.SCENARIOS
        ]
        results = await asyncio.gather(
            *corridor_tasks,
            weather.fetch_wind_stations(shamal_override=shamal_override, client=client),
        )

    weather_results = results[:-1]
    wind_stations = results[-1]

    weather_by_id = {
        str(scenario["id"]): result
        for scenario, result in zip(presets.SCENARIOS, weather_results)
    }
    payload = physics.evaluate_regional_status(
        scenarios=presets.SCENARIOS,
        weather_by_id=weather_by_id,
        shamal_override=shamal_override,
    )
    payload["wind_stations"] = wind_stations
    _REGIONAL_CACHE[shamal_override] = (now, payload)
    return payload


@app.post("/api/simulate")
async def simulate(request: SimulationRequest) -> dict[str, object]:
    weather_bundle = await weather.fetch_weather(
        lat=request.lat,
        lon=request.lon,
        shamal_override=request.shamal_override,
    )
    return physics.run_simulation(
        lat=request.lat,
        lon=request.lon,
        corridor_bearing_deg=request.corridor_bearing_deg,
        corridor_length_m=request.corridor_length_m,
        barrier_height_m=request.barrier_height_m,
        design_id=request.design_id,
        weather_bundle=weather_bundle,
        ma_hawa_enabled=request.ma_hawa_enabled,
        scenario_id=request.scenario_id,
    )
