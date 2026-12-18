import React from "react";
import type {
  BarrierDesignId,
  BarrierDesignPreset,
  ScenarioPreset,
  SimulationResponse,
} from "../types/simulation";
import { DownwindProfileChart } from "./DownwindProfileChart";
import { HourlyForecastChart } from "./HourlyForecastChart";
import { KpiStrip } from "./KpiStrip";
import { SandTooltip } from "./SandTooltip";

interface MitigationDrawerProps {
  open: boolean;
  onToggleOpen: () => void;
  activeScenario: ScenarioPreset | null;
  designs: BarrierDesignPreset[];
  lat: number;
  lon: number;
  corridorBearingDeg: number;
  corridorLengthM: number;
  barrierHeightM: number;
  designId: BarrierDesignId;
  maHawaEnabled: boolean;
  selectedHour: number;
  isSimulating?: boolean;
  simulation: SimulationResponse | null;
  onSelectDesign: (designId: BarrierDesignId) => void;
  onChangeCorridorLength: (lengthM: number) => void;
  onChangeBarrierHeight: (heightM: number) => void;
  onChangeBearing: (bearingDeg: number) => void;
  onToggleMaHawa: (enabled: boolean) => void;
}

const DESIGN_TOOLTIPS: Record<
  Exclude<BarrierDesignId, "control">,
  { title: string; content: string }
> = {
  dense_weave: {
    title: "Dense Weave · 22% Porosity",
    content:
      "Tightly woven palm fronds (22% open gaps). Cuts wind abruptly right behind the fence, but creates swirling vortices that cause fast self-burial in sand.",
  },
  cross_lattice: {
    title: "Cross-Lattice · 40% Porosity (Optimal)",
    content:
      "The aerodynamic sweet spot (40% open gaps). Controlled air bleeds through the lattice so swirling eddies cannot form—casting the longest calm shelter zone (up to 15× height) without burying itself.",
  },
  spaced_vertical: {
    title: "Spaced Vertical · 56% Porosity",
    content:
      "Widely spaced vertical palm ribs (56% open gaps). Uses fewer fronds, but lets too much fast wind and blowing sand slip through during storms.",
  },
};

