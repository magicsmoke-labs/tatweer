import React from "react";
import type { SimulationResponse } from "../types/simulation";

interface HeaderBarProps {
  simulation: SimulationResponse | null;
  loading: boolean;
  onExportCsv: () => void;
  onExportJson: () => void;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  simulation,
  loading,
  onExportCsv,
  onExportJson,
}) => {
  const weatherMeta = simulation?.weather_meta;

  let statusLabel = "SYNCING TELEMETRY";
  let statusTone = "border-[#22262E] text-[#8B949E]";
  let dotColor = "bg-[#8B949E]";

  if (weatherMeta) {
    if (weatherMeta.shamal_override) {
      statusLabel = `SHAMAL OVERRIDE · ${weatherMeta.peak_wind_ms.toFixed(1)} M/S NW`;
      statusTone = "border-[#F59E0B]/50 text-[#F59E0B] bg-[#F59E0B]/10";
      dotColor = "bg-[#F59E0B]";
    } else if (weatherMeta.is_live) {
      statusLabel = "LIVE · OPEN-METEO";
      statusTone = "border-[#10B981]/50 text-[#10B981] bg-[#10B981]/10";
      dotColor = "bg-[#10B981]";
    } else {
      statusLabel = "OFFLINE CACHE";
      statusTone = "border-[#F59E0B]/50 text-[#F59E0B] bg-[#F59E0B]/10";
      dotColor = "bg-[#F59E0B]";
    }
  }

  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#22262E] bg-[#111317] px-4 py-2.5">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-baseline gap-2">
          <h1 className="text-[15px] font-semibold tracking-tight text-[#F3F4F6]">
            SITR{" "}
            <span className="font-medium text-[#10B981]" dir="rtl">
              (سِتْر)
            </span>{" "}
            <span className="font-normal text-[#8B949E]">—</span>{" "}
            <span className="font-medium text-[#F3F4F6]">
              Al Dhafra Desert Protection Console
            </span>
          </h1>
        </div>
        <span className="rounded-sm border border-[#22262E] bg-[#0A0B0D] px-2 py-0.5 text-[11px] font-medium uppercase tracking-wider text-[#8B949E]">
          Tatweer Track 1 · Environment
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div
          className={`flex items-center gap-2 rounded-sm border px-2.5 py-1 text-[11px] font-medium uppercase tracking-wider tabular-mono ${statusTone}`}
          data-testid="telemetry-status"
        >
          <span className={`inline-block h-1.5 w-1.5 rounded-none ${dotColor}`} />
          <span>{loading ? "COMPUTING..." : statusLabel}</span>
        </div>

        <div className="flex items-center">
          <button
            type="button"
            disabled={!simulation}
            onClick={onExportCsv}
            data-testid="export-site-spec-btn"
            className="rounded-l-sm border border-[#10B981]/60 bg-[#10B981]/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#F3F4F6] transition-colors hover:bg-[#10B981]/25 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Export Site Spec
          </button>
          <button
            type="button"
            disabled={!simulation}
            onClick={onExportJson}
            title="Download JSON Bill of Materials"
            className="rounded-r-sm border border-l-0 border-[#22262E] bg-[#0A0B0D] px-2 py-1 text-[11px] font-medium uppercase tracking-wider text-[#8B949E] tabular-mono transition-colors hover:border-[#10B981]/60 hover:text-[#F3F4F6] disabled:cursor-not-allowed disabled:opacity-40"
          >
            JSON
          </button>
        </div>
      </div>
    </header>
  );
};
