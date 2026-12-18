"""Unit and integration tests for SITR Bagnold physics, wake aerodynamics, weather & API."""

from __future__ import annotations

import httpx
import pytest
from fastapi.testclient import TestClient

try:
    from backend import main, physics, presets, weather
except ImportError:
    import main, physics, presets, weather  # type: ignore


def test_bagnold_threshold_and_cubic_flux_scaling() -> None:
    u_t_dry = physics.compute_threshold_velocity(15.0)
    u_t_mid = physics.compute_threshold_velocity(45.0)
    u_t_humid = physics.compute_threshold_velocity(80.0)

    assert 5.5 <= u_t_dry < u_t_mid < u_t_humid <= 6.55

    # Strictly zero flux at or below threshold
    assert physics.compute_hourly_sand_flux(u_t_dry - 0.5, u_t_dry, 1.0) == 0.0
    assert physics.compute_hourly_sand_flux(u_t_dry, u_t_dry, 1.0) == 0.0

    # Cubic scaling with (u - u_t)^3 when u > u_t
    q_excess_2 = physics.compute_hourly_sand_flux(u_t_dry + 2.0, u_t_dry, 1.0)
    q_excess_4 = physics.compute_hourly_sand_flux(u_t_dry + 4.0, u_t_dry, 1.0)
    assert q_excess_2 > 0.0
    assert pytest.approx(q_excess_4 / q_excess_2, rel=1e-3) == 8.0


def test_perpendicular_wind_projection() -> None:
    # 90-degree incidence -> full wind component
    u_perp_90, inc_90 = physics.compute_perpendicular_wind(10.0, 360.0, 90.0)
    assert pytest.approx(inc_90, abs=1e-4) == 1.0
    assert pytest.approx(u_perp_90, abs=1e-2) == 10.0

    # Parallel wind -> zero perpendicular component and zero corridor-crossing flux
    u_perp_0, inc_0 = physics.compute_perpendicular_wind(14.0, 72.0, 72.0)
    assert pytest.approx(inc_0, abs=1e-4) == 0.0
    assert u_perp_0 == 0.0
    assert physics.compute_hourly_sand_flux(14.0, 5.5, inc_0) == 0.0


def test_cross_lattice_40_outperforms_dense_22_and_spaced_56_on_sheltered_zone() -> None:
    cache_weather = weather.load_offline_cache()
    results = {}
    for design_id in ("dense_weave", "cross_lattice", "spaced_vertical", "control"):
        results[design_id] = physics.run_simulation(
            lat=23.9680,
            lon=53.3100,
            corridor_bearing_deg=72.0,
            corridor_length_m=5000.0,
            barrier_height_m=1.5,
            design_id=design_id,
            weather_bundle=cache_weather,
            ma_hawa_enabled=True,
            scenario_id="etihad_rail",
        )

    cl_m = results["cross_lattice"]["kpis"]["sheltered_zone_m"]
    dw_m = results["dense_weave"]["kpis"]["sheltered_zone_m"]
    sv_m = results["spaced_vertical"]["kpis"]["sheltered_zone_m"]
    ct_m = results["control"]["kpis"]["sheltered_zone_m"]

    assert cl_m > dw_m > 0.0
    assert cl_m > sv_m > 0.0
    assert ct_m == 0.0

    # Cross-lattice should reach ~14H-15H sheltered leeward reach
    cl_h = results["cross_lattice"]["kpis"]["sheltered_zone_h"]
    assert 13.5 <= cl_h <= 15.5

    # Cross-lattice also achieves highest annual sand capture without self-burial degradation
    assert results["cross_lattice"]["kpis"]["sand_blocked_tonnes_yr"] > results["dense_weave"]["kpis"]["sand_blocked_tonnes_yr"]
    assert results["cross_lattice"]["kpis"]["sand_blocked_tonnes_yr"] > results["spaced_vertical"]["kpis"]["sand_blocked_tonnes_yr"]
    assert results["control"]["kpis"]["sand_blocked_tonnes_yr"] == 0.0


