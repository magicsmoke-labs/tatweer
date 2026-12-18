import type {
  PresetsResponse,
  RegionalStatusResponse,
  SimulationRequest,
  SimulationResponse,
} from "../types/simulation";

export const API_BASE = import.meta.env.PROD ? "" : "http://localhost:8000";

export async function fetchPresets(): Promise<PresetsResponse> {
  const response = await fetch(`${API_BASE}/api/presets`);
  if (!response.ok) {
    throw new Error(`Failed to load presets (${response.status})`);
  }
  return response.json();
}

export async function fetchRegionalStatus(
  shamalOverride: boolean,
  signal?: AbortSignal
): Promise<RegionalStatusResponse> {
  const response = await fetch(
    `${API_BASE}/api/regional-status?shamal_override=${shamalOverride ? "true" : "false"}`,
    { signal }
  );
  if (!response.ok) {
    throw new Error(`Failed to load regional status (${response.status})`);
  }
  return response.json();
}

export async function simulateSite(
  payload: SimulationRequest,
  signal?: AbortSignal
): Promise<SimulationResponse> {
  const response = await fetch(`${API_BASE}/api/simulate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal,
  });
  if (!response.ok) {
    throw new Error(`Simulation request failed (${response.status})`);
  }
  return response.json();
}

export function buildCorridorPolyline(
  lat: number,
  lon: number,
  bearingDeg: number,
  lengthM: number,
  segments = 6
): [number, number][] {
  const halfLen = Math.max(100, lengthM) / 2;
  const rad = (bearingDeg * Math.PI) / 180;
  const mPerDegLat = 111320;
  const mPerDegLon = 111320 * Math.max(0.1, Math.cos((lat * Math.PI) / 180));
  const dNorth = Math.cos(rad);
  const dEast = Math.sin(rad);

  const pts: [number, number][] = [];
  for (let i = 0; i <= segments; i++) {
    const frac = -1 + (2 * i) / segments;
    const offset = frac * halfLen;
    pts.push([
      Number((lon + (offset * dEast) / mPerDegLon).toFixed(6)),
      Number((lat + (offset * dNorth) / mPerDegLat).toFixed(6)),
    ]);
  }
  return pts;
}

export function buildLeewardShelterPolygon(
  polyline: [number, number][],
  windDirDeg: number,
  shelteredZoneM: number
): [number, number][][] {
  if (polyline.length < 2 || shelteredZoneM <= 0) {
    return [];
  }
  // Visual leeward strip exaggerated slightly at regional zoom so engineers can read leeward side clearly
  const visualDepthM = Math.max(220, shelteredZoneM * 18);
  const downwindDeg = (windDirDeg + 180) % 360;
  const rad = (downwindDeg * Math.PI) / 180;
  const refLat = polyline[Math.floor(polyline.length / 2)][1];
  const mPerDegLat = 111320;
  const mPerDegLon = 111320 * Math.max(0.1, Math.cos((refLat * Math.PI) / 180));

  const dLat = (visualDepthM * Math.cos(rad)) / mPerDegLat;
  const dLon = (visualDepthM * Math.sin(rad)) / mPerDegLon;

  const leewardEdge: [number, number][] = [...polyline]
    .reverse()
    .map(([x, y]) => [Number((x + dLon).toFixed(6)), Number((y + dLat).toFixed(6))]);

  return [[...polyline, ...leewardEdge, polyline[0]]];
}

function triggerDownload(content: string, filename: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportSiteSpecCsv(
  sim: SimulationResponse,
  siteLabel: string
): void {
  const rows: [string, string | number][] = [
    ["Project", "SITR (Al Dhafra Desert Protection Console)"],
    ["Site / Scenario", siteLabel],
    ["Latitude (deg N)", sim.site.lat],
    ["Longitude (deg E)", sim.site.lon],
    ["Corridor Bearing (deg)", sim.site.corridor_bearing_deg],
    ["Corridor Length (m)", sim.site.corridor_length_m],
    ["Barrier Height (m)", sim.site.barrier_height_m],
    ["Barrier Design", `${sim.site.design_name} (${sim.site.porosity_pct}% Porosity)`],
    ["Recommended Post Spacing (m)", sim.bom_spec.recommended_post_spacing_m],
    ["Total Structural Posts (units)", sim.bom_spec.total_structural_posts],
    ["Lattice Panels Required (units)", sim.bom_spec.lattice_panels_count],
    ["Al Dhafra Palm-Frond Waste Repurposed (tonnes)", sim.kpis.palm_waste_tonnes],
    ["Frond Bundles (15 kg/bundle)", sim.bom_spec.frond_bundles_count],
    ["Equivalent Date Palms Pruned", sim.kpis.equivalent_palms_pruned],
    ["Sheltered Leeward Zone (m)", sim.kpis.sheltered_zone_m],
    ["Sheltered Leeward Reach (H multiples)", sim.kpis.sheltered_zone_h],
    ["Annual Sand Blocked (tonnes/yr)", sim.kpis.sand_blocked_tonnes_yr],
    ["Capture Efficiency (%)", sim.kpis.capture_efficiency_pct],
    ["Mechanical Clearing Cost Saved (AED/yr)", sim.kpis.cost_saved_aed],
    ["CO2e Avoided (kg/yr)", sim.kpis.co2_avoided_kg],
    ["Maintenance Inspection Interval (months)", sim.bom_spec.maintenance_interval_months],
    ["Weather Mode", sim.weather_meta.source],
    ["Peak Forecast Wind (m/s)", sim.weather_meta.peak_wind_ms],
    ["Mean Bagnold Threshold u_t (m/s)", sim.weather_meta.mean_threshold_ut_ms],
    ["Active Saltation Hours (h/24h)", sim.weather_meta.active_saltation_hours],
    ["Ma Hawa Restoration Enabled", sim.ma_hawa.enabled ? "Yes" : "No"],
    ["Ma Hawa Daily Freshwater Required (L/day)", sim.ma_hawa.liters_per_day],
    ["Native Desert Shrubs Irrigated (count)", sim.ma_hawa.native_shrubs_supported],
    ["Recommended Ma Hawa Solar AWG Units (1000 L/day)", sim.ma_hawa.recommended_awg_units],
    ["Native Stabilization Species", sim.ma_hawa.species_mix],
    [
      "Bio-Stabilization AWG Water Yield (L/day)",
      sim.bio_stabilization?.daily_water_yield_l ?? sim.ma_hawa.liters_per_day,
    ],
    [
      "Optimal Night Harvest Window",
      sim.bio_stabilization?.optimal_harvest_window ?? "—",
    ],
    [
      "Solar Bank Charge (kWh/day)",
      sim.bio_stabilization?.solar_charge_kwh ?? 0,
    ],
    [
      "Native Saplings Sustained (Live ET0)",
      sim.bio_stabilization?.native_saplings_sustained ?? 0,
    ],
    [
      "Water Tanker Trips Avoided (/yr)",
      sim.bio_stabilization?.water_tanker_trips_avoided_yr ?? 0,
    ],
  ];

  const csv = [
    "Parameter,Value",
    ...rows.map(([k, v]) => `"${k}","${String(v).replace(/"/g, '""')}"`),
  ].join("\n");

  const slug = (sim.site.scenario_id ?? "custom-al-dhafra").replace(/[^a-z0-9-_]/gi, "_");
  triggerDownload(csv, `sitr_site_spec_${slug}.csv`, "text/csv;charset=utf-8;");
}

