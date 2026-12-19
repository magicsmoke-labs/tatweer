import React from "react";
import { buildVerdictText, useLanguage } from "../i18n";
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
  isCompactViewport: boolean;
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

export const MitigationDrawer: React.FC<MitigationDrawerProps> = ({
  open,
  isCompactViewport,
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
  const { lang, isRtl, t } = useLanguage();
  const selectableDesigns = designs.filter((d) => d.id !== "control");
  const activeDesign = designs.find((d) => d.id === designId) ?? null;

  const corridorMeta = activeScenario ? t.corridors[activeScenario.id] : null;
  const isOptimal = designId === "cross_lattice";

  const verdictText = simulation
    ? buildVerdictText({
        lang,
        designId,
        captureEfficiencyPct: simulation.kpis.capture_efficiency_pct,
        shelteredZoneH: simulation.kpis.sheltered_zone_h,
        palmWasteTonnes: simulation.kpis.palm_waste_tonnes,
        maHawaEnabled,
        nativeSaplings:
          simulation.bio_stabilization?.native_saplings_sustained ?? 0,
      })
    : null;

  const drawerBody = (
    <>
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
        <section
          dir={isRtl ? "rtl" : "ltr"}
          className="rounded-md border border-[#1E2430] bg-[#11141B] p-3.5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="truncate text-[14px] font-semibold text-[#F3F4F6]">
                  {activeScenario
                    ? (corridorMeta?.name ?? activeScenario.name)
                    : t.customCorridorTitle}
                </h2>
              </div>
              <div
                dir="ltr"
                className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-[#CBD5E1] tabular-mono"
              >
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
              {activeScenario
                ? (corridorMeta?.category ?? activeScenario.category)
                : t.pinDropBadge}
            </span>
          </div>
          <p className="mt-2 text-[11.5px] leading-relaxed text-[#94A3B8]">
            {activeScenario && lang === "en"
              ? activeScenario.citation
              : t.customCorridorCitation}
          </p>
        </section>

        {/* Barrier Architecture & Geometry Controls */}
        <section
          dir={isRtl ? "rtl" : "ltr"}
          className="rounded-md border border-[#1E2430] bg-[#11141B] p-3.5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]"
        >
          <div className="mb-2.5 flex items-center justify-between">
            <h3 className="text-[12.5px] font-semibold text-[#F3F4F6]">
              {t.barrierDesignHeading}
            </h3>
            <SandTooltip
              title={t.tooltips.maHawaTitle}
              content={t.tooltips.maHawaBody}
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
                <span>{t.maHawaAwg}</span>
                <span className="tabular-mono text-[10px]">
                  {maHawaEnabled ? t.on : t.off}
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
              const dMeta = t.designs[design.id];

              return (
                <SandTooltip
                  key={design.id}
                  title={dMeta?.tipTitle ?? design.name}
                  content={dMeta?.tipBody ?? design.summary}
                  className="w-full"
                >
                  <button
                    type="button"
                    onClick={() => onSelectDesign(design.id)}
                    data-testid={`design-${design.id}`}
                    className={`flex w-full cursor-pointer flex-col rounded border px-2.5 py-2 text-start transition-all ${
                      isSelected
                        ? selectedClasses
                        : "border-white/[0.07] bg-[#181C26] text-[#94A3B8] hover:border-white/[0.14] hover:bg-[#202634] hover:text-[#F3F4F6]"
                    }`}
                  >
                    <div className="flex w-full items-center justify-between">
                      <span
                        dir="ltr"
                        className="text-[12px] font-semibold text-[#F3F4F6] tabular-mono"
                      >
                        {design.porosity_label}
                      </span>
                      {design.is_optimal && (
                        <span className="rounded bg-[#10B981]/15 px-1 text-[9.5px] font-semibold text-[#10B981]">
                          {t.optBadge}
                        </span>
                      )}
                    </div>
                    <span className="mt-0.5 text-[10.5px] font-medium leading-tight">
                      {dMeta?.name ?? design.name}
                    </span>
                  </button>
                </SandTooltip>
              );
            })}
          </div>

          {/* 3 Geometry Sliders */}
          <div className="mt-3 grid grid-cols-1 gap-2.5 border-t border-white/[0.06] pt-3 min-[380px]:grid-cols-3">
            <div>
              <div className="mb-1 flex items-center justify-between text-[11px]">
                <SandTooltip
                  title={t.tooltips.lengthTitle}
                  content={t.tooltips.lengthBody}
                  underline
                >
                  <label
                    htmlFor="corridor-length"
                    className="cursor-help text-[#94A3B8]"
                    data-testid="slider-label-length"
                  >
                    {t.length}
                  </label>
                </SandTooltip>
                <span
                  dir="ltr"
                  className="font-medium text-[#F3F4F6] tabular-mono"
                >
                  {corridorLengthM.toLocaleString()}m
                </span>
              </div>
              <input
                dir="ltr"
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
                  title={t.tooltips.heightTitle}
                  content={t.tooltips.heightBody}
                  underline
                >
                  <label
                    htmlFor="barrier-height"
                    className="cursor-help text-[#94A3B8]"
                    data-testid="slider-label-height"
                  >
                    {t.height}
                  </label>
                </SandTooltip>
                <span
                  dir="ltr"
                  className="font-medium text-[#F3F4F6] tabular-mono"
                >
                  {barrierHeightM.toFixed(1)}m
                </span>
              </div>
              <input
                dir="ltr"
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
                  title={t.tooltips.azimuthTitle}
                  content={t.tooltips.azimuthBody}
                  underline
                >
                  <label
                    htmlFor="corridor-bearing"
                    className="cursor-help text-[#94A3B8]"
                    data-testid="slider-label-azimuth"
                  >
                    {t.azimuth}
                  </label>
                </SandTooltip>
                <span
                  dir="ltr"
                  className="font-medium text-[#F3F4F6] tabular-mono"
                >
                  {String(Math.round(corridorBearingDeg)).padStart(3, "0")}°
                </span>
              </div>
              <input
                dir="ltr"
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

        {/* Dynamic 1-Line Plain-English / Arabic Verdict Banner (Right Above KPIs) */}
        {verdictText && (
          <div
            dir={isRtl ? "rtl" : "ltr"}
            data-testid="verdict-banner"
            className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-xs leading-relaxed transition-colors ${
              isOptimal
                ? "border-emerald-500/30 bg-emerald-500/10 text-[#E6EDF3]"
                : "border-amber-500/35 bg-amber-500/10 text-[#F3F4F6]"
            }`}
          >
            <span
              className={`mt-1.5 inline-block h-1.5 w-1.5 shrink-0 rounded-full ${
                isOptimal ? "bg-emerald-400" : "bg-amber-400"
              }`}
            />
            <span>{verdictText}</span>
          </div>
        )}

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
          <section
            dir={isRtl ? "rtl" : "ltr"}
            className="rounded-md border border-[#1E2430] bg-[#11141B] p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]"
          >
            {(() => {
              const bio = simulation.bio_stabilization;
              const hourForecast = simulation.hourly_forecast[selectedHour];
              const hourAwgMode =
                bio?.hourly_awg_mode[selectedHour] ??
                bio?.current_awg_mode ??
                "SOLAR CHARGING / STANDBY";
              const hourAwgYield = bio?.hourly_awg_yield_l[selectedHour] ?? 0;
              const hourRh =
                hourForecast?.relative_humidity_pct ??
                simulation.weather_meta.mean_rh_pct;
              const hourSolar = bio?.hourly_solar_wm2[selectedHour] ?? 0;
              const isHarvesting = hourAwgMode === "HARVESTING";

              return (
                <>
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-white/[0.07] pb-2.5">
                    <div>
                      <h2 className="text-[13px] font-semibold text-[#F3F4F6]">
                        <SandTooltip
                          title={t.bioStabilizationTitle}
                          content={t.bioStabilizationSubtitle}
                          underline
                        >
                          <span>{t.bioStabilizationTitle}</span>
                        </SandTooltip>
                      </h2>
                      <p className="mt-0.5 text-[11px] leading-snug text-[#94A3B8]">
                        {t.bioStabilizationSubtitle}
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
                        {isHarvesting ? t.awgHarvesting : t.awgStandby}
                      </span>
                    ) : (
                      <span className="rounded border border-white/[0.08] bg-[#181C26] px-2 py-0.5 text-[10px] font-medium text-[#94A3B8] tabular-mono">
                        {t.awgPaused}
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
                        <span dir="ltr" className="text-[#94A3B8]">
                          {hourForecast?.time_label ??
                            `${String(selectedHour).padStart(2, "0")}:00`}{" "}
                          GST · RH{" "}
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
                          {isHarvesting ? (
                            <>
                              <span dir="ltr">+{hourAwgYield.toFixed(1)} L/h</span>{" "}
                              {t.condensing}
                            </>
                          ) : (
                            <>
                              <span dir="ltr">{Math.round(hourSolar)} W/m²</span>{" "}
                              {t.solarCharging}
                            </>
                          )}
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
                              title={t.tooltips.waterYieldTitle}
                              content={t.tooltips.waterYieldBody}
                              underline
                            >
                              <span>{t.waterYield}</span>
                            </SandTooltip>
                          </div>
                          <div
                            dir="ltr"
                            className="mt-0.5 text-[15px] font-semibold text-[#10B981] tabular-mono"
                          >
                            {Math.round(bio.daily_water_yield_l).toLocaleString()}{" "}
                            <span className="text-[10.5px] font-normal text-[#94A3B8]">
                              L/day
                            </span>
                          </div>
                          <div
                            dir="ltr"
                            className="mt-0.5 truncate text-[9.5px] text-[#94A3B8] tabular-mono"
                          >
                            {bio.optimal_harvest_window}
                          </div>
                        </div>

                        <div className="rounded border border-white/[0.06] bg-[#181C26] px-2.5 py-2">
                          <div className="text-[10.5px] text-[#94A3B8]">
                            <SandTooltip
                              title={t.tooltips.solarBankTitle}
                              content={t.tooltips.solarBankBody}
                              underline
                            >
                              <span>{t.solarBank}</span>
                            </SandTooltip>
                          </div>
                          <div
                            dir="ltr"
                            className="mt-0.5 text-[15px] font-semibold text-[#F3F4F6] tabular-mono"
                          >
                            {bio.solar_charge_kwh.toFixed(1)}{" "}
                            <span className="text-[10.5px] font-normal text-[#94A3B8]">
                              kWh/day
                            </span>
                          </div>
                          <div
                            dir="ltr"
                            className="mt-0.5 text-[9.5px] text-[#94A3B8] tabular-mono"
                          >
                            {bio.deployed_awg_skids} solar AWG skid
                            {bio.deployed_awg_skids === 1 ? "" : "s"}
                          </div>
                        </div>

                        <div className="rounded border border-white/[0.06] bg-[#181C26] px-2.5 py-2">
                          <div className="text-[10.5px] text-[#94A3B8]">
                            <SandTooltip
                              title={t.tooltips.floraTitle}
                              content={t.tooltips.floraBody}
                              underline
                            >
                              <span>{t.nativeFloraSustained}</span>
                            </SandTooltip>
                          </div>
                          <div className="mt-0.5 text-[15px] font-semibold text-[#F3F4F6] tabular-mono">
                            <span dir="ltr">
                              {bio.native_saplings_sustained.toLocaleString()}
                            </span>{" "}
                            <span className="text-[10.5px] font-normal text-[#94A3B8]">
                              {t.saplings}
                            </span>
                          </div>
                          <div className="mt-0.5 text-[9.5px] text-[#10B981] tabular-mono">
                            <span dir="ltr">
                              −{bio.sheltered_et0_reduction_pct.toFixed(0)}%
                            </span>{" "}
                            {t.et0InWake}
                          </div>
                        </div>

                        <div className="rounded border border-white/[0.06] bg-[#181C26] px-2.5 py-2">
                          <div className="text-[10.5px] text-[#94A3B8]">
                            <SandTooltip
                              title={t.tooltips.tankerTitle}
                              content={t.tooltips.tankerBody}
                              underline
                            >
                              <span>{t.tankerTripsAvoided}</span>
                            </SandTooltip>
                          </div>
                          <div
                            dir="ltr"
                            className="mt-0.5 text-[15px] font-semibold text-[#F3F4F6] tabular-mono"
                          >
                            {bio.water_tanker_trips_avoided_yr.toLocaleString()}{" "}
                            <span className="text-[10.5px] font-normal text-[#94A3B8]">
                              /yr
                            </span>
                          </div>
                          <div className="mt-0.5 text-[9.5px] text-[#94A3B8] tabular-mono">
                            {t.remoteBowsers}
                          </div>
                        </div>
                      </div>

                      {/* Eco-Compliance Footer Pill */}
                      <div className="rounded border border-[#10B981]/25 bg-[#10B981]/8 px-2.5 py-1.5 text-center text-[10px] font-medium text-[#10B981] tabular-mono">
                        {t.ecoCompliancePill}
                      </div>
                    </div>
                  ) : (
                    <div className="mt-3 flex items-center justify-between rounded border border-white/[0.06] bg-[#181C26]/70 px-3 py-2 text-[11.5px] text-[#94A3B8]">
                      <span>{t.awgPausedNote}</span>
                      <button
                        type="button"
                        onClick={() => onToggleMaHawa(true)}
                        className="cursor-pointer font-medium text-[#10B981] hover:underline"
                      >
                        {t.enableAwg}
                      </button>
                    </div>
                  )}
                </>
              );
            })()}

            <div className="mt-3 grid grid-cols-3 gap-2 border-t border-white/[0.06] pt-3 sm:grid-cols-5">
              <div className="rounded border border-white/[0.05] bg-[#08090C] px-2 py-1.5">
                <div className="text-[9.5px] text-[#94A3B8]">{t.spacing}</div>
                <div
                  dir="ltr"
                  className="mt-0.5 text-[12px] font-semibold text-[#F3F4F6] tabular-mono"
                >
                  {simulation.bom_spec.recommended_post_spacing_m.toFixed(1)}m
                </div>
              </div>
              <div className="rounded border border-white/[0.05] bg-[#08090C] px-2 py-1.5">
                <div className="text-[9.5px] text-[#94A3B8]">{t.posts}</div>
                <div
                  dir="ltr"
                  className="mt-0.5 text-[12px] font-semibold text-[#F3F4F6] tabular-mono"
                >
                  {simulation.bom_spec.total_structural_posts.toLocaleString()}
                </div>
              </div>
              <div className="rounded border border-white/[0.05] bg-[#08090C] px-2 py-1.5">
                <div className="text-[9.5px] text-[#94A3B8]">{t.panels}</div>
                <div
                  dir="ltr"
                  className="mt-0.5 text-[12px] font-semibold text-[#F3F4F6] tabular-mono"
                >
                  {simulation.bom_spec.lattice_panels_count.toLocaleString()}
                </div>
              </div>
              <div className="rounded border border-white/[0.05] bg-[#08090C] px-2 py-1.5">
                <div className="text-[9.5px] text-[#94A3B8]">{t.bundles}</div>
                <div
                  dir="ltr"
                  className="mt-0.5 text-[12px] font-semibold text-[#F3F4F6] tabular-mono"
                >
                  {simulation.bom_spec.frond_bundles_count.toLocaleString()}
                </div>
              </div>
              <div className="rounded border border-white/[0.05] bg-[#08090C] px-2 py-1.5">
                <div className="text-[9.5px] text-[#94A3B8]">{t.service}</div>
                <div
                  dir="ltr"
                  className="mt-0.5 text-[12px] font-semibold text-[#10B981] tabular-mono"
                >
                  {simulation.bom_spec.maintenance_interval_months}mo
                </div>
              </div>
            </div>
          </section>
        )}
    </>
  );

  // Mobile & Portrait Mode: Smooth Scrollable Bottom Sheet
  if (isCompactViewport) {
    if (!open) return null;
    return (
      <>
        <div
          aria-hidden="true"
          onClick={onToggleOpen}
          className="fixed inset-0 top-[var(--hud-header-h)] z-30 bg-black/50 backdrop-blur-[2px]"
        />
        <div
          dir="ltr"
          data-testid="mitigation-drawer"
          aria-label="Tactical Mitigation Drawer"
          className="fixed inset-x-0 bottom-0 z-40 flex max-h-[78dvh] flex-col overflow-hidden rounded-t-2xl border-t border-white/[0.14] bg-[#0B0D12]/96 pb-[env(safe-area-inset-bottom)] backdrop-blur-md shadow-[0_-12px_40px_rgba(0,0,0,0.65)]"
        >
          {/* Sticky Bottom Sheet Handle & Close Bar */}
          <div
            dir={isRtl ? "rtl" : "ltr"}
            className="relative flex shrink-0 items-center justify-between gap-2 border-b border-white/[0.08] px-4 py-2.5"
          >
            <div className="pointer-events-none absolute left-1/2 top-1.5 h-1 w-10 -translate-x-1/2 rounded-full bg-white/25" />
            <div className="min-w-0 pt-1">
              <div className="truncate text-[12.5px] font-semibold text-[#F3F4F6]">
                {activeScenario
                  ? (corridorMeta?.short ?? activeScenario.short_name)
                  : t.customCorridorTitle}
              </div>
              <div className="text-[10px] text-[#94A3B8] tabular-mono">
                {t.simulateMitigateTab}
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleOpen}
              data-testid="drawer-toggle-btn"
              aria-expanded={true}
              aria-label={t.closeDrawer}
              className="flex min-h-[40px] min-w-[40px] shrink-0 cursor-pointer items-center justify-center rounded-md border border-white/[0.1] bg-[#181C26] text-[16px] text-[#CBD5E1] transition-colors hover:border-[#10B981]/50 hover:text-white"
            >
              ×
            </button>
          </div>

          {/* Scrollable Bottom Sheet Body */}
          <div className="telemetry-scroll relative flex flex-1 flex-col gap-3.5 overflow-y-auto px-3.5 pb-5 pt-3">
            {drawerBody}
          </div>
        </div>
      </>
    );
  }

  // Desktop / Landscape Mode: Fluid Right Slide-Out Side Drawer
  return (
    <div
      dir="ltr"
      style={{ width: "var(--hud-drawer-w)" }}
      className={`fixed bottom-0 right-0 top-[var(--hud-header-h)] z-30 flex transition-transform duration-300 ease-out ${
        open ? "translate-x-0" : "translate-x-full"
      }`}
      data-testid="mitigation-drawer"
      aria-label="Tactical Mitigation Drawer"
    >
      {/* Persistent Left-Edge Collapse / Prominent SIMULATE · MITIGATE Handle Tab */}
      <button
        type="button"
        onClick={onToggleOpen}
        data-testid="drawer-toggle-btn"
        aria-expanded={open}
        title={open ? t.hideTab : t.simulateMitigateTab}
        className={
          open
            ? "absolute -left-9 top-1/2 flex h-24 w-9 -translate-y-1/2 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-l-md border border-r-0 border-white/[0.1] bg-[#0B0D12]/90 text-[#CBD5E1] backdrop-blur-md shadow-hud-float transition-colors hover:border-[#10B981]/50 hover:bg-[#11141B] hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#10B981]"
            : "absolute -left-11 top-1/2 flex w-11 -translate-y-1/2 cursor-pointer flex-col items-center justify-center gap-2.5 rounded-l-md border border-r-0 border-emerald-400/50 bg-[#0D1318]/95 px-2 py-4 text-emerald-300 backdrop-blur-md shadow-[0_0_20px_rgba(16,185,129,0.22)] transition-all duration-200 hover:-translate-x-0.5 hover:border-emerald-300/80 hover:bg-[#101C1F] hover:shadow-[0_0_26px_rgba(16,185,129,0.34)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#10B981]"
        }
      >
        {open ? (
          <>
            <span className="text-[11px] font-semibold tabular-mono text-[#10B981]">
              ›
            </span>
            <span
              className="text-[9.5px] font-semibold uppercase tracking-widest text-[#94A3B8]"
              style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}
            >
              {t.hideTab}
            </span>
          </>
        ) : (
          <>
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
            <svg
              width="14"
              height="14"
              viewBox="0 0 16 16"
              fill="none"
              aria-hidden="true"
              className="shrink-0 text-emerald-300"
            >
              <path
                d="M2.5 4.5H13.5M2.5 8H13.5M2.5 11.5H13.5"
                stroke="currentColor"
                strokeWidth="1.3"
                strokeLinecap="round"
              />
              <circle cx="5.5" cy="4.5" r="1.5" fill="#0D1318" stroke="currentColor" strokeWidth="1.2" />
              <circle cx="10.5" cy="8" r="1.5" fill="#0D1318" stroke="currentColor" strokeWidth="1.2" />
              <circle cx="6.5" cy="11.5" r="1.5" fill="#0D1318" stroke="currentColor" strokeWidth="1.2" />
            </svg>
            <span
              className="text-[10px] font-semibold uppercase tracking-widest text-emerald-300"
              style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}
            >
              {t.simulateMitigateTab}
            </span>
          </>
        )}
      </button>

      {/* Scrollable Drawer Body */}
      <div className="telemetry-scroll relative flex h-full w-full flex-col gap-4 overflow-y-auto border-l border-white/[0.08] bg-[#0B0D12]/92 p-4 backdrop-blur-md">
        {drawerBody}
      </div>
    </div>
  );
};