@pytest.mark.asyncio
async def test_shamal_override_injects_15ms_nw_storm_profile() -> None:
    shamal = await weather.fetch_weather(23.9680, 53.3100, shamal_override=True)
    assert shamal["source"] == "shamal_override"
    assert shamal["shamal_override"] is True
    assert len(shamal["hourly"]) == 24

    peak_speed = max(h["wind_speed_ms"] for h in shamal["hourly"])
    assert peak_speed >= 15.0

    # Confirm NW wind bearing (305-330 deg)
    assert all(310.0 <= h["wind_dir_deg"] <= 330.0 for h in shamal["hourly"])

    calm_sim = physics.run_simulation(
        lat=23.9680,
        lon=53.3100,
        corridor_bearing_deg=72.0,
        corridor_length_m=5000.0,
        barrier_height_m=1.5,
        design_id="cross_lattice",
        weather_bundle=weather.load_offline_cache(),
    )
    storm_sim = physics.run_simulation(
        lat=23.9680,
        lon=53.3100,
        corridor_bearing_deg=72.0,
        corridor_length_m=5000.0,
        barrier_height_m=1.5,
        design_id="cross_lattice",
        weather_bundle=shamal,
    )
    assert storm_sim["weather_meta"]["active_saltation_hours"] == 24
    assert storm_sim["weather_meta"]["daily_unmitigated_flux_kg_m"] > (
        calm_sim["weather_meta"]["daily_unmitigated_flux_kg_m"] * 5.0
    )


@pytest.mark.asyncio
async def test_offline_fallback_on_network_failure() -> None:
    def failing_handler(request: httpx.Request) -> httpx.Response:
        raise httpx.ConnectError("Simulated offline desert deployment", request=request)

    transport = httpx.MockTransport(failing_handler)
    async with httpx.AsyncClient(transport=transport) as mock_client:
        result = await weather.fetch_weather(
            lat=23.1285,
            lon=53.7850,
            shamal_override=False,
            client=mock_client,
        )

    assert result["source"] == "offline_cache"
    assert result["is_live"] is False
    assert len(result["hourly"]) == 24


def test_fastapi_endpoints() -> None:
    client = TestClient(main.app)

    health_resp = client.get("/api/health")
    assert health_resp.status_code == 200
    assert health_resp.json()["status"] == "ok"

    presets_resp = client.get("/api/presets")
    assert presets_resp.status_code == 200
    data = presets_resp.json()
    assert len(data["scenarios"]) == 4
    assert len(data["designs"]) == 4

    sim_resp = client.post(
        "/api/simulate",
        json={
            "lat": 23.9680,
            "lon": 53.3100,
            "corridor_bearing_deg": 72.0,
            "corridor_length_m": 5000.0,
            "barrier_height_m": 1.5,
            "design_id": "cross_lattice",
            "shamal_override": True,
            "ma_hawa_enabled": True,
            "scenario_id": "etihad_rail",
        },
    )
    assert sim_resp.status_code == 200
    sim = sim_resp.json()
    assert len(sim["downwind_profile"]) == 51
    assert sim["downwind_profile"][0]["x_h"] == -5.0
    assert sim["downwind_profile"][-1]["x_h"] == 20.0
    assert len(sim["hourly_forecast"]) == 24
    assert sim["ma_hawa"]["liters_per_day"] > 0.0
    assert sim["kpis"]["palm_waste_tonnes"] > 0.0
    assert sim["bom_spec"]["recommended_post_spacing_m"] == 2.0


