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
      className="grid grid-cols-1 divide-y divide-[#22262E] rounded-sm border border-[#22262E] bg-[#111317] sm:grid-cols-2 sm:divide-y-0 xl:grid-cols-4 xl:divide-x"
    >
      {/* KPI 1: Sand Blocked */}
      <div className="px-4 py-3 sm:border-b sm:border-r sm:border-[#22262E] xl:border-b-0 xl:border-r-0">
        <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[#8B949E]">
          <span>Sand Blocked (t/yr)</span>
          <span className="tabular-mono text-[#6E7681]">ANNUAL</span>
        </div>
        <div
          className="mt-1.5 text-[26px] font-semibold leading-none tracking-tight text-[#F3F4F6] tabular-mono"
          data-testid="kpi-sand-blocked"
        >
          {kpis
            ? Math.round(kpis.sand_blocked_tonnes_yr).toLocaleString()
            : "—"}
        </div>
        <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#8B949E] tabular-mono">
          <span>CAPTURE EFFICIENCY</span>
          <span className={isOptimal ? "text-[#10B981]" : "text-[#F59E0B]"}>
            {kpis ? `${kpis.capture_efficiency_pct.toFixed(1)}%` : "—"}
          </span>
        </div>
      </div>

      {/* KPI 2: Palm Waste Repurposed */}
      <div className="px-4 py-3 sm:border-b sm:border-[#22262E] xl:border-b-0">
        <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[#8B949E]">
          <span>Palm Waste Repurposed (t)</span>
          <span className="tabular-mono text-[#6E7681]">CIRCULAR</span>
        </div>
        <div
          className="mt-1.5 text-[26px] font-semibold leading-none tracking-tight text-[#F3F4F6] tabular-mono"
          data-testid="kpi-palm-waste"
        >
          {kpis ? kpis.palm_waste_tonnes.toFixed(1) : "—"}
        </div>
        <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#8B949E] tabular-mono">
          <span>AL DHAFRA PALMS</span>
          <span className="text-[#F3F4F6]">
            {kpis
              ? `${kpis.equivalent_palms_pruned.toLocaleString()} PRUNED`
              : "—"}
          </span>
        </div>
      </div>

      {/* KPI 3: Cost & CO2 Saved */}
      <div className="px-4 py-3 sm:border-r sm:border-[#22262E] xl:border-r-0">
        <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[#8B949E]">
          <span>Cost &amp; CO₂ Saved (AED / kg)</span>
          <span className="tabular-mono text-[#6E7681]">AVOIDED</span>
        </div>
        <div
          className="mt-1.5 text-[26px] font-semibold leading-none tracking-tight text-[#F3F4F6] tabular-mono"
          data-testid="kpi-cost-saved"
        >
          {kpis ? `AED ${Math.round(kpis.cost_saved_aed).toLocaleString()}` : "—"}
        </div>
        <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#8B949E] tabular-mono">
          <span>CARBON AVOIDED</span>
          <span className="text-[#10B981]">
            {kpis
              ? `${Math.round(kpis.co2_avoided_kg).toLocaleString()} kg CO₂`
              : "—"}
          </span>
        </div>
      </div>

      {/* KPI 4: Sheltered Zone */}
      <div className="px-4 py-3">
        <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[#8B949E]">
          <span>Sheltered Zone (m)</span>
          <span className="tabular-mono text-[#6E7681]">LEEWARD</span>
        </div>
        <div
          className={`mt-1.5 text-[26px] font-semibold leading-none tracking-tight tabular-mono ${
            isOptimal ? "text-[#10B981]" : "text-[#F59E0B]"
          }`}
          data-testid="kpi-sheltered-zone"
        >
          {kpis ? `${kpis.sheltered_zone_m.toFixed(1)} m` : "—"}
        </div>
        <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#8B949E] tabular-mono">
          <span>EFFECTIVE REACH</span>
          <span className={isOptimal ? "text-[#10B981]" : "text-[#F3F4F6]"}>
            {kpis ? `${kpis.sheltered_zone_h.toFixed(1)}H DOWNWIND` : "—"}
          </span>
        </div>
      </div>
    </section>
  );
};
