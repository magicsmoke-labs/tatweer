import React, { useEffect, useState } from "react";
import { useLanguage } from "../i18n";
import type { RegionalCorridorStatus, RiskLevel } from "../types/simulation";

interface ThreatFeedProps {
  corridors: RegionalCorridorStatus[];
  selectedHour: number;
  activeScenarioId: string | null;
  isCompactViewport: boolean;
  onSelectCorridor: (corridorId: string) => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onRecenter: () => void;
  onOverview: () => void;
}

const RISK_ORDER: Record<RiskLevel, number> = {
  CRITICAL: 3,
  HIGH: 2,
  MODERATE: 1,
  LOW: 0,
};

function riskBadgeStyle(risk: RiskLevel): string {
  switch (risk) {
    case "CRITICAL":
      return "border-[#F59E0B]/70 bg-[#F59E0B]/22 text-[#FBBF24]";
    case "HIGH":
      return "border-[#F59E0B]/50 bg-[#F59E0B]/14 text-[#F59E0B]";
    case "MODERATE":
      return "border-[#F59E0B]/35 bg-[#F59E0B]/8 text-[#F59E0B]";
    default:
      return "border-[#10B981]/35 bg-[#10B981]/10 text-[#10B981]";
  }
}

export const ThreatFeed: React.FC<ThreatFeedProps> = ({
  corridors,
  selectedHour,
  activeScenarioId,
  isCompactViewport,
  onSelectCorridor,
  onZoomIn,
  onZoomOut,
  onRecenter,
  onOverview,
}) => {
  const { isRtl, t } = useLanguage();
  const [collapsed, setCollapsed] = useState<boolean>(isCompactViewport);

  useEffect(() => {
    setCollapsed(isCompactViewport);
  }, [isCompactViewport]);

  const ranked = [...corridors]
    .map((corridor) => {
      const hourData =
        corridor.hourly[selectedHour] ?? corridor.hourly[0] ?? null;
      return { corridor, hourData };
    })
    .sort((a, b) => {
      const fluxDiff =
        (b.hourData?.perp_flux_kg_m_h ?? 0) -
        (a.hourData?.perp_flux_kg_m_h ?? 0);
      if (Math.abs(fluxDiff) > 0.001) return fluxDiff;
      const riskDiff =
        RISK_ORDER[b.hourData?.risk_level ?? "LOW"] -
        RISK_ORDER[a.hourData?.risk_level ?? "LOW"];
      if (riskDiff !== 0) return riskDiff;
      return (b.hourData?.wind_speed_ms ?? 0) - (a.hourData?.wind_speed_ms ?? 0);
    });

  const activeThreats = ranked.filter(
    (item) => (item.hourData?.risk_level ?? "LOW") !== "LOW"
  ).length;
  const activeTimeLabel =
    ranked[0]?.hourData?.time_label ??
    `${String(selectedHour).padStart(2, "0")}:00`;

  const handleRowSelect = (corridorId: string) => {
    onSelectCorridor(corridorId);
    if (isCompactViewport) {
      setCollapsed(true);
    }
  };

  // Mobile / Portrait collapsed floating pill
  if (isCompactViewport && collapsed) {
    return (
      <aside aria-label="Active Threat Feed" className="pointer-events-none flex flex-col items-start gap-2">
        <button
          type="button"
          dir={isRtl ? "rtl" : "ltr"}
          onClick={() => setCollapsed(false)}
          data-testid="threat-feed-toggle"
          aria-expanded={false}
          className="pointer-events-auto flex min-h-[40px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-md border border-white/[0.12] bg-[#0B0D12]/90 px-3 py-2 text-[12px] font-medium text-[#F3F4F6] backdrop-blur-md shadow-hud-float transition-colors hover:border-[#10B981]/50"
        >
          <span
            className={`inline-block h-2 w-2 shrink-0 rounded-full ${
              activeThreats > 0 ? "bg-[#F59E0B]" : "bg-[#10B981]"
            }`}
          />
          <span>
            {t.corridorsLabel} ({corridors.length || 4})
          </span>
          {activeThreats > 0 && (
            <span
              dir="ltr"
              className="rounded border border-[#F59E0B]/45 bg-[#F59E0B]/15 px-1.5 py-0.5 text-[9.5px] font-semibold text-[#F59E0B] tabular-mono"
            >
              {activeThreats}
            </span>
          )}
        </button>
      </aside>
    );
  }

  return (
    <aside
      aria-label="Active Threat Feed"
      className={
        isCompactViewport
          ? "pointer-events-none absolute left-0 top-0 z-30 flex w-[min(calc(100vw-1rem),320px)] flex-col items-start gap-2"
          : "pointer-events-none flex shrink-0 flex-col items-start gap-2"
      }
      style={isCompactViewport ? undefined : { width: "var(--hud-feed-w)" }}
    >
      <div
        dir={isRtl ? "rtl" : "ltr"}
        className="pointer-events-auto w-full overflow-hidden rounded-md border border-white/[0.08] bg-[#0B0D12]/90 backdrop-blur-md shadow-hud-float"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-white/[0.07] px-3 py-2">
          <div className="flex min-w-0 items-center gap-2">
            <span
              className={`inline-block h-2 w-2 shrink-0 rounded-full ${
                activeThreats > 0 ? "bg-[#F59E0B]" : "bg-[#10B981]"
              }`}
            />
            <div className="min-w-0">
              <h2 className="truncate text-[12px] font-semibold leading-tight text-[#F3F4F6]">
                {t.activeThreatFeed}
              </h2>
              <div className="text-[10px] text-[#94A3B8] tabular-mono">
                <span dir="ltr">{activeTimeLabel} GST</span> ·{" "}
                <span dir="ltr">
                  {activeThreats}/{corridors.length || 4}
                </span>{" "}
                {t.mobilizing}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            data-testid="threat-feed-toggle"
            aria-expanded={!collapsed}
            aria-label={collapsed ? "Expand threat feed" : "Collapse threat feed"}
            className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded border border-white/[0.08] bg-[#181C26] text-[12px] text-[#94A3B8] transition-colors hover:border-white/[0.16] hover:text-[#F3F4F6]"
          >
            {collapsed ? "+" : "−"}
          </button>
        </div>

        {/* Ranked Corridor Rows */}
        {!collapsed && (
          <div className="divide-y divide-white/[0.06]">
            {ranked.length === 0 ? (
              <div className="px-3 py-4 text-[11px] text-[#94A3B8] tabular-mono">
                {t.loadingSectors}
              </div>
            ) : (
              ranked.map(({ corridor, hourData }) => {
                const isSelected = activeScenarioId === corridor.id;
                const risk = hourData?.risk_level ?? "LOW";
                const cMeta = t.corridors[corridor.id];
                return (
                  <button
                    key={corridor.id}
                    type="button"
                    onClick={() => handleRowSelect(corridor.id)}
                    data-testid={`threat-row-${corridor.id}`}
                    className={`w-full cursor-pointer px-3 py-2.5 text-start transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-[#10B981] ${
                      isSelected
                        ? "bg-[#10B981]/12"
                        : "hover:bg-[#181C26]/80"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          {isSelected && (
                            <span className="inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-[#10B981]" />
                          )}
                          <span className="truncate text-[12px] font-medium text-[#F3F4F6]">
                            {cMeta?.short ?? corridor.short_name}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[10px] text-[#94A3B8]">
                          {cMeta?.category ?? corridor.category}
                        </div>
                      </div>
                      <span
                        data-testid={`threat-badge-${corridor.id}`}
                        className={`shrink-0 rounded border px-1.5 py-0.5 text-[9.5px] font-semibold tracking-wider tabular-mono ${riskBadgeStyle(
                          risk
                        )}`}
                      >
                        {t.risks[risk]}
                      </span>
                    </div>

                    <div
                      dir="ltr"
                      className="mt-1.5 flex items-center justify-between text-[10.5px] text-[#CBD5E1] tabular-mono"
                    >
                      <span>
                        {(hourData?.wind_speed_ms ?? 0).toFixed(1)} m/s
                        <span className="text-[#64748B]"> · u⊥ </span>
                        {(hourData?.u_perp_ms ?? 0).toFixed(1)}
                      </span>
                      <span
                        className={
                          (hourData?.perp_flux_kg_m_h ?? 0) > 0
                            ? "text-[#F59E0B]"
                            : "text-[#64748B]"
                        }
                      >
                        {(hourData?.perp_flux_kg_m_h ?? 0).toFixed(1)} kg/m·h
                      </span>
                    </div>
                  </button>
                );
              })
            )}
            {isCompactViewport && (
              <div className="flex items-center justify-between gap-2 bg-[#08090C]/70 px-3 py-2">
                <button
                  type="button"
                  onClick={() => {
                    onOverview();
                    setCollapsed(true);
                  }}
                  className="cursor-pointer text-[11px] font-medium text-[#10B981] hover:underline"
                >
                  {t.alDhafraOverview}
                </button>
                <button
                  type="button"
                  onClick={() => setCollapsed(true)}
                  className="cursor-pointer text-[11px] text-[#94A3B8] hover:text-[#F3F4F6]"
                >
                  {t.closeDrawer}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Compact Map Camera Controls neatly stacked below Threat Feed on desktop */}
      {!isCompactViewport && (
        <div
          className="pointer-events-auto hidden items-center overflow-hidden rounded-md border border-white/[0.08] bg-[#0B0D12]/85 backdrop-blur-md shadow-hud-float md:flex"
          data-testid="map-zoom-controls"
        >
          <button
            type="button"
            onClick={onZoomIn}
            aria-label="Zoom in"
            title="Zoom in"
            className="flex h-7 w-7 cursor-pointer items-center justify-center text-[13px] font-medium text-[#CBD5E1] transition-colors hover:bg-[#181C26] hover:text-white"
          >
            +
          </button>
          <button
            type="button"
            onClick={onZoomOut}
            aria-label="Zoom out"
            title="Zoom out"
            className="flex h-7 w-7 cursor-pointer items-center justify-center border-l border-white/[0.07] text-[13px] font-medium text-[#CBD5E1] transition-colors hover:bg-[#181C26] hover:text-white"
          >
            −
          </button>
          <button
            type="button"
            onClick={onRecenter}
            aria-label="Focus active corridor"
            title="Focus active corridor"
            className="flex h-7 w-7 cursor-pointer items-center justify-center border-l border-white/[0.07] text-[#94A3B8] transition-colors hover:bg-[#181C26] hover:text-[#10B981]"
          >
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <circle cx="8" cy="8" r="4.5" stroke="currentColor" strokeWidth="1.4" />
              <circle cx="8" cy="8" r="1.3" fill="currentColor" />
            </svg>
          </button>
          <button
            type="button"
            onClick={onOverview}
            title="Zoom out to full Al Dhafra regional overview"
            className="cursor-pointer border-l border-white/[0.07] px-2.5 py-1 text-[11px] font-medium text-[#94A3B8] transition-colors hover:bg-[#181C26] hover:text-[#F3F4F6]"
          >
            {t.alDhafraOverview}
          </button>
        </div>
      )}
    </aside>
  );
};
