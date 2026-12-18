export type BarrierDesignId =
  | "dense_weave"
  | "cross_lattice"
  | "spaced_vertical"
  | "control";

export interface ScenarioPreset {
  id: string;
  name: string;
  short_name: string;
  category: string;
  lat: number;
  lon: number;
  corridor_bearing_deg: number;
  default_length_m: number;
  default_height_m: number;
  default_design: BarrierDesignId;
  polyline: [number, number][];
  description: string;
  citation: string;
}

export interface BarrierDesignPreset {
  id: BarrierDesignId;
  name: string;
  porosity: number;
  porosity_label: string;
  is_optimal: boolean;
  post_spacing_m: number;
  frond_kg_per_m2: number;
  annual_capture_efficiency: number;
  maintenance_interval_months: number;
  tke_rating: string;
  burial_risk: string;
  summary: string;
}

export interface PresetsResponse {
  scenarios: ScenarioPreset[];
  designs: BarrierDesignPreset[];
}

export interface SimulationRequest {
  lat: number;
  lon: number;
  corridor_bearing_deg: number;
  corridor_length_m: number;
  barrier_height_m: number;
  design_id: BarrierDesignId;
  shamal_override: boolean;
  ma_hawa_enabled: boolean;
  scenario_id: string | null;
}

export interface DownwindPoint {
  x_h: number;
  distance_m: number;
  selected_u_ratio: number;
  selected_deposition: number;
  dense_weave_u_ratio: number;
  cross_lattice_u_ratio: number;
  spaced_vertical_u_ratio: number;
  control_u_ratio: number;
  dense_weave_deposition: number;
  cross_lattice_deposition: number;
  spaced_vertical_deposition: number;
  control_deposition: number;
}

export type DataSourceFlag = "LIVE_OPEN_METEO" | "OFFLINE_CACHE";
export type AwgMode = "HARVESTING" | "SOLAR CHARGING / STANDBY";

export interface BioStabilizationData {
  daily_water_yield_l: number;
  optimal_harvest_window: string;
  current_awg_mode: AwgMode;
  solar_charge_kwh: number;
  native_saplings_sustained: number;
  water_tanker_trips_avoided_yr: number;
  sheltered_et0_reduction_pct: number;
  daily_et0_mm: number;
  deployed_awg_skids: number;
  hourly_awg_mode: AwgMode[];
  hourly_awg_yield_l: number[];
  hourly_dust_ugm3: number[];
  hourly_gusts_ms: number[];
  hourly_solar_wm2: number[];
  hourly_et0_mm: number[];
}

export interface HourlyForecastPoint {
  hour_index: number;
  time_label: string;
  timestamp: string;
  wind_speed_ms: number;
  wind_gusts_ms?: number;
  wind_dir_deg: number;
  u_perp_ms: number;
  threshold_ut_ms: number;
  temperature_c: number;
  relative_humidity_pct: number;
  dew_point_c?: number;
  shortwave_radiation_wm2?: number;
  et0_mm?: number;
  dust_ugm3?: number;
  awg_mode?: AwgMode;
  awg_yield_l_h?: number;
  exceeds_threshold: boolean;
  unmitigated_flux_kg_m_h: number;
  residual_flux_kg_m_h: number;
}

export interface SimulationResponse {
  data_source: DataSourceFlag;
  site: {
    lat: number;
    lon: number;
    corridor_bearing_deg: number;
    corridor_length_m: number;
    barrier_height_m: number;
    design_id: BarrierDesignId;
    design_name: string;
    porosity_pct: number;
    scenario_id: string | null;
    polyline: [number, number][];
  };
  weather_meta: {
    source: "live" | "offline_cache" | "shamal_override";
    is_live: boolean;
    shamal_override: boolean;
    mean_wind_ms: number;
    peak_wind_ms: number;
    prevailing_wind_dir_deg: number;
    mean_temp_c: number;
    mean_rh_pct: number;
    mean_threshold_ut_ms: number;
    active_saltation_hours: number;
    daily_unmitigated_flux_kg_m: number;
  };
  kpis: {
    sand_blocked_tonnes_yr: number;
    capture_efficiency_pct: number;
    palm_waste_tonnes: number;
    equivalent_palms_pruned: number;
    cost_saved_aed: number;
    co2_avoided_kg: number;
    sheltered_zone_m: number;
    sheltered_zone_h: number;
  };
  design_comparison_sheltered_h: Record<BarrierDesignId, number>;
  ma_hawa: {
    enabled: boolean;
    liters_per_day: number;
    native_shrubs_supported: number;
    recommended_awg_units: number;
    awg_unit_capacity_l_day: number;
    drip_rate_l_per_shrub_day: number;
    shrub_rows: number;
    species_mix: string;
    stabilization_months: number;
  };
  bio_stabilization?: BioStabilizationData;
  bom_spec: {
    recommended_post_spacing_m: number;
    total_structural_posts: number;
    lattice_panels_count: number;
    frond_bundles_count: number;
    maintenance_interval_months: number;
  };
  downwind_profile: DownwindPoint[];
  hourly_forecast: HourlyForecastPoint[];
}

export type RiskLevel = "LOW" | "MODERATE" | "HIGH" | "CRITICAL";
export type SectorStatus = "NOMINAL" | "ELEVATED" | "SHAMAL ALERT";

export interface RegionalCorridorHour {
  hour_index: number;
  time_label: string;
  wind_speed_ms: number;
  wind_gusts_ms?: number;
  wind_dir_deg: number;
  u_perp_ms: number;
  threshold_ut_ms: number;
  relative_humidity_pct?: number;
  dust_ugm3?: number;
  awg_mode?: AwgMode;
  perp_flux_kg_m_h: number;
  risk_level: RiskLevel;
}

export interface RegionalCorridorStatus {
  id: string;
  name: string;
  short_name: string;
  category: string;
  lat: number;
  lon: number;
  corridor_bearing_deg: number;
  default_length_m: number;
  default_height_m: number;
  polyline: [number, number][];
  peak_wind_ms: number;
  peak_flux_kg_m_h: number;
  peak_risk_level: RiskLevel;
  hourly: RegionalCorridorHour[];
}

export interface WindStationData {
  name: string;
  lat: number;
  lon: number;
  wind_speed_ms: number[];
  wind_direction_deg: number[];
}

export interface WindStationSample {
  name: string;
  lat: number;
  lon: number;
  wind_speed_ms: number;
  wind_direction_deg: number;
}

export interface RegionalStatusResponse {
  source: "live" | "offline_cache" | "shamal_override";
  data_source: DataSourceFlag;
  is_live: boolean;
  shamal_override: boolean;
  hours: string[];
  summary: {
    peak_wind_ms: number;
    active_threat_count: number;
    sector_status: SectorStatus;
    mean_threshold_ut_ms: number;
    prevailing_wind_dir_deg: number;
  };
  corridors: RegionalCorridorStatus[];
  wind_stations?: WindStationData[];
}
