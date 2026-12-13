"""Async Open-Meteo weather client with serverless-safe offline fallback and Shamal override."""

from __future__ import annotations

import json
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

import httpx

OPEN_METEO_URL = "https://api.open-meteo.com/v1/forecast"
OFFLINE_CACHE_PATH = Path(__file__).resolve().parent / "data" / "offline_cache.json"

# Deterministic 24h NW Shamal storm gust profile peaking at 15.0 m/s
SHAMAL_WIND_SPEED_MS: list[float] = [
    9.2, 9.6, 10.1, 10.5, 11.0, 11.4,
    12.0, 12.6, 13.2, 13.8, 14.3, 14.7,
    15.0, 15.0, 14.8, 14.4, 13.7, 12.9,
    12.1, 11.3, 10.6, 9.9, 9.3, 8.8,
]
SHAMAL_WIND_DIR_DEG: list[float] = [
    314.0, 315.0, 315.0, 316.0, 316.0, 317.0,
    318.0, 318.0, 319.0, 320.0, 320.0, 321.0,
    322.0, 321.0, 320.0, 320.0, 319.0, 318.0,
    318.0, 317.0, 316.0, 316.0, 315.0, 315.0,
]
SHAMAL_TEMP_C: list[float] = [
    26.5, 26.0, 25.5, 25.1, 24.8, 24.6,
    25.4, 27.1, 29.0, 30.8, 32.4, 33.7,
    34.8, 35.3, 35.1, 34.4, 33.2, 31.8,
    30.4, 29.3, 28.4, 27.7, 27.1, 26.6,
]
SHAMAL_RH_PCT: list[float] = [
    28.0, 29.0, 30.0, 30.0, 31.0, 30.0,
    28.0, 26.0, 24.0, 22.0, 20.0, 19.0,
    18.0, 18.0, 19.0, 20.0, 21.0, 23.0,
    24.0, 25.0, 26.0, 27.0, 27.0, 28.0,
]


def load_offline_cache() -> dict[str, Any]:
    """Load 24h fallback Al Dhafra hourly meteorology from local JSON cache."""
    raw = json.loads(OFFLINE_CACHE_PATH.read_text(encoding="utf-8"))
    hourly = raw["hourly"]
    return {
        "source": "offline_cache",
        "is_live": False,
        "shamal_override": False,
        "hourly": _normalize_hourly_series(hourly),
    }


def build_shamal_override_profile() -> dict[str, Any]:
    """Generate a realistic 24h 15 m/s NW Shamal storm stress-test profile."""
    dubai_tz = timezone(timedelta(hours=4))
    today = datetime.now(dubai_tz).replace(hour=0, minute=0, second=0, microsecond=0)
    times = [(today + timedelta(hours=h)).strftime("%Y-%m-%dT%H:%M") for h in range(24)]
    hourly = [
        {
            "hour_index": h,
            "time_label": f"{h:02d}:00",
            "timestamp": times[h],
            "wind_speed_ms": SHAMAL_WIND_SPEED_MS[h],
            "wind_dir_deg": SHAMAL_WIND_DIR_DEG[h],
            "temperature_c": SHAMAL_TEMP_C[h],
            "relative_humidity_pct": SHAMAL_RH_PCT[h],
        }
        for h in range(24)
    ]
    return {
        "source": "shamal_override",
        "is_live": False,
        "shamal_override": True,
        "hourly": hourly,
    }


def _normalize_hourly_series(hourly_raw: dict[str, list[Any]]) -> list[dict[str, Any]]:
    """Normalize Open-Meteo or cached hourly arrays into 24 typed records."""
    times = hourly_raw.get("time", [])
    speeds = hourly_raw.get("wind_speed_10m", [])
    dirs = hourly_raw.get("wind_direction_10m", [])
    temps = hourly_raw.get("temperature_2m", [])
    rhs = hourly_raw.get("relative_humidity_2m", [])

    count = min(24, len(times), len(speeds), len(dirs), len(temps), len(rhs))
    if count < 24:
        raise ValueError(f"Incomplete hourly weather payload: expected 24 hours, got {count}")

    records: list[dict[str, Any]] = []
    for h in range(24):
        ts = str(times[h])
        time_label = ts[-5:] if len(ts) >= 5 else f"{h:02d}:00"
        records.append(
            {
                "hour_index": h,
                "time_label": time_label,
                "timestamp": ts,
                "wind_speed_ms": round(max(0.0, float(speeds[h])), 2),
                "wind_dir_deg": round(float(dirs[h]) % 360.0, 1),
                "temperature_c": round(float(temps[h]), 1),
                "relative_humidity_pct": round(max(0.0, min(100.0, float(rhs[h]))), 1),
            }
        )
    return records


async def fetch_weather(
    lat: float,
    lon: float,
    shamal_override: bool = False,
    client: httpx.AsyncClient | None = None,
) -> dict[str, Any]:
    """Fetch 24h live Open-Meteo telemetry (m/s), falling back cleanly to offline cache.

    When shamal_override=True, immediately injects the deterministic 15 m/s NW
    Shamal storm gust profile for worst-case sand-drift stress testing.
    """
    if shamal_override:
        return build_shamal_override_profile()

    params = {
        "latitude": round(lat, 4),
        "longitude": round(lon, 4),
        "hourly": "wind_speed_10m,wind_direction_10m,temperature_2m,relative_humidity_2m",
        "wind_speed_unit": "ms",  # Open-Meteo defaults to km/h without explicit ms
        "timezone": "Asia/Dubai",
        "forecast_days": 1,
    }

    owns_client = client is None
    http_client = client or httpx.AsyncClient(timeout=4.0)
    try:
        response = await http_client.get(OPEN_METEO_URL, params=params)
        response.raise_for_status()
        payload = response.json()
        hourly = _normalize_hourly_series(payload["hourly"])
        return {
            "source": "live",
            "is_live": True,
            "shamal_override": False,
            "hourly": hourly,
        }
    except (httpx.HTTPError, KeyError, ValueError, TypeError):
        return load_offline_cache()
    finally:
        if owns_client:
            await http_client.aclose()