def test_regional_status_endpoint_live_and_shamal() -> None:
    main._REGIONAL_CACHE.clear()
    client = TestClient(main.app)

    live_resp = client.get("/api/regional-status?shamal_override=false")
    assert live_resp.status_code == 200
    live_data = live_resp.json()
    assert live_data["shamal_override"] is False
    assert len(live_data["corridors"]) == 4
    assert live_data["summary"]["sector_status"] in {"NOMINAL", "ELEVATED", "SHAMAL ALERT"}
    for corridor in live_data["corridors"]:
        assert len(corridor["polyline"]) >= 2
        assert len(corridor["hourly"]) == 24
        assert corridor["peak_risk_level"] in {"LOW", "MODERATE", "HIGH", "CRITICAL"}

    shamal_resp = client.get("/api/regional-status?shamal_override=true")
    assert shamal_resp.status_code == 200
    shamal_data = shamal_resp.json()
    assert shamal_data["shamal_override"] is True
    assert shamal_data["summary"]["sector_status"] == "SHAMAL ALERT"
    assert shamal_data["summary"]["peak_wind_ms"] >= 15.0
    assert shamal_data["summary"]["active_threat_count"] == 4
    assert any(
        c["peak_risk_level"] in {"HIGH", "CRITICAL"} for c in shamal_data["corridors"]
    )
    assert live_data["data_source"] in {"LIVE_OPEN_METEO", "OFFLINE_CACHE"}
    assert shamal_data["data_source"] in {"LIVE_OPEN_METEO", "OFFLINE_CACHE"}

    # Verify 8-station regional wind grid in both live and shamal modes
    for payload in (live_data, shamal_data):
        stations = payload["wind_stations"]
        assert len(stations) == 8
        for st in stations:
            assert st["name"]
            assert 22.5 <= st["lat"] <= 24.5
            assert 51.0 <= st["lon"] <= 55.0
            assert len(st["wind_speed_ms"]) == 24
            assert len(st["wind_direction_deg"]) == 24


