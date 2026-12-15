"""Bagnold aeolian sand-transport physics, 2D wake aerodynamics, circular impact & Ma Hawa AWG."""

from __future__ import annotations

import math
from typing import Any

try:
    from backend.presets import DESIGNS_BY_ID, build_corridor_polyline
except ImportError:
    from presets import DESIGNS_BY_ID, build_corridor_polyline  # type: ignore

# Base fluid mobilization threshold at 10 m height for dry Al Dhafra quartz-carbonate sand (m/s)
DRY_THRESHOLD_VELOCITY_MS = 5.50
HUMIDITY_COHESION_COEFF = 0.0028
BAGNOLD_FLUX_COEFF = 0.12  # Calibrated to ~60-100 kg/(m*h) under 15 m/s Shamal storm

# Aerodynamic shelter criterion: u(x)/u0 <= 0.725 => >= 62% reduction in cubic sand-transport power
SHELTER_VELOCITY_RATIO_LIMIT = 0.725

# Prevailing Al Dhafra annual Shamal azimuth (deg) and baseline seasonal corridor sand flux (kg/m/yr)
PREVAILING_SHAMAL_DIR_DEG = 318.0
CLIMATOLOGY_FLUX_KG_M_YR = 4850.0

# Circular economy and UAE desert maintenance constants
CLEARING_COST_AED_PER_TONNE = 18.5
CLEARING_CO2_KG_PER_TONNE = 1.15
BIOMASS_DIVERSION_CO2_KG_PER_TONNE = 45.0
DRY_FROND_KG_PER_PALM_YR = 18.0

# Ma Hawa decentralized solar AWG unit capacity (L/day)
MA_HAWA_AWG_UNIT_L_DAY = 1000

# Two-scale wake model parameters calibrated to porous windbreak wind-tunnel data
# (Dong et al., 2007; Cornelis & Gabriels, 2005)
WAKE_PARAMS: dict[str, dict[str, float]] = {
    "dense_weave": {
        "delta_fence": 0.56,
        "lambda_up": 1.4,
        "lambda_1": 1.5,
        "delta_wake": 0.66,
        "s_peak": 2.2,
    },
    "cross_lattice": {
        "delta_fence": 0.42,
        "lambda_up": 1.6,
        "lambda_1": 3.0,
        "delta_wake": 0.60,
        "s_peak": 5.2,
    },
    "spaced_vertical": {
        "delta_fence": 0.26,
        "lambda_up": 1.5,
        "lambda_1": 2.5,
        "delta_wake": 0.38,
        "s_peak": 4.5,
    },
}


def compute_threshold_velocity(relative_humidity_pct: float) -> float:
    """Compute humidity-adjusted Bagnold mobilization threshold u_t (~5.5-6.55 m/s)."""
    rh_clamped = max(0.0, min(100.0, float(relative_humidity_pct)))
    moisture_excess = max(0.0, rh_clamped - 15.0)
    u_t = DRY_THRESHOLD_VELOCITY_MS * (1.0 + HUMIDITY_COHESION_COEFF * moisture_excess)
    return round(min(6.55, max(DRY_THRESHOLD_VELOCITY_MS, u_t)), 3)


def compute_perpendicular_wind(
    wind_speed_ms: float,
    wind_dir_deg: float,
    corridor_bearing_deg: float,
) -> tuple[float, float]:
    """Return (u_perp_ms, incidence_factor) against corridor azimuth bearing."""
    angle_diff_rad = math.radians(float(wind_dir_deg) - float(corridor_bearing_deg))
    incidence_factor = abs(math.sin(angle_diff_rad))
    u_perp = max(0.0, float(wind_speed_ms)) * incidence_factor
    return round(u_perp, 3), round(incidence_factor, 4)


def compute_hourly_sand_flux(
    wind_speed_ms: float,
    threshold_ut_ms: float,
    incidence_factor: float,
) -> float:
    """Compute Bagnold corridor-normal hourly sand flux (kg/m/h) scaling with (u - u_t)^3."""
    if wind_speed_ms <= threshold_ut_ms or incidence_factor <= 0.0:
        return 0.0
    excess = wind_speed_ms - threshold_ut_ms
    flux = BAGNOLD_FLUX_COEFF * (excess ** 3) * incidence_factor
    return round(flux, 3)