export const MitigationDrawer: React.FC<MitigationDrawerProps> = ({
  open,
  onToggleOpen,
  activeScenario,
  designs,
  lat,
  lon,
  corridorBearingDeg,
  corridorLengthM,
  barrierHeightM,
  designId,
  maHawaEnabled,
  selectedHour,
  isSimulating = false,
  simulation,
  onSelectDesign,
  onChangeCorridorLength,
  onChangeBarrierHeight,
  onChangeBearing,
  onToggleMaHawa,
}) => {
  const selectableDesigns = designs.filter((d) => d.id !== "control");
  const activeDesign = designs.find((d) => d.id === designId) ?? null;

  return (
    <div
      className={`fixed bottom-0 right-0 top-12 z-20 flex w-full max-w-[445px] transition-transform duration-300 ease-out ${
        open ? "translate-x-0" : "translate-x-full"
      }`}
      data-testid="mitigation-drawer"
      aria-label="Tactical Mitigation Drawer"
    >
      {/* Persistent Left-Edge Collapse / Expand Handle Tab */}
      <button
        type="button"
        onClick={onToggleOpen}
        data-testid="drawer-toggle-btn"
        aria-expanded={open}
        title={open ? "Collapse Tactical Mitigation Drawer" : "Open Tactical Mitigation Drawer"}
        className="absolute -left-9 top-1/2 flex h-28 w-9 -translate-y-1/2 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-l-md border border-r-0 border-white/[0.1] bg-[#0B0D12]/90 text-[#CBD5E1] backdrop-blur-md shadow-hud-float transition-colors hover:border-[#10B981]/50 hover:bg-[#11141B] hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#10B981]"
      >
        <span className="text-[11px] font-semibold tabular-mono text-[#10B981]">
          {open ? "›" : "‹"}
        </span>
        <span
          className="text-[9.5px] font-semibold uppercase tracking-widest text-[#94A3B8]"
          style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}
        >
          {open ? "Hide" : "Mitigate"}
        </span>
      </button>

      {/* Scrollable Drawer Body */}
      <div className="telemetry-scroll relative flex h-full w-full flex-col gap-4 overflow-y-auto border-l border-white/[0.08] bg-[#0B0D12]/92 p-4 backdrop-blur-md">
        {/* Non-blocking 2px indeterminate emerald/cyan progress shimmer along top border */}
        {isSimulating && (
          <div
            data-testid="drawer-sync-progress"
            aria-label="Updating site telemetry"
            className="pointer-events-none absolute inset-x-0 top-0 z-30 h-[2px] overflow-hidden bg-white/[0.04]"
          >
            <div className="drawer-sync-shimmer h-full w-1/3" />
          </div>
        )}

        {/* Active Corridor Banner */}
        <section className="rounded-md border border-[#1E2430] bg-[#11141B] p-3.5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="truncate text-[14px] font-semibold text-[#F3F4F6]">
                  {activeScenario
                    ? activeScenario.name
                    : "Custom Al Dhafra Corridor"}
                </h2>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-[#CBD5E1] tabular-mono">
                <span>{lat.toFixed(4)}°N</span>
                <span className="text-[#475569]">·</span>
                <span>{lon.toFixed(4)}°E</span>
                <span className="text-[#475569]">·</span>
                <span className="text-[#10B981]">
                  BRG {String(Math.round(corridorBearingDeg)).padStart(3, "0")}°
                </span>
              </div>
            </div>
            <span className="shrink-0 rounded border border-[#10B981]/35 bg-[#10B981]/10 px-2 py-0.5 text-[10px] font-medium text-[#10B981] tabular-mono">
              {activeScenario ? activeScenario.category : "Pin Drop"}
            </span>
          </div>
          <p className="mt-2 text-[11.5px] leading-relaxed text-[#94A3B8]">
            {activeScenario
              ? activeScenario.citation
              : "Custom Al Dhafra coordinate dropped on the theater map. Tune barrier porosity, geometry, and Ma Hawa irrigation below."}
          </p>
        </section>

        {/* Barrier Architecture & Geometry Controls */}
        <section className="rounded-md border border-[#1E2430] bg-[#11141B] p-3.5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]">
          <div className="mb-2.5 flex items-center justify-between">
            <h3 className="text-[12.5px] font-semibold text-[#F3F4F6]">
              Date-palm barrier design
            </h3>
            <SandTooltip
              title="Ma Hawa Solar AWG"
              content="Estimates daily freshwater pulled from desert air by Ma Hawa solar atmospheric water generators to drip-irrigate native Ghaf, Arta, and Rimth shrubs—permanently locking dunes with living roots."
            >
              <button
                type="button"
                role="switch"
                aria-checked={maHawaEnabled}
                data-testid="ma-hawa-toggle"
                onClick={() => onToggleMaHawa(!maHawaEnabled)}
                className={`flex cursor-pointer items-center gap-1.5 rounded border px-2 py-0.5 text-[11px] font-medium transition-colors ${
                  maHawaEnabled
                    ? "border-[#10B981]/50 bg-[#10B981]/14 text-[#10B981]"
                    : "border-white/[0.08] bg-[#181C26] text-[#94A3B8] hover:text-[#F3F4F6]"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    maHawaEnabled ? "bg-[#10B981]" : "bg-[#475569]"
                  }`}
                />
                <span>Ma Hawa AWG</span>
                <span className="tabular-mono text-[10px]">
                  {maHawaEnabled ? "ON" : "OFF"}
                </span>
              </button>
            </SandTooltip>
          </div>

          {/* 3 Barrier Porosity Buttons */}
          <div className="grid grid-cols-3 gap-1.5">
            {selectableDesigns.map((design) => {
              const isSelected = design.id === designId;
              const selectedClasses = design.is_optimal
                ? "border-[#10B981]/60 bg-[#10B981]/14 text-[#F3F4F6]"
                : "border-[#F59E0B]/60 bg-[#F59E0B]/14 text-[#F3F4F6]";
              const tip =
                DESIGN_TOOLTIPS[design.id as Exclude<BarrierDesignId, "control">];

              return (
                <SandTooltip
                  key={design.id}
                  title={tip?.title ?? design.name}
                  content={tip?.content ?? design.summary}
                  className="w-full"
                >
                  <button
                    type="button"
                    onClick={() => onSelectDesign(design.id)}
                    data-testid={`design-${design.id}`}
                    className={`flex w-full cursor-pointer flex-col rounded border px-2.5 py-2 text-left transition-all ${
                      isSelected
                        ? selectedClasses
                        : "border-white/[0.07] bg-[#181C26] text-[#94A3B8] hover:border-white/[0.14] hover:bg-[#202634] hover:text-[#F3F4F6]"
                    }`}
                  >
                    <div className="flex w-full items-center justify-between">
                      <span className="text-[12px] font-semibold text-[#F3F4F6] tabular-mono">
                        {design.porosity_label}
                      </span>
                      {design.is_optimal && (
                        <span className="rounded bg-[#10B981]/15 px-1 text-[9.5px] font-semibold text-[#10B981]">
                          OPT
                        </span>
                      )}
                    </div>
                    <span className="mt-0.5 text-[10.5px] font-medium leading-tight">
                      {design.name}
                    </span>
                  </button>
                </SandTooltip>
              );
            })}
          </div>

          {/* 3 Geometry Sliders */}
          <div className="mt-3 grid grid-cols-3 gap-3 border-t border-white/[0.06] pt-3">
            <div>
              <div className="mb-1 flex items-center justify-between text-[11px]">
                <SandTooltip
                  title="Corridor Length"
                  content="How long a stretch of railway, highway, or farm border you are shielding—from a 500 m dune crossing up to a 10 km corridor."
                  underline
                >
                  <label
                    htmlFor="corridor-length"
                    className="cursor-help text-[#94A3B8]"
                    data-testid="slider-label-length"
                  >
                    Length
                  </label>
                </SandTooltip>
                <span className="font-medium text-[#F3F4F6] tabular-mono">
                  {corridorLengthM.toLocaleString()}m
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
                className="hud-slider"
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between text-[11px]">
                <SandTooltip
                  title="Barrier Height (H)"
                  content="Height of the palm-frond fence. Taller barriers cast a proportionally longer calm zone downwind—a 2 m fence shelters twice as far as a 1 m fence."
                  underline
                >
                  <label
                    htmlFor="barrier-height"
                    className="cursor-help text-[#94A3B8]"
                    data-testid="slider-label-height"
                  >
                    Height
                  </label>
                </SandTooltip>
                <span className="font-medium text-[#F3F4F6] tabular-mono">
                  {barrierHeightM.toFixed(1)}m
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
                className="hud-slider"
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between text-[11px]">
                <SandTooltip
                  title="Corridor Azimuth"
                  content="Compass direction the road or railway runs (0° = North–South, 90° = East–West). Barriers intercept the most sand when built broadside to the incoming NW Shamal wind."
                  underline
                >
                  <label
                    htmlFor="corridor-bearing"
                    className="cursor-help text-[#94A3B8]"
                    data-testid="slider-label-azimuth"
                  >
                    Azimuth
                  </label>
                </SandTooltip>
                <span className="font-medium text-[#F3F4F6] tabular-mono">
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
                className="hud-slider"
              />
            </div>
          </div>
        </section>

        {/* 4 Impact KPI Cards */}
        <KpiStrip simulation={simulation} isUpdating={isSimulating} />

        {/* Chart 1: Downwind Aerodynamic Wake (-5H to +20H) */}
        <DownwindProfileChart
          simulation={simulation}
          activeDesign={activeDesign}
        />

        {/* Chart 2: 24h Sand Flux & Wind Velocity Forecast */}
        <HourlyForecastChart
          simulation={simulation}
          selectedHour={selectedHour}
        />

        {/* Unified Bio-Stabilization Loop (Palm Barrier + Ma Hawa AWG) & Site BOM Spec */}
        {simulation && (
          <section className="rounded-md border border-[#1E2430] bg-[#11141B] p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]">
            {(() => {
              const bio = simulation.bio_stabilization;
              const hourForecast = simulation.hourly_forecast[selectedHour];
              const hourAwgMode =
                bio?.hourly_awg_mode[selectedHour] ??
                bio?.current_awg_mode ??
                "SOLAR CHARGING / STANDBY";
              const hourAwgYield = bio?.hourly_awg_yield_l[selectedHour] ?? 0;
              const hourRh = hourForecast?.relative_humidity_pct ?? simulation.weather_meta.mean_rh_pct;
              const hourSolar = bio?.hourly_solar_wm2[selectedHour] ?? 0;
              const isHarvesting = hourAwgMode === "HARVESTING";

              return (
                <>
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-white/[0.07] pb-2.5">
                    <div>
                      <h2 className="text-[13px] font-semibold text-[#F3F4F6]">
                        <SandTooltip
                          title="Closed-Loop Bio-Stabilization"
                          content="Palm barrier shelters the leeward zone → Solar Ma Hawa AWG harvests nighttime moisture → Zero-groundwater drip sustains native Ghaf & saltbush to permanently lock the dune."
                          underline
                        >
                          <span>Bio-Stabilization Loop</span>
                        </SandTooltip>
                      </h2>
                      <p className="mt-0.5 text-[11px] leading-snug text-[#94A3B8]">
                        Palm barrier shelters leeward zone → Solar AWG harvests
                        night moisture → Native roots lock the dune.
                      </p>
                    </div>

                    {maHawaEnabled ? (
                      <span
                        data-testid="awg-mode-badge"
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded border px-2 py-0.5 text-[10px] font-semibold tracking-wider tabular-mono ${
                          isHarvesting
                            ? "border-[#10B981]/45 bg-[#10B981]/14 text-[#10B981]"
                            : "border-[#F59E0B]/40 bg-[#F59E0B]/12 text-[#F59E0B]"
                        }`}
                      >
                        <span
                          className={`inline-block h-1.5 w-1.5 rounded-full ${
                            isHarvesting ? "bg-[#10B981]" : "bg-[#F59E0B]"
                          }`}
                        />
                        {hourAwgMode}
                      </span>
                    ) : (
                      <span className="rounded border border-white/[0.08] bg-[#181C26] px-2 py-0.5 text-[10px] font-medium text-[#94A3B8] tabular-mono">
                        AWG PAUSED
                      </span>
                    )}
                  </div>

                  {maHawaEnabled && bio ? (
                    <div
                      className="mt-3 space-y-2.5"
                      data-testid="bio-stabilization-card"
                    >
                      {/* Live Hour Telemetry Line */}
                      <div className="flex items-center justify-between rounded border border-white/[0.06] bg-[#08090C] px-2.5 py-1.5 text-[10.5px] tabular-mono">
                        <span className="text-[#94A3B8]">
                          {hourForecast?.time_label ?? `${String(selectedHour).padStart(2, "0")}:00`} GST · RH{" "}
                          <span
                            className={
                              hourRh >= 45
                                ? "font-semibold text-[#10B981]"
                                : "font-semibold text-[#F59E0B]"
                            }
                          >
                            {Math.round(hourRh)}%
                          </span>
                        </span>
                        <span className="text-[#CBD5E1]">
                          {isHarvesting
                            ? `+${hourAwgYield.toFixed(1)} L/h condensing`
                            : `${Math.round(hourSolar)} W/m² solar charging`}
                        </span>
                      </div>

                      {/* 4 Compact Bio-Stabilization Metrics */}
                      <div
                        className="grid grid-cols-2 gap-2"
                        data-testid="ma-hawa-panel"
                      >
                        <div className="rounded border border-white/[0.06] bg-[#181C26] px-2.5 py-2">
                          <div className="text-[10.5px] text-[#94A3B8]">
                            <SandTooltip
                              title="Daily AWG Water Yield"
                              content="Freshwater condensed from desert air over 24h when relative humidity is ≥ 45%, boosted by the calmer microclimate behind the palm-frond barrier."
                              underline
                            >
                              <span>Water yield</span>
                            </SandTooltip>
                          </div>
                          <div className="mt-0.5 text-[15px] font-semibold text-[#10B981] tabular-mono">
                            {Math.round(bio.daily_water_yield_l).toLocaleString()}{" "}
                            <span className="text-[10.5px] font-normal text-[#94A3B8]">
                              L/day
                            </span>
                          </div>
                          <div className="mt-0.5 truncate text-[9.5px] text-[#94A3B8] tabular-mono">
                            {bio.optimal_harvest_window}
                          </div>
                        </div>

                        <div className="rounded border border-white/[0.06] bg-[#181C26] px-2.5 py-2">
                          <div className="text-[10.5px] text-[#94A3B8]">
                            <SandTooltip
                              title="Solar Energy Bank"
                              content="Daily photovoltaic energy harvested from live Open-Meteo shortwave solar radiation (W/m²) to power nocturnal AWG condensation off-grid."
                              underline
                            >
                              <span>Solar bank</span>
                            </SandTooltip>
                          </div>
                          <div className="mt-0.5 text-[15px] font-semibold text-[#F3F4F6] tabular-mono">
                            {bio.solar_charge_kwh.toFixed(1)}{" "}
                            <span className="text-[10.5px] font-normal text-[#94A3B8]">
                              kWh/day
                            </span>
                          </div>
                          <div className="mt-0.5 text-[9.5px] text-[#94A3B8] tabular-mono">
                            {bio.deployed_awg_skids} solar AWG skid
                            {bio.deployed_awg_skids === 1 ? "" : "s"}
                          </div>
                        </div>

                        <div className="rounded border border-white/[0.06] bg-[#181C26] px-2.5 py-2">
                          <div className="text-[10.5px] text-[#94A3B8]">
                            <SandTooltip
                              title="Native Flora Sustained (Live ET₀)"
                              content="Native desert saplings (Ghaf & saltbush) sustained in the barrier's sheltered wake, computed using live FAO evapotranspiration (ET₀) reduced by the windbreak microclimate."
                              underline
                            >
                              <span>Native flora sustained</span>
                            </SandTooltip>
                          </div>
                          <div className="mt-0.5 text-[15px] font-semibold text-[#F3F4F6] tabular-mono">
                            {bio.native_saplings_sustained.toLocaleString()}{" "}
                            <span className="text-[10.5px] font-normal text-[#94A3B8]">
                              saplings
                            </span>
                          </div>
                          <div className="mt-0.5 text-[9.5px] text-[#10B981] tabular-mono">
                            −{bio.sheltered_et0_reduction_pct.toFixed(0)}% ET₀ in wake
                          </div>
                        </div>

                        <div className="rounded border border-white/[0.06] bg-[#181C26] px-2.5 py-2">
                          <div className="text-[10.5px] text-[#94A3B8]">
                            <SandTooltip
                              title="Desert Water Tanker Trips Avoided"
                              content="Annual 10,000 L desert water-bowser deliveries eliminated for remote Liwa and Al Dhafra corridors by harvesting atmospheric moisture on site."
                              underline
                            >
                              <span>Tanker trips avoided</span>
                            </SandTooltip>
                          </div>
                          <div className="mt-0.5 text-[15px] font-semibold text-[#F3F4F6] tabular-mono">
                            {bio.water_tanker_trips_avoided_yr.toLocaleString()}{" "}
                            <span className="text-[10.5px] font-normal text-[#94A3B8]">
                              /yr
                            </span>
                          </div>
                          <div className="mt-0.5 text-[9.5px] text-[#94A3B8] tabular-mono">
                            10,000 L remote bowsers
                          </div>
                        </div>
                      </div>

                      {/* Eco-Compliance Footer Pill */}
                      <div className="rounded border border-[#10B981]/25 bg-[#10B981]/8 px-2.5 py-1.5 text-center text-[10px] font-medium text-[#10B981] tabular-mono">
                        100% Solar · Zero Groundwater Extraction · Biodegradable Palm Fronds
                      </div>
                    </div>
                  ) : (
                    <div className="mt-3 flex items-center justify-between rounded border border-white/[0.06] bg-[#181C26]/70 px-3 py-2 text-[11.5px] text-[#94A3B8]">
                      <span>Ma Hawa AWG bio-stabilization is paused.</span>
                      <button
                        type="button"
                        onClick={() => onToggleMaHawa(true)}
                        className="cursor-pointer font-medium text-[#10B981] hover:underline"
                      >
                        Enable AWG
                      </button>
                    </div>
                  )}
                </>
              );
            })()}

            <div className="mt-3 grid grid-cols-3 gap-2 border-t border-white/[0.06] pt-3 sm:grid-cols-5">
              <div className="rounded border border-white/[0.05] bg-[#08090C] px-2 py-1.5">
                <div className="text-[9.5px] text-[#94A3B8]">Spacing</div>
                <div className="mt-0.5 text-[12px] font-semibold text-[#F3F4F6] tabular-mono">
                  {simulation.bom_spec.recommended_post_spacing_m.toFixed(1)}m
                </div>
              </div>
              <div className="rounded border border-white/[0.05] bg-[#08090C] px-2 py-1.5">
                <div className="text-[9.5px] text-[#94A3B8]">Posts</div>
                <div className="mt-0.5 text-[12px] font-semibold text-[#F3F4F6] tabular-mono">
                  {simulation.bom_spec.total_structural_posts.toLocaleString()}
                </div>
              </div>
              <div className="rounded border border-white/[0.05] bg-[#08090C] px-2 py-1.5">
                <div className="text-[9.5px] text-[#94A3B8]">Panels</div>
                <div className="mt-0.5 text-[12px] font-semibold text-[#F3F4F6] tabular-mono">
                  {simulation.bom_spec.lattice_panels_count.toLocaleString()}
                </div>
              </div>
              <div className="rounded border border-white/[0.05] bg-[#08090C] px-2 py-1.5">
                <div className="text-[9.5px] text-[#94A3B8]">Bundles</div>
                <div className="mt-0.5 text-[12px] font-semibold text-[#F3F4F6] tabular-mono">
                  {simulation.bom_spec.frond_bundles_count.toLocaleString()}
                </div>
              </div>
              <div className="rounded border border-white/[0.05] bg-[#08090C] px-2 py-1.5">
                <div className="text-[9.5px] text-[#94A3B8]">Service</div>
                <div className="mt-0.5 text-[12px] font-semibold text-[#10B981] tabular-mono">
                  {simulation.bom_spec.maintenance_interval_months}mo
                </div>
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
