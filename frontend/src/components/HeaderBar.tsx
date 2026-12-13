import React from "react";
import type { SimulationResponse } from "../types/simulation";

interface HeaderBarProps {
  simulation: SimulationResponse | null;
  loading: boolean;
  onExportCsv: () => void;
  onExportJson: () => void;
  onOpenGuide: () => void;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  simulation,
  loading,
  onExportCsv,
  onExportJson,
  onOpenGuide,
}) => {
  const weatherMeta = simulation?.weather_meta;

  let statusLabel = "Syncing telemetry";
  let statusTone = "border-white/[0.08] bg-[#181C26] text-[#94A3B8]";
  let dotColor = "bg-[#94A3B8]";

  if (weatherMeta) {
    if (weatherMeta.shamal_override) {
      statusLabel = `Shamal · ${weatherMeta.peak_wind_ms.toFixed(1)} m/s NW`;
      statusTone = "border-[#F59E0B]/40 bg-[#F59E0B]/12 text-[#F59E0B]";
      dotColor = "bg-[#F59E0B]";
    } else if (weatherMeta.is_live) {
      statusLabel = "Live · Open-Meteo";
      statusTone = "border-[#10B981]/35 bg-[#10B981]/10 text-[#10B981]";
      dotColor = "bg-[#10B981]";
    } else {
      statusLabel = "Offline Cache";
      statusTone = "border-[#F59E0B]/40 bg-[#F59E0B]/12 text-[#F59E0B]";
      dotColor = "bg-[#F59E0B]";
    }
  }

  return (
    <header className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-[#1E2430] bg-[#11141B] px-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]">
      {/* Left Brand & Track Identity */}
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex items-center gap-2.5">
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            aria-hidden="true"
            className="shrink-0"
          >
            <polygon
              points="8,1 15,8 8,15 1,8"
              fill="rgba(16,185,129,0.16)"
              stroke="#10B981"
              strokeWidth="1.25"
            />
            <rect x="6.5" y="6.5" width="3" height="3" fill="#10B981" />
          </svg>
          <h1 className="flex items-baseline gap-2 truncate text-[14px] font-semibold tracking-tight text-[#F3F4F6]">
            <span>SITR</span>
            <span className="font-medium text-[#10B981]" dir="rtl">
              (سِتْر)
            </span>
            <span className="hidden text-[#475569] sm:inline">/</span>
            <span className="hidden font-normal text-[#CBD5E1] sm:inline">
              Al Dhafra Desert Protection Console
            </span>
          </h1>
        </div>

        <span className="hidden rounded border border-white/[0.08] bg-[#181C26] px-2 py-0.5 text-[11px] font-medium text-[#94A3B8] md:inline-flex">
          Tatweer Track 1 · Environment
        </span>
      </div>

      {/* Right Status, Guide & Export Actions */}
      <div className="flex shrink-0 items-center gap-2">
        <div
          className={`flex items-center gap-2 rounded border px-2.5 py-1 text-[11px] font-medium tabular-mono transition-colors ${statusTone}`}
          data-testid="telemetry-status"
        >
          <span
            className={`inline-block h-1.5 w-1.5 rounded-full ${dotColor}`}
          />
          <span>{loading ? "Computing..." : statusLabel}</span>
        </div>

        <button
          type="button"
          onClick={onOpenGuide}
          data-testid="open-guide-btn"
          title="Open SITR Quick Guide"
          className="flex cursor-pointer items-center gap-1.5 rounded border border-white/[0.09] bg-[#181C26] px-2.5 py-1 text-[12px] font-medium text-[#CBD5E1] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] transition-colors hover:border-[#10B981]/50 hover:bg-[#202634] hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#10B981]"
        >
          <span
            aria-hidden="true"
            className="flex h-4 w-4 items-center justify-center rounded-full border border-[#F59E0B]/50 bg-[#F59E0B]/12 text-[10px] font-semibold text-[#F59E0B] tabular-mono"
          >
            ?
          </span>
          <span className="hidden sm:inline">Guide</span>
        </button>

        <div className="flex items-center overflow-hidden rounded border border-white/[0.1] bg-[#181C26] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]">
          <button
            type="button"
            disabled={!simulation}
            onClick={onExportCsv}
            data-testid="export-site-spec-btn"
            className="cursor-pointer px-3 py-1 text-[12px] font-medium text-[#F3F4F6] transition-colors hover:bg-[#10B981]/18 hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-[#10B981] disabled:cursor-not-allowed disabled:opacity-40"
          >
            Export Site Spec
          </button>
          <button
            type="button"
            disabled={!simulation}
            onClick={onExportJson}
            title="Download JSON Bill of Materials"
            className="cursor-pointer border-l border-white/[0.08] bg-[#141821] px-2.5 py-1 text-[11px] font-medium text-[#94A3B8] tabular-mono transition-colors hover:bg-[#202634] hover:text-[#F3F4F6] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-[#10B981] disabled:cursor-not-allowed disabled:opacity-40"
          >
            JSON
          </button>
        </div>
      </div>
    </header>
  );
};
