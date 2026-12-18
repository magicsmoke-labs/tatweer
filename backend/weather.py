"""Async Open-Meteo weather + air quality dust client with offline fallback and Shamal override."""

from __future__ import annotations

import asyncio
import json
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

import httpx

OPEN_METEO_URL = "https://api.open-meteo.com/v1/forecast"
OPEN_METEO_AIR_QUALITY_URL = "https://air-quality-api.open-meteo.com/v1/air-quality"
OFFLINE_CACHE_PATH = Path(__file__).resolve().parent / "data" / "offline_cache.json"

# 8 real Al Dhafra meteorological grid stations for spatial IDW wind field
AL_DHAFRA_WIND_STATIONS: list[dict[str, Any]] = [
    {"name": "Al Mirfa", "lat": 24.09, "lon": 53.49, "shamal_offset": 0.6, "dir_offset": -2.0},
    {"name": "Al Ruwais", "lat": 24.11, "lon": 52.73, "shamal_offset": 0.5, "dir_offset": 2.0},
    {"name": "Ghiyathi", "lat": 23.89, "lon": 52.81, "shamal_offset": 0.1, "dir_offset": 1.0},
    {"name": "Madinat Zayed", "lat": 23.65, "lon": 53.70, "shamal_offset": 0.0, "dir_offset": -1.0},
    {"name": "Habshan", "lat": 23.82, "lon": 53.63, "shamal_offset": 0.2, "dir_offset": 0.0},
    {"name": "Liwa Oasis", "lat": 23.13, "lon": 53.77, "shamal_offset": -0.5, "dir_offset": 4.0},
    {"name": "Asab", "lat": 23.43, "lon": 54.05, "shamal_offset": -0.3, "dir_offset": 3.0},
    {"name": "Al Sila", "lat": 24.06, "lon": 51.77, "shamal_offset": 0.8, "dir_offset": -4.0},
]

_POINT_WEATHER_CACHE: dict[tuple[float, float, bool], tuple[float, dict[str, Any]]] = {}
POINT_WEATHER_CACHE_TTL_SEC = 60.0

# Deterministic 24h NW Shamal storm gust profile peaking at 15.0 m/s
SHAMAL_WIND_SPEED_MS: list[float] = [
    9.2, 9.6, 10.1, 10.5, 11.0, 11.4,
    12.0, 12.6, 13.2, 13.8, 14.3, 14.7,
    15.0, 15.0, 14.8, 14.4, 13.7, 12.9,
    12.1, 11.3, 10.6, 9.9, 9.3, 8.8,
]
SHAMAL_WIND_GUSTS_MS: list[float] = [
    12.8, 13.4, 14.1, 14.7, 15.3, 15.9,
    16.8, 17.6, 18.4, 19.2, 19.8, 20.4,
    20.8, 20.8, 20.5, 19.9, 19.0, 17.9,
    16.8, 15.7, 14.8, 13.8, 13.0, 12.3,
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
SHAMAL_DEW_POINT_C: list[float] = [
    6.4, 6.5, 6.6, 6.3, 6.5, 5.9,
    5.6, 5.9, 6.2, 6.4, 6.3, 6.5,
    6.7, 7.1, 7.7, 7.9, 7.6, 8.0,
    7.6, 7.3, 7.2, 7.1, 6.6, 6.7,
]
SHAMAL_RADIATION_WM2: list[float] = [
    0.0, 0.0, 0.0, 0.0, 0.0, 0.0,
    45.0, 180.0, 330.0, 470.0, 565.0, 610.0,
    620.0, 595.0, 520.0, 415.0, 285.0, 135.0,
    25.0, 0.0, 0.0, 0.0, 0.0, 0.0,
]
SHAMAL_ET0_MM: list[float] = [
    0.09, 0.09, 0.09, 0.09, 0.10, 0.10,
    0.14, 0.22, 0.34, 0.45, 0.54, 0.60,
    0.63, 0.62, 0.57, 0.48, 0.38, 0.26,
    0.18, 0.14, 0.12, 0.11, 0.10, 0.09,
]
SHAMAL_DUST_UGM3: list[float] = [
    240.0, 250.0, 265.0, 280.0, 295.0, 310.0,
    335.0, 360.0, 390.0, 420.0, 445.0, 465.0,
    480.0, 480.0, 468.0, 448.0, 420.0, 385.0,
    348.0, 315.0, 290.0, 270.0, 252.0, 238.0,
]


def _safe_float(val: Any, fallback: float) -> float:
    try:
        if val is None:
            return fallback
        return float(val)
    except (TypeError, ValueError):
        return fallback


def _load_offline_raw_hourly() -> dict[str, list[Any]]:
    raw = json.loads(OFFLINE_CACHE_PATH.read_text(encoding="utf-8"))
    return raw["hourly"]


def load_offline_cache() -> dict[str, Any]:
    """Load 24h fallback Al Dhafra hourly meteorology + dust from local JSON cache."""
    hourly = _load_offline_raw_hourly()
    return {
        "source": "offline_cache",
        "data_source": "OFFLINE_CACHE",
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
            "wind_gusts_ms": SHAMAL_WIND_GUSTS_MS[h],
            "wind_dir_deg": SHAMAL_WIND_DIR_DEG[h],
            "temperature_c": SHAMAL_TEMP_C[h],
            "relative_humidity_pct": SHAMAL_RH_PCT[h],
            "dew_point_c": SHAMAL_DEW_POINT_C[h],
            "shortwave_radiation_wm2": SHAMAL_RADIATION_WM2[h],
            "et0_mm": SHAMAL_ET0_MM[h],
            "dust_ugm3": SHAMAL_DUST_UGM3[h],
        }
        for h in range(24)
    ]
    return {
        "source": "shamal_override",
        "data_source": "OFFLINE_CACHE",
        "is_live": False,
        "shamal_override": True,
        "hourly": hourly,
    }


