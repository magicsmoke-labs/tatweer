import React, { useCallback, useEffect, useRef, useState } from "react";
import { AlDhafraMap } from "./components/AlDhafraMap";
import { ControlPanel } from "./components/ControlPanel";
import { DownwindProfileChart } from "./components/DownwindProfileChart";
import { HeaderBar } from "./components/HeaderBar";
import { HourlyForecastChart } from "./components/HourlyForecastChart";
import { KpiStrip } from "./components/KpiStrip";
import {
  isTutorialHiddenByCookie,
  OnboardingModal,
} from "./components/OnboardingModal";
import { SandTooltip } from "./components/SandTooltip";
import {
  exportSiteSpecCsv,
  exportSiteSpecJson,
  fetchPresets,
  simulateSite,
} from "./services/api";
import type {
  BarrierDesignId,
  BarrierDesignPreset,
  ScenarioPreset,
  SimulationResponse,
} from "./types/simulation";

export const App: React.FC = () => {
  const [scenarios, setScenarios] = useState<ScenarioPreset[]>([]);
  const [designs, setDesigns] = useState<BarrierDesignPreset[]>([]);

  const [activeScenarioId, setActiveScenarioId] = useState<string | null>(
    "etihad_rail"
  );
  const [lat, setLat] = useState<number>(23.968);
  const [lon, setLon] = useState<number>(53.31);
  const [corridorBearingDeg, setCorridorBearingDeg] = useState<number>(72);
  const [corridorLengthM, setCorridorLengthM] = useState<number>(5000);
  const [barrierHeightM, setBarrierHeightM] = useState<number>(1.5);
  const [designId, setDesignId] = useState<BarrierDesignId>("cross_lattice");
  const [shamalOverride, setShamalOverride] = useState<boolean>(false);
  const [maHawaEnabled, setMaHawaEnabled] = useState<boolean>(true);
  const [flyTrigger, setFlyTrigger] = useState<number>(0);

  const [simulation, setSimulation] = useState<SimulationResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [showOnboarding, setShowOnboarding] = useState<boolean>(
    () => !isTutorialHiddenByCookie()
  );

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    let active = true;
    fetchPresets()
      .then((res) => {
        if (!active) return;
        setScenarios(res.scenarios);
        setDesigns(res.designs);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "Unable to load Al Dhafra presets"
        );
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (abortRef.current) {
        abortRef.current.abort();
      }
      const controller = new AbortController();
      abortRef.current = controller;

      setLoading(true);
      simulateSite(
        {
          lat,
          lon,
          corridor_bearing_deg: corridorBearingDeg,
          corridor_length_m: corridorLengthM,
          barrier_height_m: barrierHeightM,
          design_id: designId,
          shamal_override: shamalOverride,
          ma_hawa_enabled: maHawaEnabled,
          scenario_id: activeScenarioId,
        },
        controller.signal
      )
        .then((res) => {
          setSimulation(res);
          setError(null);
          setLoading(false);
        })
        .catch((err: unknown) => {
          if (err instanceof DOMException && err.name === "AbortError") {
            return;
          }
          setError(
            err instanceof Error ? err.message : "Simulation telemetry error"
          );
          setLoading(false);
        });
    }, 90);

    return () => {
      window.clearTimeout(timer);
    };
  }, [
    lat,
    lon,
    corridorBearingDeg,
    corridorLengthM,
    barrierHeightM,
    designId,
    shamalOverride,
    maHawaEnabled,
    activeScenarioId,
  ]);

  const handleSelectScenario = useCallback((scenario: ScenarioPreset) => {
    setActiveScenarioId(scenario.id);
    setLat(scenario.lat);
    setLon(scenario.lon);
    setCorridorBearingDeg(scenario.corridor_bearing_deg);
    setCorridorLengthM(scenario.default_length_m);
    setBarrierHeightM(scenario.default_height_m);
    setDesignId(scenario.default_design);
    setFlyTrigger((n) => n + 1);
  }, []);

  const handleSelectCustomLocation = useCallback(
    (newLat: number, newLon: number) => {
      setActiveScenarioId(null);
      setLat(newLat);
      setLon(newLon);
    },
    []
  );

  const activeScenario =
    scenarios.find((s) => s.id === activeScenarioId) ?? null;
  const activeDesign = designs.find((d) => d.id === designId) ?? null;
  const siteLabel = activeScenario
    ? activeScenario.name
    : `Custom Al Dhafra (${lat.toFixed(4)}N, ${lon.toFixed(4)}E)`;

  const windDirDeg = simulation?.weather_meta.prevailing_wind_dir_deg ?? 318;
  const peakWindMs = simulation?.weather_meta.peak_wind_ms ?? 7.8;
  const thresholdUtMs = simulation?.weather_meta.mean_threshold_ut_ms ?? 5.9;
  const shelteredZoneM = simulation?.kpis.sheltered_zone_m ?? 22.0;

  return (
    <div className="flex min-h-screen flex-col bg-[#08090C] text-[#F3F4F6] lg:h-screen lg:overflow-hidden">
      <HeaderBar
        simulation={simulation}
        loading={loading}
        onExportCsv={() => simulation && exportSiteSpecCsv(simulation, siteLabel)}
        onExportJson={() => simulation && exportSiteSpecJson(simulation, siteLabel)}
        onOpenGuide={() => setShowOnboarding(true)}
      />

      <OnboardingModal
        open={showOnboarding}
        onClose={() => setShowOnboarding(false)}
      />

      {error && (
        <div className="shrink-0 border-b border-[#F59E0B]/40 bg-[#F59E0B]/10 px-4 py-1.5 text-[12px] text-[#F59E0B]">
          Telemetry fault: {error}
        </div>
      )}

      {/* Map-First Full-Viewport Split Workspace */}
      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[58%_42%] xl:grid-cols-[60%_40%]">
        {/* LEFT HERO STAGE: Full-height Al Dhafra GIS Map + Bottom Docked Control HUD */}
        <section
          aria-label="Al Dhafra Tactical GIS Viewport"
          className="relative min-h-[580px] lg:h-full lg:min-h-0"
        >
          <AlDhafraMap
            lat={lat}
            lon={lon}
            corridorBearingDeg={corridorBearingDeg}
            corridorLengthM={corridorLengthM}
            shelteredZoneM={shelteredZoneM}
            windDirDeg={windDirDeg}
            windSpeedMs={peakWindMs}
            thresholdUtMs={thresholdUtMs}
            meanTempC={simulation?.weather_meta.mean_temp_c}
            meanRhPct={simulation?.weather_meta.mean_rh_pct}
            activeScenario={activeScenario}
            flyTrigger={flyTrigger}
            onSelectLocation={handleSelectCustomLocation}
          />

          {/* Bottom Docked Scenario & Barrier Control Bar */}
          <div className="pointer-events-none absolute inset-x-3.5 bottom-3.5 z-10">
            <ControlPanel
              scenarios={scenarios}
              designs={designs}
              activeScenarioId={activeScenarioId}
              corridorBearingDeg={corridorBearingDeg}
              corridorLengthM={corridorLengthM}
              barrierHeightM={barrierHeightM}
              designId={designId}
              shamalOverride={shamalOverride}
              maHawaEnabled={maHawaEnabled}
              onSelectScenario={handleSelectScenario}
              onToggleShamal={setShamalOverride}
              onSelectDesign={setDesignId}
              onChangeCorridorLength={setCorridorLengthM}
              onChangeBarrierHeight={setBarrierHeightM}
              onChangeBearing={setCorridorBearingDeg}
              onToggleMaHawa={setMaHawaEnabled}
            />
          </div>
        </section>

        {/* RIGHT DOCKED TELEMETRY RAIL (Generously Spaced & Scrollable) */}
        <main className="telemetry-scroll flex flex-col gap-4 border-t border-[#1E2430] bg-[#08090C] p-4 lg:h-full lg:overflow-y-auto lg:border-l lg:border-t-0 lg:p-5">
          <KpiStrip simulation={simulation} />

          <DownwindProfileChart
            simulation={simulation}
            activeDesign={activeDesign}
          />

          <HourlyForecastChart simulation={simulation} />

          {/* Ma Hawa AWG Restoration & Site Bill of Materials */}
          {simulation && (
            <section className="rounded-md border border-[#1E2430] bg-[#11141B] p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/[0.07]">
                <div>
                  <h2 className="text-[13px] font-semibold text-[#F3F4F6]">
                    <SandTooltip
                      title="Ma Hawa AWG Bio-Stabilization"
                      content="Phase-2 living desert shield: once the palm-frond lattice calms the wind, Ma Hawa solar atmospheric water generators drip-irrigate native Ghaf, Arta, and Rimth shrubs until deep roots lock the sand permanently."
                      underline
                    >
                      <span>Ma Hawa AWG bio-stabilization &amp; site spec</span>
                    </SandTooltip>
                  </h2>
                  <p className="mt-0.5 text-[11px] text-[#94A3B8]">
                    Permanent root lock using native Ghaf, Arta &amp; Rimth shrubs
                    irrigated from atmospheric water generation
                  </p>
                </div>
                <span
                  className={`rounded border px-2 py-0.5 text-[11px] font-medium tabular-mono ${
                    maHawaEnabled
                      ? "border-[#10B981]/40 bg-[#10B981]/12 text-[#10B981]"
                      : "border-white/[0.08] bg-[#181C26] text-[#94A3B8]"
                  }`}
                >
                  {maHawaEnabled
                    ? `${simulation.ma_hawa.stabilization_months} mo root lock`
                    : "AWG paused"}
                </span>
              </div>

              {maHawaEnabled ? (
                <div
                  className="mt-3 grid grid-cols-3 gap-2.5"
                  data-testid="ma-hawa-panel"
                >
                  <div className="rounded border border-white/[0.06] bg-[#181C26] px-3 py-2.5">
                    <div className="text-[11px] text-[#94A3B8]">
                      Freshwater demand
                    </div>
                    <div className="mt-1 text-[17px] font-semibold text-[#10B981] tabular-mono">
                      {Math.round(
                        simulation.ma_hawa.liters_per_day
                      ).toLocaleString()}{" "}
                      <span className="text-[11px] font-normal text-[#94A3B8]">
                        L/day
                      </span>
                    </div>
                  </div>
                  <div className="rounded border border-white/[0.06] bg-[#181C26] px-3 py-2.5">
                    <div className="text-[11px] text-[#94A3B8]">
                      Native shrubs
                    </div>
                    <div className="mt-1 text-[17px] font-semibold text-[#F3F4F6] tabular-mono">
                      {simulation.ma_hawa.native_shrubs_supported.toLocaleString()}
                    </div>
                    <div className="text-[10px] text-[#94A3B8] tabular-mono">
                      {simulation.ma_hawa.shrub_rows} rows ·{" "}
                      {simulation.ma_hawa.drip_rate_l_per_shrub_day} L/d
                    </div>
                  </div>
                  <div className="rounded border border-white/[0.06] bg-[#181C26] px-3 py-2.5">
                    <div className="text-[11px] text-[#94A3B8]">
                      Ma Hawa skids
                    </div>
                    <div className="mt-1 text-[17px] font-semibold text-[#F3F4F6] tabular-mono">
                      {simulation.ma_hawa.recommended_awg_units}
                    </div>
                    <div className="text-[10px] text-[#94A3B8] tabular-mono">
                      × 1,000 L/day solar
                    </div>
                  </div>
                </div>
              ) : (
                <div className="mt-3 flex items-center justify-between rounded border border-white/[0.06] bg-[#181C26]/70 px-3 py-2 text-[12px] text-[#94A3B8]">
                  <span>
                    Ma Hawa atmospheric water irrigation is disabled for this run.
                  </span>
                  <button
                    type="button"
                    onClick={() => setMaHawaEnabled(true)}
                    className="cursor-pointer font-medium text-[#10B981] hover:underline"
                  >
                    Enable AWG
                  </button>
                </div>
              )}

              {/* Engineering Bill of Materials Strip */}
              <div className="mt-3 grid grid-cols-2 gap-2 border-t border-white/[0.06] pt-3 sm:grid-cols-5">
                <div className="rounded border border-white/[0.05] bg-[#0B0D13] px-2.5 py-2">
                  <div className="text-[10px] text-[#94A3B8]">Post spacing</div>
                  <div className="mt-0.5 text-[13px] font-semibold text-[#F3F4F6] tabular-mono">
                    {simulation.bom_spec.recommended_post_spacing_m.toFixed(1)} m
                  </div>
                </div>
                <div className="rounded border border-white/[0.05] bg-[#0B0D13] px-2.5 py-2">
                  <div className="text-[10px] text-[#94A3B8]">Posts</div>
                  <div className="mt-0.5 text-[13px] font-semibold text-[#F3F4F6] tabular-mono">
                    {simulation.bom_spec.total_structural_posts.toLocaleString()}
                  </div>
                </div>
                <div className="rounded border border-white/[0.05] bg-[#0B0D13] px-2.5 py-2">
                  <div className="text-[10px] text-[#94A3B8]">Panels</div>
                  <div className="mt-0.5 text-[13px] font-semibold text-[#F3F4F6] tabular-mono">
                    {simulation.bom_spec.lattice_panels_count.toLocaleString()}
                  </div>
                </div>
                <div className="rounded border border-white/[0.05] bg-[#0B0D13] px-2.5 py-2">
                  <div className="text-[10px] text-[#94A3B8]">Frond bundles</div>
                  <div className="mt-0.5 text-[13px] font-semibold text-[#F3F4F6] tabular-mono">
                    {simulation.bom_spec.frond_bundles_count.toLocaleString()}
                  </div>
                </div>
                <div className="rounded border border-white/[0.05] bg-[#0B0D13] px-2.5 py-2">
                  <div className="text-[10px] text-[#94A3B8]">Service cycle</div>
                  <div className="mt-0.5 text-[13px] font-semibold text-[#10B981] tabular-mono">
                    {simulation.bom_spec.maintenance_interval_months} mo
                  </div>
                </div>
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  );
};

export default App;
