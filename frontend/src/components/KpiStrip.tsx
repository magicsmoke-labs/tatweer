import React from "react";
import type { SimulationResponse } from "../types/simulation";

interface KpiStripProps {
  simulation: SimulationResponse | null;
}

export const KpiStrip: React.FC<KpiStripProps> = ({ simulation }) => {
  const kpis = simulation?.kpis;
  const isOptimal = simulation?.site.design_id === "cross_lattice";

  return (
    <section
      aria-label="Key Protection Metrics"
      className="grid grid-cols-1 gap-3 sm:grid-cols-2"
    >
      {/* KPI 1: Sand blocked */}
      <div className="rounded-md border border-[#1E2430] bg-[#11141B] p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]">
        <div className="text-[12px] font-medium text-[#94A3B8]">
          Sand blocked
        </div>
        <div
          className="mt-2 flex items-baseline gap-1.5 text-[26px] font-semibold leading-none tracking-tight text-[#F3F4F6] tabular-mono"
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
          <span className="truncate">Capture efficiency</span>
          <span
            className={`shrink-0 font-medium tabular-mono ${
              isOptimal ? "text-[#10B981]" : "text-[#F59E0B]"
            }`}
          >
            {kpis ? `${kpis.capture_efficiency_pct.toFixed(1)}%` : "—"}
          </span>
        </div>
      </div>

      {/* KPI 2: Palm waste repurposed */}
      <div className="rounded-md border border-[#1E2430] bg-[#11141B] p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]">
        <div className="text-[12px] font-medium text-[#94A3B8]">
          Palm waste repurposed
        </div>
        <div
          className="mt-2 flex items-baseline gap-1.5 text-[26px] font-semibold leading-none tracking-tight text-[#F3F4F6] tabular-mono"
          data-testid="kpi-palm-waste"
        >
          <span>{kpis ? kpis.palm_waste_tonnes.toFixed(1) : "—"}</span>
          <span className="text-[13px] font-normal text-[#64748B]">t</span>
        </div>
        <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px] text-[#94A3B8]">
          <span className="truncate">Date palms pruned</span>
          <span className="shrink-0 font-medium text-[#CBD5E1] tabular-mono">
            {kpis ? kpis.equivalent_palms_pruned.toLocaleString() : "—"}
          </span>
        </div>
      </div>

      {/* KPI 3: Clearing cost & CO2 saved */}
      <div className="rounded-md border border-[#1E2430] bg-[#11141B] p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]">
        <div className="text-[12px] font-medium text-[#94A3B8]">
          Clearing cost &amp; CO₂ saved
        </div>
        <div
          className="mt-2 flex items-baseline gap-1.5 text-[24px] font-semibold leading-none tracking-tight text-[#F3F4F6] tabular-mono"
          data-testid="kpi-cost-saved"
        >
          {kpis ? `AED ${Math.round(kpis.cost_saved_aed).toLocaleString()}` : "—"}
        </div>
        <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px] text-[#94A3B8]">
          <span className="truncate">CO₂ avoided</span>
          <span className="shrink-0 font-medium text-[#10B981] tabular-mono">
            {kpis
              ? `${Math.round(kpis.co2_avoided_kg).toLocaleString()} kg`
              : "—"}
          </span>
        </div>
      </div>

      {/* KPI 4: Leeward sheltered zone */}
      <div className="rounded-md border border-[#1E2430] bg-[#11141B] p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]">
        <div className="text-[12px] font-medium text-[#94A3B8]">
          Leeward sheltered zone
        </div>
        <div
          className={`mt-2 flex items-baseline gap-1.5 text-[26px] font-semibold leading-none tracking-tight tabular-mono ${
            isOptimal ? "text-[#10B981]" : "text-[#F59E0B]"
          }`}
          data-testid="kpi-sheltered-zone"
        >
          {kpis ? `${kpis.sheltered_zone_m.toFixed(1)} m` : "—"}
        </div>
        <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px] text-[#94A3B8]">
          <span className="truncate">Downwind reach</span>
          <span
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
