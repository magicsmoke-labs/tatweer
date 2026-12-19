import React, { useEffect, useRef, useState } from "react";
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
  const { lang, isRtl, setLang, t } = useLanguage();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const menuBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (
        menuRef.current &&
        !menuRef.current.contains(target) &&
        menuBtnRef.current &&
        !menuBtnRef.current.contains(target)
      ) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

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
      className="fixed inset-x-0 top-0 z-30 flex h-12 sm:h-14 flex-nowrap items-center justify-between gap-1.5 sm:gap-2 border-b border-white/[0.08] bg-[#0B0D12]/90 px-2.5 sm:px-3.5 min-w-0 backdrop-blur-md shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]"
    >
      {/* Left Brand */}
      <div className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden">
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
        <h1 className="flex min-w-0 items-baseline gap-1.5 overflow-hidden whitespace-nowrap text-[13px] sm:text-[13.5px] font-semibold tracking-tight text-[#F3F4F6]">
          <span className="shrink-0">SITR</span>
          <span className="shrink-0 font-medium text-[#10B981]" dir="rtl">
            (سِتْر)
          </span>
          <span className="hidden shrink-0 text-[#475569] lg:inline">·</span>
          <span className="hidden min-w-0 truncate font-normal text-[#CBD5E1] lg:inline">
            {t.brandSubtitle}
          </span>
        </h1>
        <span className="hidden shrink-0 whitespace-nowrap rounded border border-white/[0.08] bg-[#181C26] px-2 py-0.5 text-[10.5px] font-medium text-[#94A3B8] xl:inline-flex">
          {t.trackBadge}
        </span>
      </div>

      {/* Center Live Regional Status & Weather Regime Switch */}
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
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
          className="hidden shrink-0 lg:inline-flex"
        >
          <div
            data-testid="data-source-pill"
            className={`flex shrink-0 cursor-help items-center gap-1.5 whitespace-nowrap rounded border px-2 py-1 text-[10px] font-semibold tracking-wider tabular-mono ${
              isLiveTelemetry
                ? "border-[#10B981]/35 bg-[#10B981]/10 text-[#10B981]"
                : "border-[#F59E0B]/35 bg-[#F59E0B]/10 text-[#F59E0B]"
            }`}
          >
            <span
              className={`inline-block h-1.5 w-1.5 shrink-0 rounded-full ${
                isLiveTelemetry ? "animate-pulse bg-[#10B981]" : "bg-[#F59E0B]"
              }`}
            />
            <span className="2xl:hidden">
              {isLiveTelemetry ? t.liveShort : t.cachedShort}
            </span>
            <span className="hidden 2xl:inline">
              {isLiveTelemetry ? t.liveTelemetry : t.cachedTelemetry}
            </span>
          </div>
        </SandTooltip>

        <div
          data-testid="regional-sector-status"
          className={`hidden shrink-0 items-center gap-1.5 whitespace-nowrap rounded border px-2 py-1 text-[10.5px] font-semibold tracking-wider tabular-mono md:flex ${statusPillTone}`}
        >
          <span
            className={`inline-block h-1.5 w-1.5 shrink-0 rounded-full ${statusDotTone} ${
              isAlert ? "animate-pulse" : ""
            }`}
          />
          <span>{loading ? t.syncing : statusText}</span>
          <span className="text-white/25">|</span>
          <span
            dir="ltr"
            className="font-medium text-[#F3F4F6]"
            data-testid="regional-peak-wind"
          >
            {peakRegionalWindMs.toFixed(1)} m/s
          </span>
        </div>

        {/* Live vs 15 m/s NW Shamal Gust Toggle (Always Visible Across All Widths) */}
        <div className="flex shrink-0 items-center rounded border border-white/[0.08] bg-[#08090C] p-0.5">
          <SandTooltip
            title={t.liveAlDhafraTipTitle}
            content={t.liveAlDhafraTipBody}
            preferredSide="bottom"
            className="shrink-0"
          >
            <button
              type="button"
              onClick={() => onToggleShamal(false)}
              data-testid="weather-live-btn"
              className={`shrink-0 cursor-pointer whitespace-nowrap rounded-[3px] px-2 sm:px-2.5 py-1 text-[10.5px] sm:text-[11px] font-medium transition-colors ${
                !shamalOverride
                  ? "bg-[#181C26] text-[#F3F4F6] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]"
                  : "text-[#94A3B8] hover:text-[#F3F4F6]"
              }`}
            >
              <span className="md:hidden">{t.liveAlDhafraShort}</span>
              <span className="hidden md:inline">{t.liveAlDhafra}</span>
            </button>
          </SandTooltip>

          <SandTooltip
            title={t.shamalGustTipTitle}
            content={t.shamalGustTipBody}
            preferredSide="bottom"
            className="shrink-0"
          >
            <button
              type="button"
              onClick={() => onToggleShamal(true)}
              data-testid="weather-shamal-btn"
              className={`shrink-0 cursor-pointer whitespace-nowrap rounded-[3px] px-2 sm:px-2.5 py-1 text-[10.5px] sm:text-[11px] font-medium transition-colors ${
                shamalOverride
                  ? "bg-[#F59E0B]/20 text-[#F59E0B]"
                  : "text-[#94A3B8] hover:text-[#F59E0B]"
              }`}
            >
              <span className="md:hidden">{t.shamalGustShort}</span>
              <span className="hidden md:inline 2xl:hidden">
                {t.shamalGustCompact}
              </span>
              <span className="hidden 2xl:inline">{t.shamalGust}</span>
            </button>
          </SandTooltip>
        </div>
      </div>

      {/* Right Language Toggle, Desktop Guide/Export & Mobile Overflow Menu */}
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        {/* Segmented EN | عربي Toggle */}
        <div
          data-testid="lang-toggle"
          className="flex shrink-0 items-center whitespace-nowrap rounded border border-white/[0.09] bg-[#08090C] p-0.5 text-[10.5px] sm:text-[11px] font-medium"
        >
          <button
            type="button"
            onClick={() => setLang("en")}
            data-testid="lang-en-btn"
            aria-pressed={lang === "en"}
            className={`shrink-0 cursor-pointer whitespace-nowrap rounded-[3px] px-1.5 sm:px-2 py-0.5 tabular-mono transition-colors ${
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
            className={`shrink-0 cursor-pointer whitespace-nowrap rounded-[3px] px-1.5 sm:px-2 py-0.5 transition-colors ${
              lang === "ar"
                ? "bg-[#181C26] text-[#10B981] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]"
                : "text-[#94A3B8] hover:text-[#F3F4F6]"
            }`}
          >
            عربي
          </button>
        </div>

        {/* Desktop Guide & Export Actions */}
        <div className="hidden shrink-0 items-center gap-1.5 md:flex">
          <button
            type="button"
            onClick={onOpenGuide}
            data-testid="open-guide-btn"
            title={t.guide}
            className="flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded border border-white/[0.09] bg-[#181C26] px-2 py-1 text-[11.5px] font-medium text-[#CBD5E1] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] transition-colors hover:border-[#10B981]/50 hover:bg-[#202634] hover:text-white"
          >
            <span
              aria-hidden="true"
              className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-[#F59E0B]/50 bg-[#F59E0B]/12 text-[10px] font-semibold text-[#F59E0B] tabular-mono"
            >
              ?
            </span>
            <span className="hidden xl:inline">{t.guide}</span>
          </button>

          <div className="flex shrink-0 items-center overflow-hidden whitespace-nowrap rounded border border-white/[0.1] bg-[#181C26] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]">
            <button
              type="button"
              disabled={!simulation}
              onClick={onExportCsv}
              data-testid="export-site-spec-btn"
              className="shrink-0 cursor-pointer whitespace-nowrap px-2.5 py-1 text-[11.5px] font-medium text-[#F3F4F6] transition-colors hover:bg-[#10B981]/18 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              <span className="xl:hidden">{t.exportShort}</span>
              <span className="hidden xl:inline">{t.exportSiteSpec}</span>
            </button>
            <button
              type="button"
              disabled={!simulation}
              onClick={onExportJson}
              title="Download JSON Bill of Materials"
              className="shrink-0 cursor-pointer whitespace-nowrap border-l border-white/[0.08] bg-[#141821] px-2 py-1 text-[11px] font-medium text-[#94A3B8] tabular-mono transition-colors hover:bg-[#202634] hover:text-[#F3F4F6] disabled:cursor-not-allowed disabled:opacity-40"
            >
              JSON
            </button>
          </div>
        </div>

        {/* Mobile Compact Overflow Menu Button (< 768px) */}
        <button
          ref={menuBtnRef}
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          data-testid="mobile-overflow-btn"
          aria-expanded={menuOpen}
          aria-label={t.moreActions}
          className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded border border-white/[0.1] bg-[#181C26] text-[15px] leading-none text-[#CBD5E1] transition-colors hover:border-[#10B981]/50 hover:text-white md:hidden"
        >
          ⋯
        </button>
      </div>

      {/* Mobile Overflow Dropdown */}
      {menuOpen && (
        <div
          ref={menuRef}
          dir={isRtl ? "rtl" : "ltr"}
          data-testid="mobile-overflow-menu"
          className="fixed right-2.5 top-[calc(var(--hud-header-h)+6px)] z-50 w-56 overflow-hidden rounded-md border border-white/[0.12] bg-[#0B0D12]/96 backdrop-blur-md shadow-hud-float md:hidden"
        >
          <div className="border-b border-white/[0.07] px-3 py-2">
            <div className="flex items-center justify-between gap-2 text-[10px] font-semibold tracking-wider tabular-mono">
              <span
                className={
                  isLiveTelemetry ? "text-[#10B981]" : "text-[#F59E0B]"
                }
              >
                {isLiveTelemetry ? t.liveShort : t.cachedShort}
              </span>
              <span dir="ltr" className="text-[#F3F4F6]">
                {peakRegionalWindMs.toFixed(1)} m/s
              </span>
            </div>
            <div className="mt-1 flex items-center gap-1.5 text-[11px] font-medium text-[#CBD5E1]">
              <span
                className={`inline-block h-1.5 w-1.5 rounded-full ${statusDotTone}`}
              />
              <span>{loading ? t.syncing : statusText}</span>
            </div>
          </div>

          <div className="flex flex-col p-1.5 text-[12px]">
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onOpenGuide();
              }}
              data-testid="mobile-guide-btn"
              className="flex min-h-[40px] w-full cursor-pointer items-center gap-2 rounded px-2.5 py-2 text-start text-[#F3F4F6] transition-colors hover:bg-[#181C26]"
            >
              <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-[#F59E0B]/50 bg-[#F59E0B]/12 text-[10px] font-semibold text-[#F59E0B] tabular-mono">
                ?
              </span>
              <span>{t.guide}</span>
            </button>
            <button
              type="button"
              disabled={!simulation}
              onClick={() => {
                setMenuOpen(false);
                onExportCsv();
              }}
              data-testid="mobile-export-csv-btn"
              className="flex min-h-[40px] w-full cursor-pointer items-center justify-between rounded px-2.5 py-2 text-start text-[#F3F4F6] transition-colors hover:bg-[#181C26] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <span>{t.exportCsv}</span>
            </button>
            <button
              type="button"
              disabled={!simulation}
              onClick={() => {
                setMenuOpen(false);
                onExportJson();
              }}
              data-testid="mobile-export-json-btn"
              className="flex min-h-[40px] w-full cursor-pointer items-center justify-between rounded px-2.5 py-2 text-start text-[#CBD5E1] transition-colors hover:bg-[#181C26] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <span>{t.exportJson}</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