def _normalize_hourly_series(
    hourly_raw: dict[str, list[Any]],
    dust_series: list[Any] | None = None,
) -> list[dict[str, Any]]:
    """Normalize Open-Meteo or cached hourly arrays into 24 typed records."""
    times = hourly_raw.get("time", [])
    speeds = hourly_raw.get("wind_speed_10m", [])
    dirs = hourly_raw.get("wind_direction_10m", [])
    temps = hourly_raw.get("temperature_2m", [])
    rhs = hourly_raw.get("relative_humidity_2m", [])

    count = min(24, len(times), len(speeds), len(dirs), len(temps), len(rhs))
    if count < 24:
        raise ValueError(f"Incomplete hourly weather payload: expected 24 hours, got {count}")

    fallback_raw = _load_offline_raw_hourly()
    gusts = hourly_raw.get("wind_gusts_10m") or fallback_raw.get("wind_gusts_10m", [])
    dew_points = hourly_raw.get("dew_point_2m") or fallback_raw.get("dew_point_2m", [])
    radiation = hourly_raw.get("shortwave_radiation") or fallback_raw.get("shortwave_radiation", [])
    et0 = hourly_raw.get("et0_fao_evapotranspiration") or fallback_raw.get("et0_fao_evapotranspiration", [])
    dust = dust_series or hourly_raw.get("dust") or fallback_raw.get("dust", [])

    records: list[dict[str, Any]] = []
    for h in range(24):
        ts = str(times[h])
        time_label = ts[-5:] if len(ts) >= 5 else f"{h:02d}:00"
        wind_ms = round(max(0.0, _safe_float(speeds[h], 4.5)), 2)
        gust_fallback = round(wind_ms * 1.4, 2)
        gust_ms = round(
            max(wind_ms, _safe_float(gusts[h] if h < len(gusts) else None, gust_fallback)),
            2,
        )
        temp_c = round(_safe_float(temps[h], 28.0), 1)
        rh_pct = round(max(0.0, min(100.0, _safe_float(rhs[h], 40.0))), 1)
        dew_fallback = round(temp_c - ((100.0 - rh_pct) / 5.0), 1)
        dew_c = round(
            _safe_float(dew_points[h] if h < len(dew_points) else None, dew_fallback),
            1,
        )
        rad_wm2 = round(
            max(0.0, _safe_float(radiation[h] if h < len(radiation) else None, 0.0)),
            1,
        )
        et0_mm = round(
            max(0.0, _safe_float(et0[h] if h < len(et0) else None, 0.15)),
            3,
        )
        dust_ugm3 = round(
            max(0.0, _safe_float(dust[h] if h < len(dust) else None, 60.0)),
            1,
        )

        records.append(
            {
                "hour_index": h,
                "time_label": time_label,
                "timestamp": ts,
                "wind_speed_ms": wind_ms,
                "wind_gusts_ms": gust_ms,
                "wind_dir_deg": round(_safe_float(dirs[h], 318.0) % 360.0, 1),
                "temperature_c": temp_c,
                "relative_humidity_pct": rh_pct,
                "dew_point_c": dew_c,
                "shortwave_radiation_wm2": rad_wm2,
                "et0_mm": et0_mm,
                "dust_ugm3": dust_ugm3,
            }
        )
    return records


