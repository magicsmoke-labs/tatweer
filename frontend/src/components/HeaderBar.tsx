import React from "react";
import { translateSectorStatus, useLanguage } from "../i18n";
import type {
  DataSourceFlag,
  SectorStatus,
  SimulationResponse,
} from "../types/simulation";
import { SandTooltip } from "./SandTooltip";

interface HeaderBarProps {
  simulation: SimulationResponse | null;
  loading: boolean;
  dataSource: DataSourceFlag;
  sectorStatus: SectorStatus;
  peakRegionalWindMs: number;
  shamalOverride: boolean;
  onToggleShamal: (enabled: boolean) => void;
  onExportCsv: () => void;
  onExportJson: () => void;
  onOpenGuide: () => void;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  simulation,
  loading,
  dataSource,
  sectorStatus,
  peakRegionalWindMs,
  shamalOverride,
  onToggleShamal,
  onExportCsv,
  onExportJson,
  onOpenGuide,
}) => {
  const { lang, setLang, t } = useLanguage();
  const isLiveTelemetry = dataSource === "LIVE_OPEN_METEO" && !shamalOverride;
  const isAlert = sectorStatus === "SHAMAL ALERT" || shamalOverride;
  const isElevated = sectorStatus === "ELEVATED";

  const statusPillTone = isAlert
    ? "border-[#F59E0B]/50 bg-[#F59E0B]/15 text-[#F59E0B]"
    : isElevated
      ? "border-[#F59E0B]/35 bg-[#F59E0B]/10 text-[#F59E0B]"
      : "border-[#10B981]/35 bg-[#10B981]/10 text-[#10B981]";

  const statusDotTone = isAlert || isElevated ? "bg-[#F59E0B]" : "bg-[#10B981]";
  const statusText = translateSectorStatus(sectorStatus, lang);

  return (
    <header
      dir="ltr"
      className="fixed inset-x-0 top-0 z-30 flex h-12 items-center justify-between gap-2 border-b border-white/[0.08] bg-[#0B0D12]/88 px-3.5 backdrop-blur-md shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]"
    >
      {/* Left Brand */}
      <div className="flex min-w-0 items-center gap-2.5">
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
        <h1 className="flex items-baseline gap-1.5 truncate text-[13.5px] font-semibold tracking-tight text-[#F3F4F6]">
          <span>SITR</span>
          <span className="font-medium text-[#10B981]" dir="rtl">
            (سِتْر)
          </span>
          <span className="hidden text-[#475569] sm:inline">·</span>
          <span className="hidden font-normal text-[#CBD5E1] sm:inline">
            {t.brandSubtitle}
          </span>
        </h1>
        <span className="hidden rounded border border-white/[0.08] bg-[#181C26] px-2 py-0.5 text-[10.5px] font-medium text-[#94A3B8] xl:inline-flex">
          {t.trackBadge}
        </span>
      </div>

      {/* Center Live Regional Status & Weather Regime Switch */}
      <div className="flex items-center gap-2">
        <SandTooltip
          title={
            isLiveTelemetry
              ? t.liveTelemetryTipTitle
              : t.cachedTelemetryTipTitle
          }
          content={
            isLiveTelemetry ? t.liveTelemetryTipBody : t.cachedTelemetryTipBody
          }
          preferredSide="bottom"
        >
          <div
            data-testid="data-source-pill"
            className={`hidden cursor-help items-center gap-1.5 rounded border px-2 py-1 text-[10px] font-semibold tracking-wider tabular-mono lg:flex ${
              isLiveTelemetry
                ? "border-[#10B981]/35 bg-[#10B981]/10 text-[#10B981]"
                : "border-[#F59E0B]/35 bg-[#F59E0B]/10 text-[#F59E0B]"
            }`}
          >
            <span
              className={`inline-block h-1.5 w-1.5 rounded-full ${
                isLiveTelemetry ? "animate-pulse bg-[#10B981]" : "bg-[#F59E0B]"
              }`}
            />
            <span>{isLiveTelemetry ? t.liveTelemetry : t.cachedTelemetry}</span>
          </div>
        </SandTooltip>

        <div
          data-testid="regional-sector-status"
          className={`flex items-center gap-2 rounded border px-2.5 py-1 text-[11px] font-semibold tracking-wider tabular-mono ${statusPillTone}`}
        >
          <span
            className={`inline-block h-1.5 w-1.5 rounded-full ${statusDotTone} ${
              isAlert ? "animate-pulse" : ""
            }`}
          />
          <span>{loading ? t.syncing : statusText}</span>
          <span className="hidden text-white/25 md:inline">|</span>
          <span
            dir="ltr"
            className="hidden font-medium text-[#F3F4F6] md:inline"
            data-testid="regional-peak-wind"
          >
            {peakRegionalWindMs.toFixed(1)} m/s
          </span>
        </div>

        {/* Live vs 15 m/s NW Shamal Gust Toggle */}
        <div className="hidden items-center rounded border border-white/[0.08] bg-[#08090C] p-0.5 sm:flex">
          <SandTooltip
            title={t.liveAlDhafraTipTitle}
            content={t.liveAlDhafraTipBody}
            preferredSide="bottom"
          >
            <button
              type="button"
              onClick={() => onToggleShamal(false)}
              data-testid="weather-live-btn"
              className={`cursor-pointer rounded-[3px] px-2.5 py-1 text-[11px] font-medium transition-colors ${
                !shamalOverride
                  ? "bg-[#181C26] text-[#F3F4F6] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]"
                  : "text-[#94A3B8] hover:text-[#F3F4F6]"
              }`}
            >
              {t.liveAlDhafra}
            </button>
          </SandTooltip>

          <SandTooltip
            title={t.shamalGustTipTitle}
            content={t.shamalGustTipBody}
            preferredSide="bottom"
          >
            <button
              type="button"
              onClick={() => onToggleShamal(true)}
              data-testid="weather-shamal-btn"
              className={`cursor-pointer rounded-[3px] px-2.5 py-1 text-[11px] font-medium transition-colors ${
                shamalOverride
                  ? "bg-[#F59E0B]/20 text-[#F59E0B]"
                  : "text-[#94A3B8] hover:text-[#F59E0B]"
              }`}
            >
              {t.shamalGust}
            </button>
          </SandTooltip>
        </div>
      </div>

      {/* Right Language Toggle, Guide & Export Actions */}
      <div className="flex shrink-0 items-center gap-2">
        {/* Segmented EN | عربي Toggle */}
        <div
          data-testid="lang-toggle"
          className="flex items-center rounded border border-white/[0.09] bg-[#08090C] p-0.5 text-[11px] font-medium"
        >
          <button
            type="button"
            onClick={() => setLang("en")}
            data-testid="lang-en-btn"
            aria-pressed={lang === "en"}
            className={`cursor-pointer rounded-[3px] px-2 py-0.5 tabular-mono transition-colors ${
              lang === "en"
                ? "bg-[#181C26] text-[#10B981] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]"
                : "text-[#94A3B8] hover:text-[#F3F4F6]"
            }`}
          >
            EN
          </button>
          <button
            type="button"
            onClick={() => setLang("ar")}
            data-testid="lang-ar-btn"
            aria-pressed={lang === "ar"}
            className={`cursor-pointer rounded-[3px] px-2 py-0.5 transition-colors ${
              lang === "ar"
                ? "bg-[#181C26] text-[#10B981] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]"
                : "text-[#94A3B8] hover:text-[#F3F4F6]"
            }`}
          >
            عربي
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenGuide}
          data-testid="open-guide-btn"
          title={t.guide}
          className="flex cursor-pointer items-center gap-1.5 rounded border border-white/[0.09] bg-[#181C26] px-2.5 py-1 text-[12px] font-medium text-[#CBD5E1] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] transition-colors hover:border-[#10B981]/50 hover:bg-[#202634] hover:text-white"
        >
          <span
            aria-hidden="true"
            className="flex h-4 w-4 items-center justify-center rounded-full border border-[#F59E0B]/50 bg-[#F59E0B]/12 text-[10px] font-semibold text-[#F59E0B] tabular-mono"
          >
            ?
          </span>
          <span className="hidden md:inline">{t.guide}</span>
        </button>

        <div className="flex items-center overflow-hidden rounded border border-white/[0.1] bg-[#181C26] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]">
          <button
            type="button"
            disabled={!simulation}
            onClick={onExportCsv}
            data-testid="export-site-spec-btn"
            className="cursor-pointer px-2.5 py-1 text-[11.5px] font-medium text-[#F3F4F6] transition-colors hover:bg-[#10B981]/18 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            {t.exportSiteSpec}
          </button>
          <button
            type="button"
            disabled={!simulation}
            onClick={onExportJson}
            title="Download JSON Bill of Materials"
            className="cursor-pointer border-l border-white/[0.08] bg-[#141821] px-2 py-1 text-[11px] font-medium text-[#94A3B8] tabular-mono transition-colors hover:bg-[#202634] hover:text-[#F3F4F6] disabled:cursor-not-allowed disabled:opacity-40"
          >
            JSON
          </button>
        </div>
      </div>
    </header>
  );
};
