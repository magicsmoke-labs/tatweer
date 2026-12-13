import React from "react";
import type {
  BarrierDesignId,
  BarrierDesignPreset,
  ScenarioPreset,
  SimulationResponse,
} from "../types/simulation";
import { AlDhafraMap } from "./AlDhafraMap";

interface ControlPanelProps {
  scenarios: ScenarioPreset[];
  designs: BarrierDesignPreset[];
  activeScenarioId: string | null;
  lat: number;
  lon: number;
  corridorBearingDeg: number;
  corridorLengthM: number;
  barrierHeightM: number;
  designId: BarrierDesignId;
  shamalOverride: boolean;
  maHawaEnabled: boolean;
  flyTrigger: number;
  simulation: SimulationResponse | null;
  onSelectScenario: (scenario: ScenarioPreset) => void;
  onSelectCustomLocation: (lat: number, lon: number) => void;
  onToggleShamal: (enabled: boolean) => void;
  onSelectDesign: (designId: BarrierDesignId) => void;
  onChangeCorridorLength: (lengthM: number) => void;
  onChangeBarrierHeight: (heightM: number) => void;
  onChangeBearing: (bearingDeg: number) => void;
  onToggleMaHawa: (enabled: boolean) => void;
}

export const ControlPanel: React.FC<ControlPanelProps> = ({
  scenarios,
  designs,
  activeScenarioId,
  lat,
  lon,
  corridorBearingDeg,
  corridorLengthM,
  barrierHeightM,
  designId,
  shamalOverride,
  maHawaEnabled,
  flyTrigger,
  simulation,
  onSelectScenario,
  onSelectCustomLocation,
  onToggleShamal,
  onSelectDesign,
  onChangeCorridorLength,
  onChangeBarrierHeight,
  onChangeBearing,
  onToggleMaHawa,
}) => {
  const activeScenario = scenarios.find((s) => s.id === activeScenarioId) ?? null;
  const selectableDesigns = designs.filter((d) => d.id !== "control");
  const activeDesign = designs.find((d) => d.id === designId) ?? null;

  const windDirDeg = simulation?.weather_meta.prevailing_wind_dir_deg ?? 318;
  const peakWindMs = simulation?.weather_meta.peak_wind_ms ?? 7.8;
  const thresholdUtMs = simulation?.weather_meta.mean_threshold_ut_ms ?? 5.9;
  const shelteredZoneM = simulation?.kpis.sheltered_zone_m ?? 22.0;

  return (
    <aside className="flex flex-col border-r border-[#22262E] bg-[#111317]">
      {/* Section 1: MapLibre Dark Viewport */}
      <AlDhafraMap
        lat={lat}
        lon={lon}
        corridorBearingDeg={corridorBearingDeg}
        corridorLengthM={corridorLengthM}
        shelteredZoneM={shelteredZoneM}
        windDirDeg={windDirDeg}
        windSpeedMs={peakWindMs}
        thresholdUtMs={thresholdUtMs}
        flyTrigger={flyTrigger}
        onSelectLocation={onSelectCustomLocation}
      />

      {/* Active Site Context Strip */}
      <div className="border-b border-[#22262E] bg-[#0D0F13] px-4 py-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#F3F4F6]">
            {activeScenario ? activeScenario.name : "Custom Al Dhafra Corridor"}
          </span>
          <span className="text-[10px] uppercase tracking-wider text-[#10B981] tabular-mono">
            {activeScenario ? activeScenario.category : "PIN DROP"}
          </span>
        </div>
        <p className="mt-1 text-[11px] leading-relaxed text-[#8B949E]">
          {activeScenario
            ? activeScenario.citation
            : "User-selected Al Dhafra coordinate. Adjust corridor bearing and barrier geometry below to evaluate local Bagnold drift exposure."}
        </p>
      </div>

      {/* Section 2: 4 Al Dhafra Quick Scenarios */}
      <section className="border-b border-[#22262E] px-4 py-3">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[#8B949E]">
            Al Dhafra Quick Scenarios
          </h2>
          <span className="text-[10px] text-[#6E7681] tabular-mono">
            4 CORRIDORS
          </span>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {scenarios.map((scenario) => {
            const isActive = activeScenarioId === scenario.id;
            return (
              <button
                key={scenario.id}
                type="button"
                onClick={() => onSelectScenario(scenario)}
                data-testid={`scenario-${scenario.id}`}
                className={`rounded-sm border px-2.5 py-2 text-left transition-colors ${
                  isActive
                    ? "border-[#10B981] bg-[#10B981]/10 text-[#F3F4F6]"
                    : "border-[#22262E] bg-[#0A0B0D] text-[#8B949E] hover:border-[#3A414E] hover:text-[#F3F4F6]"
                }`}
              >
                <div className="text-[11px] font-medium leading-snug text-[#F3F4F6]">
                  {scenario.short_name}
                </div>
                <div className="mt-0.5 flex items-center justify-between text-[10px] text-[#8B949E] tabular-mono">
                  <span>{scenario.default_length_m.toLocaleString()}m</span>
                  <span>BRG {String(Math.round(scenario.corridor_bearing_deg)).padStart(3, "0")}°</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Section 3: Weather Mode Toggle */}
      <section className="border-b border-[#22262E] px-4 py-3">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[#8B949E]">
            Meteorological Regime
          </h2>
          <span className="text-[10px] text-[#8B949E] tabular-mono">
            {simulation
              ? `${simulation.weather_meta.mean_temp_c.toFixed(1)}°C · ${simulation.weather_meta.mean_rh_pct.toFixed(0)}% RH`
              : "24H HORIZON"}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => onToggleShamal(false)}
            data-testid="weather-live-btn"
            className={`rounded-sm border px-2.5 py-2 text-[11px] font-medium transition-colors ${
              !shamalOverride
                ? "border-[#10B981] bg-[#10B981]/10 text-[#F3F4F6]"
                : "border-[#22262E] bg-[#0A0B0D] text-[#8B949E] hover:text-[#F3F4F6]"
            }`}
          >
            Live Al Dhafra
          </button>
          <button
            type="button"
            onClick={() => onToggleShamal(true)}
            data-testid="weather-shamal-btn"
            className={`rounded-sm border px-2.5 py-2 text-[11px] font-medium transition-colors ${
              shamalOverride
                ? "border-[#F59E0B] bg-[#F59E0B]/15 text-[#F59E0B]"
                : "border-[#22262E] bg-[#0A0B0D] text-[#8B949E] hover:border-[#F59E0B]/50 hover:text-[#F59E0B]"
            }`}
          >
            Simulate 15 m/s NW Shamal Gust
          </button>
        </div>
      </section>

      {/* Section 4: Barrier Design Selector + Geometry Sliders */}
      <section className="border-b border-[#22262E] px-4 py-3">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[#8B949E]">
            Date-Palm Frond Barrier Design
          </h2>
          <span className="text-[10px] text-[#8B949E] tabular-mono">
            POROSITY β
          </span>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {selectableDesigns.map((design) => {
            const isSelected = design.id === designId;
            const activeClass = design.is_optimal
              ? "border-[#10B981] bg-[#10B981]/10 text-[#F3F4F6]"
              : "border-[#F59E0B] bg-[#F59E0B]/10 text-[#F3F4F6]";
            return (
              <button
                key={design.id}
                type="button"
                onClick={() => onSelectDesign(design.id)}
                data-testid={`design-${design.id}`}
                className={`rounded-sm border px-2 py-2 text-left transition-colors ${
                  isSelected
                    ? activeClass
                    : "border-[#22262E] bg-[#0A0B0D] text-[#8B949E] hover:border-[#3A414E] hover:text-[#F3F4F6]"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-semibold tabular-mono text-[#F3F4F6]">
                    {design.porosity_label}
                  </span>
                  {design.is_optimal && (
                    <span className="text-[9px] font-semibold uppercase tracking-wider text-[#10B981]">
                      OPT
                    </span>
                  )}
                </div>
                <div className="mt-0.5 text-[10px] font-medium leading-tight text-[#8B949E]">
                  {design.name}
                </div>
              </button>
            );
          })}
        </div>

        {activeDesign && (
          <div className="mt-2 border-t border-[#22262E] pt-2 text-[11px] leading-snug text-[#8B949E]">
            <div className="flex items-center justify-between text-[10px] uppercase tracking-wider tabular-mono">
              <span>TKE: {activeDesign.tke_rating}</span>
              <span
                className={
                  activeDesign.is_optimal ? "text-[#10B981]" : "text-[#F59E0B]"
                }
              >
                {activeDesign.burial_risk}
              </span>
            </div>
          </div>
        )}

        {/* Sliders */}
        <div className="mt-3 space-y-3 border-t border-[#22262E] pt-3">
          <div>
            <div className="mb-1 flex items-center justify-between text-[11px]">
              <label htmlFor="corridor-length" className="text-[#8B949E]">
                Corridor Length
              </label>
              <span className="font-semibold text-[#F3F4F6] tabular-mono">
                {corridorLengthM.toLocaleString()} m
              </span>
            </div>
            <input
              id="corridor-length"
              type="range"
              min={500}
              max={10000}
              step={100}
              value={corridorLengthM}
              onChange={(e) => onChangeCorridorLength(Number(e.target.value))}
              className="scada-slider"
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-[11px]">
              <label htmlFor="barrier-height" className="text-[#8B949E]">
                Barrier Height (H)
              </label>
              <span className="font-semibold text-[#F3F4F6] tabular-mono">
                {barrierHeightM.toFixed(1)} m
              </span>
            </div>
            <input
              id="barrier-height"
              type="range"
              min={0.8}
              max={3.0}
              step={0.1}
              value={barrierHeightM}
              onChange={(e) => onChangeBarrierHeight(Number(e.target.value))}
              className="scada-slider"
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-[11px]">
              <label htmlFor="corridor-bearing" className="text-[#8B949E]">
                Corridor Axis Azimuth
              </label>
              <span className="font-semibold text-[#F3F4F6] tabular-mono">
                {String(Math.round(corridorBearingDeg)).padStart(3, "0")}°
              </span>
            </div>
            <input
              id="corridor-bearing"
              type="range"
              min={0}
              max={180}
              step={2}
              value={Math.round(corridorBearingDeg % 180)}
              onChange={(e) => onChangeBearing(Number(e.target.value))}
              className="scada-slider"
            />
          </div>
        </div>
      </section>

      {/* Section 5: Ma Hawa AWG Restoration Toggle */}
      <section className="px-4 py-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[#F3F4F6]">
              Ma Hawa AWG Bio-Stabilization
            </h2>
            <p className="text-[10px] text-[#8B949E]">
              Native desert shrub irrigation in sheltered leeward zone
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={maHawaEnabled}
            data-testid="ma-hawa-toggle"
            onClick={() => onToggleMaHawa(!maHawaEnabled)}
            className={`rounded-sm border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider tabular-mono transition-colors ${
              maHawaEnabled
                ? "border-[#10B981] bg-[#10B981]/15 text-[#10B981]"
                : "border-[#22262E] bg-[#0A0B0D] text-[#8B949E]"
            }`}
          >
            {maHawaEnabled ? "ENABLED" : "OFF"}
          </button>
        </div>

        {maHawaEnabled && simulation && (
          <div
            className="mt-2.5 border-t border-[#22262E] pt-2.5"
            data-testid="ma-hawa-panel"
          >
            <div className="grid grid-cols-3 divide-x divide-[#22262E] border border-[#22262E] bg-[#0A0B0D] rounded-sm">
              <div className="px-2.5 py-2">
                <div className="text-[9px] uppercase tracking-wider text-[#8B949E]">
                  AWG Yield Req
                </div>
                <div className="mt-0.5 text-[14px] font-semibold text-[#10B981] tabular-mono">
                  {Math.round(simulation.ma_hawa.liters_per_day).toLocaleString()}
                </div>
                <div className="text-[9px] text-[#8B949E] tabular-mono">
                  L / DAY
                </div>
              </div>
              <div className="px-2.5 py-2">
                <div className="text-[9px] uppercase tracking-wider text-[#8B949E]">
                  Native Shrubs
                </div>
                <div className="mt-0.5 text-[14px] font-semibold text-[#F3F4F6] tabular-mono">
                  {simulation.ma_hawa.native_shrubs_supported.toLocaleString()}
                </div>
                <div className="text-[9px] text-[#8B949E] tabular-mono">
                  {simulation.ma_hawa.shrub_rows} LEEWARD ROWS
                </div>
              </div>
              <div className="px-2.5 py-2">
                <div className="text-[9px] uppercase tracking-wider text-[#8B949E]">
                  Ma Hawa Skids
                </div>
                <div className="mt-0.5 text-[14px] font-semibold text-[#F3F4F6] tabular-mono">
                  {simulation.ma_hawa.recommended_awg_units}
                </div>
                <div className="text-[9px] text-[#8B949E] tabular-mono">
                  × 1,000 L/D
                </div>
              </div>
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[10px] text-[#8B949E] tabular-mono">
              <span className="truncate pr-2">
                Ghaf · Arta · Rimth ({simulation.ma_hawa.drip_rate_l_per_shrub_day} L/shrub/d)
              </span>
              <span className="shrink-0 text-[#10B981]">
                {simulation.ma_hawa.stabilization_months} MO ROOT LOCK
              </span>
            </div>
          </div>
        )}
      </section>
    </aside>
  );
};
