import React from "react";
import { useLanguage } from "../i18n";
import type { SimulationResponse } from "../types/simulation";
import { SandTooltip } from "./SandTooltip";

interface KpiStripProps {
  simulation: SimulationResponse | null;
  isUpdating?: boolean;
}

export const KpiStrip: React.FC<KpiStripProps> = ({
  simulation,
  isUpdating = false,
}) => {
  const { isRtl, t } = useLanguage();
  const kpis = simulation?.kpis;
  const isOptimal = simulation?.site.design_id === "cross_lattice";
  const valueFadeClass = isUpdating
    ? "opacity-60 transition-opacity duration-200"
    : "opacity-100 transition-opacity duration-200";

  return (
    <section
      dir={isRtl ? "rtl" : "ltr"}
      aria-label="Key Protection Metrics"
      className={`grid grid-cols-2 gap-2.5 sm:gap-3 ${valueFadeClass}`}
    >
      {/* KPI 1: Sand blocked */}
      <div className="rounded-md border border-[#1E2430] bg-[#11141B] p-3 sm:p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]">
        <div className="text-[12px] font-medium text-[#94A3B8]">
          <SandTooltip
            title={t.tooltips.sandBlockedTitle}
            content={t.tooltips.sandBlockedBody}
            preferredSide="bottom"
            underline
          >
            <span data-testid="kpi-label-sand-blocked">{t.sandBlocked}</span>
          </SandTooltip>
        </div>
        <div
          dir="ltr"
          className="mt-2 flex items-baseline gap-1.5 text-[20px] sm:text-[25px] font-semibold leading-none tracking-tight text-[#F3F4F6] tabular-mono"
          data-testid="kpi-sand-blocked"
        >
          <span>
            {kpis
              ? Math.round(kpis.sand_blocked_tonnes_yr).toLocaleString()
              : "—"}
          </span>
          <span className="text-[13px] font-normal text-[#64748B]">t/yr</span>
        </div>
        <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px] text-[#94A3B8]">
          <span className="truncate">{t.captureEfficiency}</span>
          <span
            dir="ltr"
            className={`shrink-0 font-medium tabular-mono ${
              isOptimal ? "text-[#10B981]" : "text-[#F59E0B]"
            }`}
          >
            {kpis ? `${kpis.capture_efficiency_pct.toFixed(1)}%` : "—"}
          </span>
        </div>
      </div>

      {/* KPI 2: Palm waste repurposed */}
      <div className="rounded-md border border-[#1E2430] bg-[#11141B] p-3 sm:p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]">
        <div className="text-[12px] font-medium text-[#94A3B8]">
          <SandTooltip
            title={t.tooltips.palmWasteTitle}
            content={t.tooltips.palmWasteBody}
            preferredSide="bottom"
            underline
          >
            <span>{t.palmWasteRepurposed}</span>
          </SandTooltip>
        </div>
        <div
          dir="ltr"
          className="mt-2 flex items-baseline gap-1.5 text-[20px] sm:text-[25px] font-semibold leading-none tracking-tight text-[#F3F4F6] tabular-mono"
          data-testid="kpi-palm-waste"
        >
          <span>{kpis ? kpis.palm_waste_tonnes.toFixed(1) : "—"}</span>
          <span className="text-[13px] font-normal text-[#64748B]">t</span>
        </div>
        <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px] text-[#94A3B8]">
          <span className="truncate">{t.datePalmsPruned}</span>
          <span
            dir="ltr"
            className="shrink-0 font-medium text-[#CBD5E1] tabular-mono"
          >
            {kpis ? kpis.equivalent_palms_pruned.toLocaleString() : "—"}
          </span>
        </div>
      </div>

      {/* KPI 3: Clearing cost & CO2 saved */}
      <div className="rounded-md border border-[#1E2430] bg-[#11141B] p-3 sm:p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]">
        <div className="text-[12px] font-medium text-[#94A3B8]">
          <SandTooltip
            title={t.tooltips.costSavedTitle}
            content={t.tooltips.costSavedBody}
            underline
          >
            <span>{t.clearingCostSaved}</span>
          </SandTooltip>
        </div>
        <div
          dir="ltr"
          className="mt-2 flex items-baseline gap-1.5 text-[18px] sm:text-[23px] font-semibold leading-none tracking-tight text-[#F3F4F6] tabular-mono"
          data-testid="kpi-cost-saved"
        >
          {kpis ? `AED ${Math.round(kpis.cost_saved_aed).toLocaleString()}` : "—"}
        </div>
        <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px] text-[#94A3B8]">
          <span className="truncate">{t.co2Avoided}</span>
          <span
            dir="ltr"
            className="shrink-0 font-medium text-[#10B981] tabular-mono"
          >
            {kpis
              ? `${Math.round(kpis.co2_avoided_kg).toLocaleString()} kg`
              : "—"}
          </span>
        </div>
      </div>

      {/* KPI 4: Leeward sheltered zone */}
      <div className="rounded-md border border-[#1E2430] bg-[#11141B] p-3 sm:p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]">
        <div className="text-[12px] font-medium text-[#94A3B8]">
          <SandTooltip
            title={t.tooltips.shelteredZoneTitle}
            content={t.tooltips.shelteredZoneBody}
            underline
          >
            <span data-testid="kpi-label-sheltered-zone">
              {t.leewardShelteredZone}
            </span>
          </SandTooltip>
        </div>
        <div
          dir="ltr"
          className={`mt-2 flex items-baseline gap-1.5 text-[20px] sm:text-[25px] font-semibold leading-none tracking-tight tabular-mono ${
            isOptimal ? "text-[#10B981]" : "text-[#F59E0B]"
          }`}
          data-testid="kpi-sheltered-zone"
        >
          {kpis ? `${kpis.sheltered_zone_m.toFixed(1)} m` : "—"}
        </div>
        <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px] text-[#94A3B8]">
          <span className="truncate">{t.downwindReach}</span>
          <span
            dir="ltr"
            className={`shrink-0 font-medium tabular-mono ${
              isOptimal ? "text-[#10B981]" : "text-[#CBD5E1]"
            }`}
          >
            {kpis ? `${kpis.sheltered_zone_h.toFixed(1)}H` : "—"}
          </span>
        </div>
      </div>
    </section>
  );
};