def evaluate_velocity_ratio(design_id: str, x_h: float) -> float:
    """Evaluate normalized wind velocity u(x)/u0 at dimensionless position x/H in [-5, +20]."""
    if design_id == "control" or design_id not in WAKE_PARAMS:
        return 1.0

    p = WAKE_PARAMS[design_id]
    if x_h < 0.0:
        ratio = 1.0 - p["delta_fence"] * math.exp(x_h / p["lambda_up"])
    else:
        near_wake = p["delta_fence"] * math.exp(-x_h / p["lambda_1"])
        far_wake = (
            p["delta_wake"]
            * (x_h / p["s_peak"])
            * math.exp(1.0 - (x_h / p["s_peak"]))
        )
        ratio = 1.0 - near_wake - far_wake

    return round(max(0.12, min(1.0, ratio)), 4)


def evaluate_sand_deposition(design_id: str, x_h: float) -> float:
    """Evaluate normalized sand-deposition intensity [0.0..1.0] at x/H in [-5, +20].

    - dense_weave (22%): tall sharp accumulation right on the barrier (-1H..+2H), rapid self-burial.
    - cross_lattice (40%): balanced capture ridge distributed cleanly around +2.5H..+4H without burial.
    - spaced_vertical (56%): low broad deposition smeared downwind (+2H..+14H).
    - control (100%): zero sand capture.
    """
    if design_id == "control":
        return 0.0
    if design_id == "dense_weave":
        fore = 0.42 * math.exp(-((x_h + 0.6) ** 2) / 0.85)
        lee = 0.86 * math.exp(-((x_h - 0.65) ** 2) / 1.65)
        return round(min(1.0, fore + lee), 4)
    if design_id == "cross_lattice":
        fore = 0.24 * math.exp(-((x_h + 1.0) ** 2) / 1.8)
        lee = 0.68 * math.exp(-((x_h - 3.0) ** 2) / 9.5)
        return round(min(1.0, fore + lee), 4)
    if design_id == "spaced_vertical":
        lee = 0.35 * math.exp(-((x_h - 5.5) ** 2) / 26.0)
        return round(min(1.0, lee if x_h > -1.5 else lee * 0.2), 4)
    return 0.0


def compute_sheltered_zone_h(design_id: str) -> float:
    """Compute leeward sheltered span in multiples of H where u(x)/u0 <= SHELTER_VELOCITY_RATIO_LIMIT."""
    if design_id == "control" or design_id not in WAKE_PARAMS:
        return 0.0

    step = 0.05
    sheltered_span = 0.0
    s = 0.0
    while s <= 20.0:
        if evaluate_velocity_ratio(design_id, s) <= SHELTER_VELOCITY_RATIO_LIMIT:
            sheltered_span += step
        s += step
    return round(sheltered_span, 2)


def compute_downwind_profiles(
    barrier_height_m: float,
    selected_design_id: str,
) -> tuple[list[dict[str, Any]], dict[str, float]]:
    """Generate 51-point (-5H to +20H, step 0.5H) velocity & sand-capture profiles for all designs."""
    selected = selected_design_id if selected_design_id in DESIGNS_BY_ID else "cross_lattice"

    sheltered_h_by_design = {
        design_id: compute_sheltered_zone_h(design_id)
        for design_id in ("dense_weave", "cross_lattice", "spaced_vertical", "control")
    }

    profile_points: list[dict[str, Any]] = []
    for i in range(51):
        x_h = round(-5.0 + 0.5 * i, 1)
        dist_m = round(x_h * barrier_height_m, 2)

        dw_u = evaluate_velocity_ratio("dense_weave", x_h)
        cl_u = evaluate_velocity_ratio("cross_lattice", x_h)
        sv_u = evaluate_velocity_ratio("spaced_vertical", x_h)
        ct_u = 1.0

        dw_d = evaluate_sand_deposition("dense_weave", x_h)
        cl_d = evaluate_sand_deposition("cross_lattice", x_h)
        sv_d = evaluate_sand_deposition("spaced_vertical", x_h)
        ct_d = 0.0

        u_map = {
            "dense_weave": dw_u,
            "cross_lattice": cl_u,
            "spaced_vertical": sv_u,
            "control": ct_u,
        }
        d_map = {
            "dense_weave": dw_d,
            "cross_lattice": cl_d,
            "spaced_vertical": sv_d,
            "control": ct_d,
        }

        profile_points.append(
            {
                "x_h": x_h,
                "distance_m": dist_m,
                "selected_u_ratio": u_map[selected],
                "selected_deposition": d_map[selected],
                "dense_weave_u_ratio": dw_u,
                "cross_lattice_u_ratio": cl_u,
                "spaced_vertical_u_ratio": sv_u,
                "control_u_ratio": ct_u,
                "dense_weave_deposition": dw_d,
                "cross_lattice_deposition": cl_d,
                "spaced_vertical_deposition": sv_d,
                "control_deposition": ct_d,
            }
        )

    return profile_points, sheltered_h_by_design