async def fetch_weather(
    lat: float,
    lon: float,
    shamal_override: bool = False,
    client: httpx.AsyncClient | None = None,
) -> dict[str, Any]:
    """Fetch 24h live Open-Meteo meteorology + Air Quality dust, with offline fallback."""
    if shamal_override:
        return build_shamal_override_profile()

    cache_key = (round(lat, 2), round(lon, 2), shamal_override)
    now = time.monotonic()
    if client is None:
        cached = _POINT_WEATHER_CACHE.get(cache_key)
        if cached is not None and (now - cached[0]) < POINT_WEATHER_CACHE_TTL_SEC:
            return cached[1]

    forecast_params = {
        "latitude": round(lat, 4),
        "longitude": round(lon, 4),
        "hourly": (
            "wind_speed_10m,wind_direction_10m,wind_gusts_10m,"
            "temperature_2m,relative_humidity_2m,dew_point_2m,"
            "shortwave_radiation,et0_fao_evapotranspiration"
        ),
        "wind_speed_unit": "ms",
        "timezone": "Asia/Dubai",
        "forecast_days": 1,
    }
    air_quality_params = {
        "latitude": round(lat, 4),
        "longitude": round(lon, 4),
        "hourly": "dust",
        "timezone": "Asia/Dubai",
        "forecast_days": 1,
    }

    owns_client = client is None
    http_client = client or httpx.AsyncClient(timeout=httpx.Timeout(5.0, connect=3.5))
    try:
        forecast_res, aq_res = await asyncio.gather(
            http_client.get(OPEN_METEO_URL, params=forecast_params),
            http_client.get(OPEN_METEO_AIR_QUALITY_URL, params=air_quality_params),
            return_exceptions=True,
        )

        if isinstance(forecast_res, BaseException):
            return load_offline_cache()

        forecast_res.raise_for_status()
        forecast_payload = forecast_res.json()

        dust_series: list[Any] | None = None
        if not isinstance(aq_res, BaseException):
            try:
                aq_res.raise_for_status()
                aq_payload = aq_res.json()
                dust_series = aq_payload.get("hourly", {}).get("dust")
            except (httpx.HTTPError, KeyError, ValueError, TypeError):
                dust_series = None

        hourly = _normalize_hourly_series(forecast_payload["hourly"], dust_series)
        bundle = {
            "source": "live",
            "data_source": "LIVE_OPEN_METEO",
            "is_live": True,
            "shamal_override": False,
            "hourly": hourly,
        }
        if client is None:
            _POINT_WEATHER_CACHE[cache_key] = (now, bundle)
        return bundle
    except (httpx.HTTPError, KeyError, ValueError, TypeError):
        return load_offline_cache()
    finally:
        if owns_client:
            await http_client.aclose()


def load_offline_wind_stations() -> list[dict[str, Any]]:
    """Load fallback 8-station 24h wind arrays from offline_cache.json."""
    raw = json.loads(OFFLINE_CACHE_PATH.read_text(encoding="utf-8"))
    stations = raw.get("wind_stations")
    if isinstance(stations, list) and len(stations) == len(AL_DHAFRA_WIND_STATIONS):
        return stations
    return [
        {
            "name": s["name"],
            "lat": s["lat"],
            "lon": s["lon"],
            "wind_speed_ms": [5.0] * 24,
            "wind_direction_deg": [315.0] * 24,
        }
        for s in AL_DHAFRA_WIND_STATIONS
    ]


async def fetch_wind_stations(
    shamal_override: bool = False,
    client: httpx.AsyncClient | None = None,
) -> list[dict[str, Any]]:
    """Fetch 24h wind speed & direction for all 8 Al Dhafra stations in ONE batched request."""
    if shamal_override:
        return [
            {
                "name": st["name"],
                "lat": st["lat"],
                "lon": st["lon"],
                "wind_speed_ms": [
                    round(max(0.0, spd + float(st["shamal_offset"])), 2)
                    for spd in SHAMAL_WIND_SPEED_MS
                ],
                "wind_direction_deg": [
                    round((d + float(st["dir_offset"])) % 360.0, 1)
                    for d in SHAMAL_WIND_DIR_DEG
                ],
            }
            for st in AL_DHAFRA_WIND_STATIONS
        ]

    params = {
        "latitude": ",".join(str(s["lat"]) for s in AL_DHAFRA_WIND_STATIONS),
        "longitude": ",".join(str(s["lon"]) for s in AL_DHAFRA_WIND_STATIONS),
        "hourly": "wind_speed_10m,wind_direction_10m",
        "wind_speed_unit": "ms",
        "timezone": "Asia/Dubai",
        "forecast_days": 1,
    }

    owns_client = client is None
    http_client = client or httpx.AsyncClient(timeout=httpx.Timeout(5.0, connect=3.5))
    try:
        response = await http_client.get(OPEN_METEO_URL, params=params)
        response.raise_for_status()
        payload = response.json()
        if not isinstance(payload, list) or len(payload) != len(AL_DHAFRA_WIND_STATIONS):
            return load_offline_wind_stations()

        stations_out: list[dict[str, Any]] = []
        for meta, item in zip(AL_DHAFRA_WIND_STATIONS, payload):
            hourly = item.get("hourly", {})
            raw_speeds = hourly.get("wind_speed_10m", [])
            raw_dirs = hourly.get("wind_direction_10m", [])
            if len(raw_speeds) < 24 or len(raw_dirs) < 24:
                return load_offline_wind_stations()
            stations_out.append(
                {
                    "name": meta["name"],
                    "lat": meta["lat"],
                    "lon": meta["lon"],
                    "wind_speed_ms": [
                        round(max(0.0, _safe_float(raw_speeds[h], 4.5)), 2)
                        for h in range(24)
                    ],
                    "wind_direction_deg": [
                        round(_safe_float(raw_dirs[h], 315.0) % 360.0, 1)
                        for h in range(24)
                    ],
                }
            )
        return stations_out
    except (httpx.HTTPError, KeyError, ValueError, TypeError):
        return load_offline_wind_stations()
    finally:
        if owns_client:
            await http_client.aclose()
