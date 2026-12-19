import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AlDhafraMap, type AlDhafraMapHandle } from "./components/AlDhafraMap";
import { HeaderBar } from "./components/HeaderBar";
import { MitigationDrawer } from "./components/MitigationDrawer";
import {
  isTutorialHiddenByCookie,
  OnboardingModal,
} from "./components/OnboardingModal";
import { ThreatFeed } from "./components/ThreatFeed";
import { TimelineScrubber } from "./components/TimelineScrubber";
import { WindFieldCard } from "./components/WindFieldCard";
import { useIsCompactViewport } from "./hooks/useResponsiveMode";
import { useLanguage } from "./i18n";
import {
  exportSiteSpecCsv,
  exportSiteSpecJson,
  fetchPresets,
  fetchRegionalStatus,
  simulateSite,
} from "./services/api";
import type {
  BarrierDesignId,
  BarrierDesignPreset,
  RegionalStatusResponse,
  ScenarioPreset,
  SectorStatus,
  SimulationResponse,
  WindStationSample,
} from "./types/simulation";

export const App: React.FC = () => {
  const { t } = useLanguage();
  const isCompactViewport = useIsCompactViewport();
  const [scenarios, setScenarios] = useState<ScenarioPreset[]>([]);
  const [designs, setDesigns] = useState<BarrierDesignPreset[]>([]);
  const [regionalStatus, setRegionalStatus] =
    useState<RegionalStatusResponse | null>(null);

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

  const [selectedHour, setSelectedHour] = useState<number>(13);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);

  const [simulation, setSimulation] = useState<SimulationResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [showOnboarding, setShowOnboarding] = useState<boolean>(
    () => !isTutorialHiddenByCookie()
  );

  const mapHandleRef = useRef<AlDhafraMapHandle | null>(null);
  const simAbortRef = useRef<AbortController | null>(null);

  // Load presets once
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

  // Load regional 4-corridor 24h threat status whenever shamalOverride changes
  useEffect(() => {
    const controller = new AbortController();
    fetchRegionalStatus(shamalOverride, controller.signal)
      .then((res) => {
        setRegionalStatus(res);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load regional threat feed"
        );
      });
    return () => controller.abort();
  }, [shamalOverride]);

  // Run detailed site simulation for Mitigation Drawer & active barrier
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (simAbortRef.current) {
        simAbortRef.current.abort();
      }
      const controller = new AbortController();
      simAbortRef.current = controller;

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

    return () => window.clearTimeout(timer);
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

  // 24h Timeline playback timer
  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      setSelectedHour((prev) => (prev + 1) % 24);
    }, 850);
    return () => window.clearInterval(id);
  }, [isPlaying]);

  const handleSelectCorridor = useCallback(
    (corridorId: string) => {
      const scenario = scenarios.find((s) => s.id === corridorId);
      if (!scenario) return;
      setActiveScenarioId(scenario.id);
      setLat(scenario.lat);
      setLon(scenario.lon);
      setCorridorBearingDeg(scenario.corridor_bearing_deg);
      setCorridorLengthM(scenario.default_length_m);
      setBarrierHeightM(scenario.default_height_m);
      setDesignId(scenario.default_design);
      setDrawerOpen(true);
      mapHandleRef.current?.flyToSite(
        scenario.lat,
        scenario.lon,
        scenario.default_length_m
      );
    },
    [scenarios]
  );

  const handleSelectCustomLocation = useCallback(
    (newLat: number, newLon: number) => {
      setActiveScenarioId(null);
      setLat(newLat);
      setLon(newLon);
      setDrawerOpen(true);
    },
    []
  );

  const activeScenario =
    scenarios.find((s) => s.id === activeScenarioId) ?? null;
  const siteLabel = activeScenario
    ? activeScenario.name
    : `Custom Al Dhafra (${lat.toFixed(4)}N, ${lon.toFixed(4)}E)`;

  // Derive 8-station spatial wind samples for the active forecast hour (independent of clicked corridor/pin)
  const activeWindStations = useMemo<WindStationSample[]>(() => {
    const stations = regionalStatus?.wind_stations ?? [];
    return stations.map((st) => ({
      name: st.name,
      lat: st.lat,
      lon: st.lon,
      wind_speed_ms: st.wind_speed_ms[selectedHour] ?? st.wind_speed_ms[0] ?? 5.0,
      wind_direction_deg:
        st.wind_direction_deg[selectedHour] ?? st.wind_direction_deg[0] ?? 315.0,
    }));
  }, [regionalStatus, selectedHour]);

  // Derive live wind & sector status for the currently selected timeline hour
  const hourTelemetry = useMemo(() => {
    const corridors = regionalStatus?.corridors ?? [];
    const simHour = simulation?.hourly_forecast[selectedHour];

    let peakWind = simHour?.wind_speed_ms ?? 6.0;
    let activeCount = 0;
    let anyCritical = false;

    if (corridors.length > 0) {
      let maxRegional = 0;
      for (const c of corridors) {
        const rec = c.hourly[selectedHour] ?? c.hourly[0];
        if (!rec) continue;
        if (rec.wind_speed_ms > maxRegional) maxRegional = rec.wind_speed_ms;
        if (rec.risk_level !== "LOW") activeCount += 1;
        if (rec.risk_level === "CRITICAL") anyCritical = true;
      }
      if (maxRegional > 0) peakWind = maxRegional;
    }

    let sectorStatus: SectorStatus = "NOMINAL";
    if (shamalOverride || peakWind >= 11.5 || anyCritical) {
      sectorStatus = "SHAMAL ALERT";
    } else if (activeCount >= 1) {
      sectorStatus = "ELEVATED";
    }

    // Bind Active Wind Field card directly to the active simulation's exact coordinate telemetry
    const activeSiteWind = simHour?.wind_speed_ms ?? peakWind;
    const windDir =
      simHour?.wind_dir_deg ??
      simulation?.weather_meta.prevailing_wind_dir_deg ??
      318;
    const thresholdUt =
      simHour?.threshold_ut_ms ??
      simulation?.weather_meta.mean_threshold_ut_ms ??
      5.8;
    const activeTempC =
      simHour?.temperature_c ?? simulation?.weather_meta.mean_temp_c;
    const activeRhPct =
      simHour?.relative_humidity_pct ?? simulation?.weather_meta.mean_rh_pct;
    const activeGustMs =
      simulation?.bio_stabilization?.hourly_gusts_ms[selectedHour] ??
      simHour?.wind_gusts_ms;
    const activeDustUgm3 =
      simulation?.bio_stabilization?.hourly_dust_ugm3[selectedHour] ??
      simHour?.dust_ugm3;

    return {
      peakRegionalWindMs: peakWind,
      activeSiteWindMs: activeSiteWind,
      activeGustMs,
      activeDustUgm3,
      activeTempC,
      activeRhPct,
      windDirDeg: windDir,
      thresholdUtMs: thresholdUt,
      sectorStatus,
    };
  }, [regionalStatus, simulation, selectedHour, shamalOverride]);

  const dataSource =
    simulation?.data_source ?? regionalStatus?.data_source ?? "OFFLINE_CACHE";
  const shelteredZoneM = simulation?.kpis.sheltered_zone_m ?? 22.0;

  return (
    <div className="relative h-[100dvh] w-screen overflow-hidden bg-[#08090C] text-[#F3F4F6]">
      {/* Top Single-Row Command Ticker */}
      <HeaderBar
        simulation={simulation}
        loading={loading}
        dataSource={dataSource}
        sectorStatus={hourTelemetry.sectorStatus}
        peakRegionalWindMs={hourTelemetry.peakRegionalWindMs}
        shamalOverride={shamalOverride}
        onToggleShamal={setShamalOverride}
        onExportCsv={() => simulation && exportSiteSpecCsv(simulation, siteLabel)}
        onExportJson={() => simulation && exportSiteSpecJson(simulation, siteLabel)}
        onOpenGuide={() => setShowOnboarding(true)}
      />

      {error && (
        <div className="fixed inset-x-0 top-[var(--hud-header-h)] z-30 border-b border-[#F59E0B]/40 bg-[#F59E0B]/15 px-4 py-1 text-[11.5px] text-[#F59E0B] backdrop-blur-md">
          Telemetry fault: {error}
        </div>
      )}

      {/* Full-Viewport 100vw × 100dvh Tactical GIS Theater Canvas */}
      <main className="h-full w-full pt-[var(--hud-header-h)]">
        <AlDhafraMap
          ref={mapHandleRef}
          lat={lat}
          lon={lon}
          corridorBearingDeg={corridorBearingDeg}
          corridorLengthM={corridorLengthM}
          shelteredZoneM={shelteredZoneM}
          designId={designId}
          windDirDeg={hourTelemetry.windDirDeg}
          windSpeedMs={hourTelemetry.activeSiteWindMs}
          thresholdUtMs={hourTelemetry.thresholdUtMs}
          drawerOpen={drawerOpen}
          isSimulating={loading}
          activeScenarioId={activeScenarioId}
          regionalCorridors={regionalStatus?.corridors ?? []}
          windStations={activeWindStations}
          selectedHour={selectedHour}
          onSelectLocation={handleSelectCustomLocation}
          onSelectCorridor={handleSelectCorridor}
        />
      </main>

      {/* Unified Fluid Safe-Zone HUD Frame (auto-adjusts right margin when desktop drawer opens) */}
      <div
        dir="ltr"
        className="pointer-events-none fixed inset-x-0 bottom-0 top-[var(--hud-header-h)] z-20 flex flex-col justify-between p-2 transition-[padding] duration-300 ease-out sm:p-3"
        style={{
          paddingRight:
            !isCompactViewport && drawerOpen
              ? "calc(var(--hud-drawer-w) + 0.75rem)"
              : undefined,
        }}
      >
        {/* Top Safe Row: Active Threat Feed (left) + Active Wind Field (right) */}
        <div className="relative flex w-full min-w-0 items-start justify-between gap-2 sm:gap-3">
          <ThreatFeed
            corridors={regionalStatus?.corridors ?? []}
            selectedHour={selectedHour}
            activeScenarioId={activeScenarioId}
            isCompactViewport={isCompactViewport}
            onSelectCorridor={handleSelectCorridor}
            onZoomIn={() => mapHandleRef.current?.zoomIn()}
            onZoomOut={() => mapHandleRef.current?.zoomOut()}
            onRecenter={() => mapHandleRef.current?.recenter()}
            onOverview={() => mapHandleRef.current?.flyToOverview()}
          />

          <WindFieldCard
            lat={lat}
            lon={lon}
            corridorBearingDeg={corridorBearingDeg}
            windDirDeg={hourTelemetry.windDirDeg}
            windSpeedMs={hourTelemetry.activeSiteWindMs}
            windGustMs={hourTelemetry.activeGustMs}
            dustUgm3={hourTelemetry.activeDustUgm3}
            thresholdUtMs={hourTelemetry.thresholdUtMs}
            meanTempC={hourTelemetry.activeTempC}
            meanRhPct={hourTelemetry.activeRhPct}
            isSimulating={loading}
            activeScenarioId={activeScenarioId}
            activeScenarioName={activeScenario?.short_name ?? null}
          />
        </div>

        {/* Bottom Safe Row: Mobile SIMULATE·MITIGATE Pill (when compact & closed) + Centered 24h Timeline */}
        <div className="flex w-full flex-col items-center gap-2 pb-[env(safe-area-inset-bottom)]">
          {isCompactViewport && !drawerOpen && (
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              data-testid="drawer-toggle-btn"
              aria-expanded={false}
              className="pointer-events-auto flex min-h-[40px] cursor-pointer items-center gap-2 rounded-full border border-emerald-400/55 bg-[#0D1318]/95 px-4 py-2 text-[11px] font-semibold uppercase tracking-widest text-emerald-300 backdrop-blur-md shadow-[0_0_20px_rgba(16,185,129,0.25)] transition-all hover:border-emerald-300/80 hover:bg-[#101C1F]"
            >
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
              <span>{t.simulateMitigateTab}</span>
            </button>
          )}

          <TimelineScrubber
            selectedHour={selectedHour}
            isPlaying={isPlaying}
            hours={regionalStatus?.hours ?? []}
            corridors={regionalStatus?.corridors ?? []}
            onChangeHour={(h) => {
              setIsPlaying(false);
              setSelectedHour(h);
            }}
            onTogglePlay={() => setIsPlaying((p) => !p)}
          />
        </div>
      </div>

      {/* Desktop Right Slide-Out Drawer / Mobile Bottom Sheet */}
      <MitigationDrawer
        open={drawerOpen}
        isCompactViewport={isCompactViewport}
        onToggleOpen={() => setDrawerOpen((v) => !v)}
        activeScenario={activeScenario}
        designs={designs}
        lat={lat}
        lon={lon}
        corridorBearingDeg={corridorBearingDeg}
        corridorLengthM={corridorLengthM}
        barrierHeightM={barrierHeightM}
        designId={designId}
        maHawaEnabled={maHawaEnabled}
        selectedHour={selectedHour}
        isSimulating={loading}
        simulation={simulation}
        onSelectDesign={setDesignId}
        onChangeCorridorLength={setCorridorLengthM}
        onChangeBarrierHeight={setBarrierHeightM}
        onChangeBearing={setCorridorBearingDeg}
        onToggleMaHawa={setMaHawaEnabled}
      />

      {/* Cookie-Persisted First-Visit Onboarding Guide */}
      <OnboardingModal
        open={showOnboarding}
        onClose={() => setShowOnboarding(false)}
      />
    </div>
  );
};

export default App;