def compute_ma_hawa_restoration(
    corridor_length_m: float,
    sheltered_zone_m: float,
    mean_temp_c: float,
    mean_rh_pct: float,
    enabled: bool,
) -> dict[str, Any]:
    """Estimate Ma Hawa solar AWG daily freshwater needed to stabilize the leeward sheltered zone."""
    species_mix = "Prosopis cineraria (Ghaf), Calligonum comosum (Arta), Haloxylon salicornicum (Rimth)"
    if sheltered_zone_m <= 0.0:
        return {
            "enabled": enabled,
            "liters_per_day": 0.0,
            "native_shrubs_supported": 0,
            "recommended_awg_units": 0,
            "awg_unit_capacity_l_day": MA_HAWA_AWG_UNIT_L_DAY,
            "drip_rate_l_per_shrub_day": 0.0,
            "shrub_rows": 0,
            "species_mix": species_mix,
            "stabilization_months": 18,
        }

    # Staggered native shrub rows inside sheltered leeward corridor at 2.5 m longitudinal spacing
    shrub_rows = max(1, min(3, round(sheltered_zone_m / 7.5)))
    native_shrubs = round((corridor_length_m / 2.5) * shrub_rows)

    et_factor = 1.0 + 0.012 * max(0.0, mean_temp_c - 28.0) - 0.003 * max(0.0, mean_rh_pct - 40.0)
    et_factor = max(0.85, min(1.35, et_factor))
    drip_rate = round(2.1 * et_factor, 2)

    liters_per_day = round(native_shrubs * drip_rate, 1)
    awg_units = max(1, math.ceil(liters_per_day / MA_HAWA_AWG_UNIT_L_DAY))

    return {
        "enabled": enabled,
        "liters_per_day": liters_per_day,
        "native_shrubs_supported": native_shrubs,
        "recommended_awg_units": awg_units,
        "awg_unit_capacity_l_day": MA_HAWA_AWG_UNIT_L_DAY,
        "drip_rate_l_per_shrub_day": drip_rate,
        "shrub_rows": shrub_rows,
        "species_mix": species_mix,
        "stabilization_months": 18,
    }


