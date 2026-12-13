import React, { useCallback, useEffect, useRef, useState } from "react";
import { ControlPanel } from "./components/ControlPanel";
import { DownwindProfileChart } from "./components/DownwindProfileChart";
import { HeaderBar } from "./components/HeaderBar";
import { HourlyForecastChart } from "./components/HourlyForecastChart";
import { KpiStrip } from "./components/KpiStrip";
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

  const activeScenario = scenarios.find((s) => s.id === activeScenarioId);
  const siteLabel = activeScenario
    ? activeScenario.name
    : `Custom Al Dhafra (${lat.toFixed(4)}N, ${lon.toFixed(4)}E)`;

  return (
    <div className="flex min-h-screen flex-col bg-[#0A0B0D] text-[#F3F4F6]">
      <HeaderBar
        simulation={simulation}
        loading={loading}
        onExportCsv={() => simulation && exportSiteSpecCsv(simulation, siteLabel)}
        onExportJson={() => simulation && exportSiteSpecJson(simulation, siteLabel)}
      />

      {error && (
        <div className="border-b border-[#F59E0B]/50 bg-[#F59E0B]/10 px-4 py-2 text-[11px] text-[#F59E0B] tabular-mono">
          TELEMETRY FAULT: {error}
        </div>
      )}

      <div className="grid flex-1 grid-cols-1 lg:grid-cols-[410px_minmax(0,1fr)] xl:grid-cols-[440px_minmax(0,1fr)]">
        <ControlPanel
          scenarios={scenarios}
          designs={designs}
          activeScenarioId={activeScenarioId}
          lat={lat}
          lon={lon}
          corridorBearingDeg={corridorBearingDeg}
          corridorLengthM={corridorLengthM}
          barrierHeightM={barrierHeightM}
          designId={designId}
          shamalOverride={shamalOverride}
          maHawaEnabled={maHawaEnabled}
          flyTrigger={flyTrigger}
          simulation={simulation}
          onSelectScenario={handleSelectScenario}
          onSelectCustomLocation={handleSelectCustomLocation}
          onToggleShamal={setShamalOverride}
          onSelectDesign={setDesignId}
          onChangeCorridorLength={setCorridorLengthM}
          onChangeBarrierHeight={setBarrierHeightM}
          onChangeBearing={setCorridorBearingDeg}
          onToggleMaHawa={setMaHawaEnabled}
        />

        <main className="flex flex-col gap-3 p-4">
          <KpiStrip simulation={simulation} />
          <DownwindProfileChart simulation={simulation} />
          <HourlyForecastChart simulation={simulation} />

          {/* Bottom Engineering Spec / Bill of Materials Strip */}
          {simulation && (
            <section className="grid grid-cols-2 divide-y divide-[#22262E] rounded-sm border border-[#22262E] bg-[#111317] sm:grid-cols-5 sm:divide-x sm:divide-y-0">
              <div className="px-3 py-2">
                <div className="text-[9px] uppercase tracking-wider text-[#8B949E]">
                  Post Spacing
                </div>
                <div className="mt-0.5 text-[13px] font-semibold text-[#F3F4F6] tabular-mono">
                  {simulation.bom_spec.recommended_post_spacing_m.toFixed(1)} m
                </div>
              </div>
              <div className="px-3 py-2">
                <div className="text-[9px] uppercase tracking-wider text-[#8B949E]">
                  Structural Posts
                </div>
                <div className="mt-0.5 text-[13px] font-semibold text-[#F3F4F6] tabular-mono">
                  {simulation.bom_spec.total_structural_posts.toLocaleString()}
                </div>
              </div>
              <div className="px-3 py-2">
                <div className="text-[9px] uppercase tracking-wider text-[#8B949E]">
                  Lattice Panels
                </div>
                <div className="mt-0.5 text-[13px] font-semibold text-[#F3F4F6] tabular-mono">
                  {simulation.bom_spec.lattice_panels_count.toLocaleString()}
                </div>
              </div>
              <div className="px-3 py-2">
                <div className="text-[9px] uppercase tracking-wider text-[#8B949E]">
                  Frond Bundles (15kg)
                </div>
                <div className="mt-0.5 text-[13px] font-semibold text-[#F3F4F6] tabular-mono">
                  {simulation.bom_spec.frond_bundles_count.toLocaleString()}
                </div>
              </div>
              <div className="px-3 py-2">
                <div className="text-[9px] uppercase tracking-wider text-[#8B949E]">
                  Service Cycle
                </div>
                <div className="mt-0.5 text-[13px] font-semibold text-[#10B981] tabular-mono">
                  {simulation.bom_spec.maintenance_interval_months} MO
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
