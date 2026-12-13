"""Al Dhafra site scenarios and date-palm frond barrier design presets."""

from __future__ import annotations

import math
from typing import Any


def build_corridor_polyline(
    lat: float,
    lon: float,
    bearing_deg: float,
    length_m: float,
    segments: int = 6,
) -> list[list[float]]:
    """Build a geodetically centered corridor polyline [[lon, lat], ...].

    Uses local spherical meters-per-degree conversion so the MapLibre GL
    corridor overlay matches the exact length and azimuth bearing.
    """
    half_len = max(100.0, float(length_m)) / 2.0
    bearing_rad = math.radians(bearing_deg)
    meters_per_deg_lat = 111_320.0
    meters_per_deg_lon = 111_320.0 * max(0.1, math.cos(math.radians(lat)))

    d_north = math.cos(bearing_rad)
    d_east = math.sin(bearing_rad)

    points: list[list[float]] = []
    for idx in range(segments + 1):
        frac = -1.0 + (2.0 * idx / segments)
        offset_m = frac * half_len
        p_lat = lat + (offset_m * d_north) / meters_per_deg_lat
        p_lon = lon + (offset_m * d_east) / meters_per_deg_lon
        points.append([round(p_lon, 6), round(p_lat, 6)])
    return points


SCENARIOS: list[dict[str, Any]] = [
    {
        "id": "etihad_rail",
        "name": "Etihad Rail Corridor (Habshan – Al Ruwais)",
        "short_name": "Etihad Rail (Habshan–Ruwais)",
        "category": "Freight Rail Shielding",
        "lat": 23.9680,
        "lon": 53.3100,
        "corridor_bearing_deg": 72.0,
        "default_length_m": 5000,
        "default_height_m": 1.5,
        "default_design": "cross_lattice",
        "polyline": build_corridor_polyline(23.9680, 53.3100, 72.0, 5000),
        "description": (
            "Heavy-haul sulphur and freight rail alignment crossing mobile "
            "barchanoid sand sheets between Habshan gas terminals and Al Ruwais port."
        ),
        "citation": (
            "Calibrated to Arabian Peninsula desert-rail sand drift mitigation "
            "literature (Saudi Dammam–Riyadh & Haramain rail benchmarks; Bruno et al., 2018)."
        ),
    },
    {
        "id": "liwa_oasis",
        "name": "Liwa Oasis Date Farms",
        "short_name": "Liwa Oasis Date Farms",
        "category": "Agricultural Perimeter",
        "lat": 23.1285,
        "lon": 53.7850,
        "corridor_bearing_deg": 75.0,
        "default_length_m": 1800,
        "default_height_m": 1.4,
        "default_design": "cross_lattice",
        "polyline": build_corridor_polyline(23.1285, 53.7850, 75.0, 1800),
        "description": (
            "Mezairaa–Arada date farm shelterbelt along the northern Rub' al Khali "
            "mega-dune crescent with zero-kilometer local frond pruning supply."
        ),
        "citation": (
            "Al Dhafra date plantations generate ~18 kg dry pruned fronds/palm/yr "
            "(Arish/Jarid), providing a circular local feedstock directly on site."
        ),
    },
    {
        "id": "e45_highway",
        "name": "E45 Madinat Zayed Highway",
        "short_name": "E45 Madinat Zayed Hwy",
        "category": "Roadway Drift Mitigation",
        "lat": 23.4250,
        "lon": 53.7420,
        "corridor_bearing_deg": 14.0,
        "default_length_m": 3200,
        "default_height_m": 1.5,
        "default_design": "cross_lattice",
        "polyline": build_corridor_polyline(23.4250, 53.7420, 14.0, 3200),
        "description": (
            "Primary north-south desert highway traversing transverse dune corridors "
            "between Madinat Zayed and Liwa with recurring NW Shamal drift encroachment."
        ),
        "citation": (
            "Mitigates recurring asphalt sand-sheet encroachment and diesel wheel-loader "
            "clearance operations across the E45 Madinat Zayed–Mezairaa sector."
        ),
    },
    {
        "id": "al_mirfa_coastal",
        "name": "Al Mirfa Coastal Buffer",
        "short_name": "Al Mirfa Coastal Buffer",
        "category": "High-Wind Coastal Corridor",
        "lat": 24.0880,
        "lon": 53.4850,
        "corridor_bearing_deg": 62.0,
        "default_length_m": 2400,
        "default_height_m": 1.6,
        "default_design": "cross_lattice",
        "polyline": build_corridor_polyline(24.0880, 53.4850, 62.0, 2400),
        "description": (
            "Exposed onshore coastal plain south of Al Mirfa facing direct marine NW "
            "Shamal gusts across utility, desalination, and E11 access corridors."
        ),
        "citation": (
            "High coastal relative humidity elevates Bagnold threshold cohesion while "
            "maximizing solar Ma Hawa AWG freshwater yield for leeward shrub stabilization."
        ),
    },
]