def run_simulation(
    lat: float,
    lon: float,
    corridor_bearing_deg: float,
    corridor_length_m: float,
    barrier_height_m: float,
    design_id: str,
    weather_bundle: dict[str, Any],
    ma_hawa_enabled: bool = True,
    scenario_id: str | None = None,
) -> dict[str, Any]:
    """Run complete SITR Bagnold, 2D wake, circular economy & Ma Hawa restoration simulation."""
    design = DESIGNS_BY_ID.get(design_id, DESIGNS_BY_ID["cross_lattice"])
    active_design_id = design["id"]

    downwind_profile, sheltered_h_map = compute_downwind_profiles(
        barrier_height_m=barrier_height_m,
        selected_design_id=active_design_id,
    )
    sheltered_zone_h = sheltered_h_map[active_design_id]
    sheltered_zone_m = round(sheltered_zone_h * barrier_height_m, 1)

    # Hourly Bagnold transport across 24h forecast
    capture_eff = float(design["annual_capture_efficiency"])
    height_factor = min(1.30, (barrier_height_m / 1.5) ** 0.7)
    effective_trap = min(0.95, capture_eff * height_factor) if capture_eff > 0.0 else 0.0

    hourly_results: list[dict[str, Any]] = []
    daily_unmitigated_flux_kg_m = 0.0
    active_saltation_hours = 0

    raw_hours = weather_bundle["hourly"]
    for h in raw_hours:
        wind_speed = float(h["wind_speed_ms"])
        wind_dir = float(h["wind_dir_deg"])
        temp_c = float(h["temperature_c"])
        rh_pct = float(h["relative_humidity_pct"])

        u_t = compute_threshold_velocity(rh_pct)
        u_perp, incidence = compute_perpendicular_wind(wind_speed, wind_dir, corridor_bearing_deg)
        exceeds = wind_speed > u_t
        if exceeds:
            active_saltation_hours += 1

        unmitigated_flux = compute_hourly_sand_flux(wind_speed, u_t, incidence)
        residual_flux = round(unmitigated_flux * (1.0 - effective_trap), 3)
        daily_unmitigated_flux_kg_m += unmitigated_flux

        hourly_results.append(
            {
                "hour_index": h["hour_index"],
                "time_label": h["time_label"],
                "timestamp": h["timestamp"],
                "wind_speed_ms": round(wind_speed, 2),
                "wind_dir_deg": round(wind_dir, 1),
                "u_perp_ms": u_perp,
                "threshold_ut_ms": u_t,
                "temperature_c": temp_c,
                "relative_humidity_pct": rh_pct,
                "exceeds_threshold": exceeds,
                "unmitigated_flux_kg_m_h": unmitigated_flux,
                "residual_flux_kg_m_h": residual_flux,
            }
        )

    # Meteorological summary (circular mean wind direction)
    wind_speeds = [r["wind_speed_ms"] for r in hourly_results]
    mean_wind_ms = round(sum(wind_speeds) / len(wind_speeds), 2)
    peak_wind_ms = round(max(wind_speeds), 2)
    mean_temp_c = round(sum(r["temperature_c"] for r in hourly_results) / len(hourly_results), 1)
    mean_rh_pct = round(sum(r["relative_humidity_pct"] for r in hourly_results) / len(hourly_results), 1)
    mean_ut_ms = round(sum(r["threshold_ut_ms"] for r in hourly_results) / len(hourly_results), 2)

    sin_sum = sum(math.sin(math.radians(r["wind_dir_deg"])) * max(0.1, r["wind_speed_ms"]) for r in hourly_results)
    cos_sum = sum(math.cos(math.radians(r["wind_dir_deg"])) * max(0.1, r["wind_speed_ms"]) for r in hourly_results)
    prevailing_dir = round((math.degrees(math.atan2(sin_sum, cos_sum)) + 360.0) % 360.0, 1)

    # Annual sand-drift projection blending Al Dhafra seasonal Shamal climatology + synoptic regime
    clim_incidence = max(
        0.25,
        abs(math.sin(math.radians(PREVAILING_SHAMAL_DIR_DEG - corridor_bearing_deg))),
    )
    climatology_flux_kg_m_yr = CLIMATOLOGY_FLUX_KG_M_YR * clim_incidence

    if weather_bundle.get("shamal_override"):
        # Stress-test storm-year projection weighted toward severe Shamal event intensity
        annual_drift_kg_m = 0.45 * climatology_flux_kg_m_yr + 0.55 * (daily_unmitigated_flux_kg_m * 35.0)
    else:
        # Blend seasonal Shamal baseline with current synoptic drift so calm days retain annual engineering relevance
        synoptic_annual = daily_unmitigated_flux_kg_m * 115.0
        annual_drift_kg_m = max(climatology_flux_kg_m_yr * 0.85, 0.70 * climatology_flux_kg_m_yr + 0.30 * synoptic_annual)

    sand_blocked_tonnes_yr = round(
        (annual_drift_kg_m * corridor_length_m / 1000.0) * effective_trap,
        1,
    )

    # Circular economy metrics
    palm_waste_tonnes = round(
        (corridor_length_m * barrier_height_m * float(design["frond_kg_per_m2"])) / 1000.0,
        1,
    )
    equivalent_palms_pruned = round((palm_waste_tonnes * 1000.0) / DRY_FROND_KG_PER_PALM_YR)

    cost_saved_aed = round(sand_blocked_tonnes_yr * CLEARING_COST_AED_PER_TONNE, 0)
    co2_avoided_kg = round(
        sand_blocked_tonnes_yr * CLEARING_CO2_KG_PER_TONNE
        + palm_waste_tonnes * BIOMASS_DIVERSION_CO2_KG_PER_TONNE,
        0,
    )

    ma_hawa = compute_ma_hawa_restoration(
        corridor_length_m=corridor_length_m,
        sheltered_zone_m=sheltered_zone_m,
        mean_temp_c=mean_temp_c,
        mean_rh_pct=mean_rh_pct,
        enabled=ma_hawa_enabled,
    )

    post_spacing = float(design["post_spacing_m"])
    if post_spacing > 0.0:
        total_posts = math.ceil(corridor_length_m / post_spacing) + 1
        lattice_panels = math.ceil(corridor_length_m / post_spacing)
        frond_bundles = math.ceil((palm_waste_tonnes * 1000.0) / 15.0)
    else:
        total_posts = 0
        lattice_panels = 0
        frond_bundles = 0

    polyline = build_corridor_polyline(lat, lon, corridor_bearing_deg, corridor_length_m)

    return {
        "site": {
            "lat": round(lat, 5),
            "lon": round(lon, 5),
            "corridor_bearing_deg": round(corridor_bearing_deg, 1),
            "corridor_length_m": round(corridor_length_m, 1),
            "barrier_height_m": round(barrier_height_m, 2),
            "design_id": active_design_id,
            "design_name": design["name"],
            "porosity_pct": round(float(design["porosity"]) * 100.0, 0),
            "scenario_id": scenario_id,
            "polyline": polyline,
        },
        "weather_meta": {
            "source": weather_bundle["source"],
            "is_live": bool(weather_bundle["is_live"]),
            "shamal_override": bool(weather_bundle["shamal_override"]),
            "mean_wind_ms": mean_wind_ms,
            "peak_wind_ms": peak_wind_ms,
            "prevailing_wind_dir_deg": prevailing_dir,
            "mean_temp_c": mean_temp_c,
            "mean_rh_pct": mean_rh_pct,
            "mean_threshold_ut_ms": mean_ut_ms,
            "active_saltation_hours": active_saltation_hours,
            "daily_unmitigated_flux_kg_m": round(daily_unmitigated_flux_kg_m, 2),
        },
        "kpis": {
            "sand_blocked_tonnes_yr": sand_blocked_tonnes_yr,
            "capture_efficiency_pct": round(effective_trap * 100.0, 1),
            "palm_waste_tonnes": palm_waste_tonnes,
            "equivalent_palms_pruned": equivalent_palms_pruned,
            "cost_saved_aed": cost_saved_aed,
            "co2_avoided_kg": co2_avoided_kg,
            "sheltered_zone_m": sheltered_zone_m,
            "sheltered_zone_h": sheltered_zone_h,
        },
        "design_comparison_sheltered_h": sheltered_h_map,
        "ma_hawa": ma_hawa,
        "bom_spec": {
            "recommended_post_spacing_m": post_spacing,
            "total_structural_posts": total_posts,
            "lattice_panels_count": lattice_panels,
            "frond_bundles_count": frond_bundles,
            "maintenance_interval_months": int(design["maintenance_interval_months"]),
        },
        "downwind_profile": downwind_profile,
        "hourly_forecast": hourly_results,
    }