def test_simulate_arbitrary_custom_al_dhafra_coordinates() -> None:
    client = TestClient(main.app)
    resp = client.post(
        "/api/simulate",
        json={
            "lat": 23.642,
            "lon": 53.412,
            "corridor_bearing_deg": 72.0,
            "corridor_length_m": 2500.0,
            "barrier_height_m": 1.5,
            "design_id": "cross_lattice",
            "shamal_override": False,
            "ma_hawa_enabled": True,
            "scenario_id": None,
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["site"]["lat"] == pytest.approx(23.642, abs=1e-3)
    assert data["site"]["lon"] == pytest.approx(53.412, abs=1e-3)
    assert data["site"]["scenario_id"] is None
    assert len(data["hourly_forecast"]) == 24
    h0 = data["hourly_forecast"][0]
    assert h0["wind_speed_ms"] >= 0.0
    assert 0.0 <= h0["wind_dir_deg"] <= 360.0
    assert h0["wind_gusts_ms"] >= h0["wind_speed_ms"]
    assert h0["dust_ugm3"] >= 0.0


def test_bio_stabilization_physics_honest_awg_and_extended_telemetry() -> None:
    cache_weather = weather.load_offline_cache()
    assert cache_weather["data_source"] == "OFFLINE_CACHE"

    sim = physics.run_simulation(
        lat=23.9680,
        lon=53.3100,
        corridor_bearing_deg=72.0,
        corridor_length_m=5000.0,
        barrier_height_m=1.5,
        design_id="cross_lattice",
        weather_bundle=cache_weather,
        ma_hawa_enabled=True,
        scenario_id="etihad_rail",
    )

    assert sim["data_source"] == "OFFLINE_CACHE"
    bio = sim["bio_stabilization"]
    assert bio["daily_water_yield_l"] > 0.0
    assert bio["solar_charge_kwh"] > 0.0
    assert bio["native_saplings_sustained"] > 0
    assert bio["water_tanker_trips_avoided_yr"] > 0
    assert "GST" in bio["optimal_harvest_window"]
    assert len(bio["hourly_dust_ugm3"]) == 24
    assert len(bio["hourly_gusts_ms"]) == 24
    assert len(bio["hourly_awg_mode"]) == 24

    # Humid pre-dawn hour (04:00 -> RH=66% >= 45%) must actively harvest
    assert bio["hourly_awg_mode"][4] == "HARVESTING"
    assert bio["hourly_awg_yield_l"][4] > 0.0

    # Dry midday desert heat (13:00 -> RH=21% < 45%) must honestly report standby
    assert bio["hourly_awg_mode"][13] == "SOLAR CHARGING / STANDBY"
    assert bio["hourly_awg_yield_l"][13] == 0.0
    assert bio["hourly_solar_wm2"][13] > 500.0


def _make_uniform_weather(wind_ms: float, gust_ms: float, wind_dir_deg: float) -> dict:
    return {
        "source": "live",
        "data_source": "LIVE_OPEN_METEO",
        "is_live": True,
        "shamal_override": False,
        "hourly": [
            {
                "hour_index": h,
                "time_label": f"{h:02d}:00",
                "timestamp": f"2026-12-18T{h:02d}:00",
                "wind_speed_ms": wind_ms,
                "wind_gusts_ms": gust_ms,
                "wind_dir_deg": wind_dir_deg,
                "temperature_c": 29.0,
                "relative_humidity_pct": 38.0,
                "dew_point_c": 12.0,
                "shortwave_radiation_wm2": 500.0 if 7 <= h <= 17 else 0.0,
                "et0_mm": 0.25,
                "dust_ugm3": 75.0,
            }
            for h in range(24)
        ],
    }


def test_kpis_scale_dynamically_with_live_wind_and_alignment() -> None:
    calm_bundle = _make_uniform_weather(wind_ms=3.6, gust_ms=5.0, wind_dir_deg=342.0)
    windy_bundle = _make_uniform_weather(wind_ms=8.5, gust_ms=12.0, wind_dir_deg=342.0)
    parallel_bundle = _make_uniform_weather(wind_ms=8.5, gust_ms=12.0, wind_dir_deg=72.0)

    common = dict(
        lat=23.65,
        lon=53.50,
        corridor_bearing_deg=72.0,
        corridor_length_m=2600.0,
        barrier_height_m=1.6,
        design_id="cross_lattice",
        ma_hawa_enabled=True,
        scenario_id=None,
    )

    calm_sim = physics.run_simulation(weather_bundle=calm_bundle, **common)
    windy_sim = physics.run_simulation(weather_bundle=windy_bundle, **common)
    parallel_sim = physics.run_simulation(weather_bundle=parallel_bundle, **common)

    # Calm site stays non-zero, while windy site scales up markedly
    assert calm_sim["kpis"]["sand_blocked_tonnes_yr"] > 0.0
    assert windy_sim["kpis"]["sand_blocked_tonnes_yr"] > calm_sim["kpis"]["sand_blocked_tonnes_yr"] * 2.5
    assert windy_sim["kpis"]["cost_saved_aed"] > calm_sim["kpis"]["cost_saved_aed"] * 2.5
    assert windy_sim["kpis"]["co2_avoided_kg"] > calm_sim["kpis"]["co2_avoided_kg"]

    # Material quantities remain tied strictly to barrier geometry
    assert calm_sim["kpis"]["palm_waste_tonnes"] == windy_sim["kpis"]["palm_waste_tonnes"]
    assert calm_sim["kpis"]["equivalent_palms_pruned"] == windy_sim["kpis"]["equivalent_palms_pruned"]

    # Broadside perpendicular barrier outperforms parallel wind alignment
    assert windy_sim["kpis"]["capture_efficiency_pct"] > parallel_sim["kpis"]["capture_efficiency_pct"]
    assert windy_sim["kpis"]["sand_blocked_tonnes_yr"] > parallel_sim["kpis"]["sand_blocked_tonnes_yr"]