export function exportSiteSpecJson(
  sim: SimulationResponse,
  siteLabel: string
): void {
  const spec = {
    project: "SITR (Al Dhafra Desert Protection Console)",
    exported_at_utc: new Date().toISOString(),
    site_label: siteLabel,
    site: sim.site,
    bill_of_materials: {
      corridor_length_m: sim.site.corridor_length_m,
      barrier_height_m: sim.site.barrier_height_m,
      palm_fronds_tonnes: sim.kpis.palm_waste_tonnes,
      recommended_post_spacing_m: sim.bom_spec.recommended_post_spacing_m,
      total_structural_posts: sim.bom_spec.total_structural_posts,
      lattice_panels_count: sim.bom_spec.lattice_panels_count,
      frond_bundles_15kg: sim.bom_spec.frond_bundles_count,
      ma_hawa_freshwater_l_day: sim.ma_hawa.liters_per_day,
      ma_hawa_awg_units: sim.ma_hawa.recommended_awg_units,
      native_shrubs_supported: sim.ma_hawa.native_shrubs_supported,
    },
    impact_kpis: sim.kpis,
    weather_summary: sim.weather_meta,
    ma_hawa_restoration: sim.ma_hawa,
  };
  const slug = (sim.site.scenario_id ?? "custom-al-dhafra").replace(/[^a-z0-9-_]/gi, "_");
  triggerDownload(
    JSON.stringify(spec, null, 2),
    `sitr_site_spec_${slug}.json`,
    "application/json;charset=utf-8;"
  );
}