BARRIER_DESIGNS: list[dict[str, Any]] = [
    {
        "id": "dense_weave",
        "name": "Dense Weave",
        "porosity": 0.22,
        "porosity_label": "22%",
        "is_optimal": False,
        "post_spacing_m": 1.5,
        "frond_kg_per_m2": 16.5,
        "annual_capture_efficiency": 0.64,
        "maintenance_interval_months": 4,
        "tke_rating": "High (Recirculation Vortex)",
        "burial_risk": "High — Fast Self-Burial",
        "summary": (
            "Sharp immediate leeward drop (-82% at 1.5H) induces strong recirculation "
            "turbulence, rapid wind recovery, and fast self-burial at the fence plane."
        ),
    },
    {
        "id": "cross_lattice",
        "name": "Cross-Lattice",
        "porosity": 0.40,
        "porosity_label": "40%",
        "is_optimal": True,
        "post_spacing_m": 2.0,
        "frond_kg_per_m2": 12.8,
        "annual_capture_efficiency": 0.85,
        "maintenance_interval_months": 14,
        "tke_rating": "Lowest (Bleed-Stabilized)",
        "burial_risk": "Low — Stable Fore-Dune",
        "summary": (
            "Aerodynamic sweet spot (30–50% porosity): controlled bleed flow suppresses "
            "leeward vortices, minimizes TKE, and extends shelter up to ~15H."
        ),
    },
    {
        "id": "spaced_vertical",
        "name": "Spaced Vertical",
        "porosity": 0.56,
        "porosity_label": "56%",
        "is_optimal": False,
        "post_spacing_m": 2.5,
        "frond_kg_per_m2": 9.4,
        "annual_capture_efficiency": 0.51,
        "maintenance_interval_months": 18,
        "tke_rating": "Moderate (High Bleed Shear)",
        "burial_risk": "Low — Downwind Drift Leakage",
        "summary": (
            "Gentle velocity reduction allows high bleed flow through gaps, spreading "
            "sand accretion further downwind toward the protected corridor."
        ),
    },
    {
        "id": "control",
        "name": "Unobstructed Control",
        "porosity": 1.00,
        "porosity_label": "100%",
        "is_optimal": False,
        "post_spacing_m": 0.0,
        "frond_kg_per_m2": 0.0,
        "annual_capture_efficiency": 0.0,
        "maintenance_interval_months": 1,
        "tke_rating": "Open Desert Boundary Layer",
        "burial_risk": "Unmitigated Corridor Drift",
        "summary": (
            "Unobstructed open-desert baseline with zero velocity attenuation and "
            "unmitigated Bagnold saltation flux across the asset."
        ),
    },
]

SCENARIOS_BY_ID: dict[str, dict[str, Any]] = {s["id"]: s for s in SCENARIOS}
DESIGNS_BY_ID: dict[str, dict[str, Any]] = {d["id"]: d for d in BARRIER_DESIGNS}