RISK_RANK: dict[str, int] = {
    "LOW": 0,
    "MODERATE": 1,
    "HIGH": 2,
    "CRITICAL": 3,
}

# Subtle spatial exposure offsets during simulated Shamal storms so Al Dhafra corridors
# reflect realistic coastal vs. inland basin wind gradients
SHAMAL_CORRIDOR_WIND_OFFSET_MS: dict[str, float] = {
    "al_mirfa_coastal": 0.6,
    "etihad_rail": 0.2,
    "e45_highway": 0.0,
    "liwa_oasis": -0.4,
}


def classify_flux_risk(
    wind_speed_ms: float,
    threshold_ut_ms: float,
    perp_flux_kg_m_h: float,
) -> str:
    """Classify hourly corridor sand-drift risk into LOW | MODERATE | HIGH | CRITICAL."""
    if perp_flux_kg_m_h >= 25.0 or (wind_speed_ms >= 12.5 and perp_flux_kg_m_h >= 12.0):
        return "CRITICAL"
    if perp_flux_kg_m_h >= 5.0 or wind_speed_ms >= threshold_ut_ms + 3.0:
        return "HIGH"
    if wind_speed_ms > threshold_ut_ms:
        return "MODERATE"
    return "LOW"


def evaluate_regional_status(
    scenarios: list[dict[str, Any]],
    weather_by_id: dict[str, dict[str, Any]],
    shamal_override: bool = False,
) -> dict[str, Any]:
    """Evaluate all 4 Al Dhafra corridors across the 24-hour forecast window."""
    corridors_out: list[dict[str, Any]] = []
    hours_labels: list[str] = [f"{h:02d}:00" for h in range(24)]

    regional_peak_wind = 0.0
    active_threat_count = 0
    any_critical = False
    all_ut: list[float] = []
    sin_sum = 0.0
    cos_sum = 0.0
    any_live = False
    resolved_source = "shamal_override" if shamal_override else "offline_cache"

    for scenario in scenarios:
        cid = str(scenario["id"])
        wb = weather_by_id[cid]
        if wb.get("is_live"):
            any_live = True
            resolved_source = "live"

        raw_hours = wb["hourly"]
        hours_labels = [str(h["time_label"]) for h in raw_hours]
        bearing = float(scenario["corridor_bearing_deg"])
        shamal_offset = SHAMAL_CORRIDOR_WIND_OFFSET_MS.get(cid, 0.0) if shamal_override else 0.0

        corridor_hourly: list[dict[str, Any]] = []
        peak_flux = 0.0
        peak_wind = 0.0
        peak_risk = "LOW"

        for h in raw_hours:
            wind_speed = round(max(0.0, float(h["wind_speed_ms"]) + shamal_offset), 2)
            wind_dir = round(float(h["wind_dir_deg"]) % 360.0, 1)
            rh_pct = float(h["relative_humidity_pct"])
            u_t = compute_threshold_velocity(rh_pct)
            u_perp, incidence = compute_perpendicular_wind(wind_speed, wind_dir, bearing)
            perp_flux = compute_hourly_sand_flux(wind_speed, u_t, incidence)
            risk = classify_flux_risk(wind_speed, u_t, perp_flux)

            all_ut.append(u_t)
            sin_sum += math.sin(math.radians(wind_dir)) * max(0.1, wind_speed)
            cos_sum += math.cos(math.radians(wind_dir)) * max(0.1, wind_speed)

            if wind_speed > peak_wind:
                peak_wind = wind_speed
            if wind_speed > regional_peak_wind:
                regional_peak_wind = wind_speed
            if perp_flux > peak_flux:
                peak_flux = perp_flux
            if RISK_RANK[risk] > RISK_RANK[peak_risk]:
                peak_risk = risk

            corridor_hourly.append(
                {
                    "hour_index": int(h["hour_index"]),
                    "time_label": str(h["time_label"]),
                    "wind_speed_ms": wind_speed,
                    "wind_dir_deg": wind_dir,
                    "u_perp_ms": u_perp,
                    "threshold_ut_ms": u_t,
                    "perp_flux_kg_m_h": perp_flux,
                    "risk_level": risk,
                }
            )

        if RISK_RANK[peak_risk] >= RISK_RANK["MODERATE"]:
            active_threat_count += 1
        if peak_risk == "CRITICAL":
            any_critical = True

        corridors_out.append(
            {
                "id": cid,
                "name": scenario["name"],
                "short_name": scenario["short_name"],
                "category": scenario["category"],
                "lat": scenario["lat"],
                "lon": scenario["lon"],
                "corridor_bearing_deg": bearing,
                "default_length_m": scenario["default_length_m"],
                "default_height_m": scenario["default_height_m"],
                "polyline": scenario["polyline"],
                "peak_wind_ms": round(peak_wind, 2),
                "peak_flux_kg_m_h": round(peak_flux, 3),
                "peak_risk_level": peak_risk,
                "hourly": corridor_hourly,
            }
        )

    if shamal_override or regional_peak_wind >= 11.5 or any_critical:
        sector_status = "SHAMAL ALERT"
    elif active_threat_count >= 1:
        sector_status = "ELEVATED"
    else:
        sector_status = "NOMINAL"

    mean_ut = round(sum(all_ut) / len(all_ut), 2) if all_ut else DRY_THRESHOLD_VELOCITY_MS
    prevailing_dir = round((math.degrees(math.atan2(sin_sum, cos_sum)) + 360.0) % 360.0, 1)

    return {
        "source": resolved_source,
        "is_live": any_live and not shamal_override,
        "shamal_override": shamal_override,
        "hours": hours_labels,
        "summary": {
            "peak_wind_ms": round(regional_peak_wind, 2),
            "active_threat_count": active_threat_count,
            "sector_status": sector_status,
            "mean_threshold_ut_ms": mean_ut,
            "prevailing_wind_dir_deg": prevailing_dir,
        },
        "corridors": corridors_out,
    }
