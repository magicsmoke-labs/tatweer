import React, { useState } from "react";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useLanguage } from "../i18n";
import type { BarrierDesignPreset, SimulationResponse } from "../types/simulation";
import { SandTooltip } from "./SandTooltip";

interface DownwindProfileChartProps {
  simulation: SimulationResponse | null;
  activeDesign?: BarrierDesignPreset | null;
}

interface CustomTooltipPayloadItem {
  name?: string;
  value?: number;
  color?: string;
  dataKey?: string;
}

interface CustomTooltipProps {
  active?: boolean;
  label?: number;
  payload?: CustomTooltipPayloadItem[];
  barrierHeightM: number;
  compareMode: boolean;
  compareMetric: "velocity" | "deposition";
}

const ProfileTooltip: React.FC<CustomTooltipProps> = ({
  active,
  label,
  payload,
  barrierHeightM,
  compareMode,
  compareMetric,
}) => {
  if (!active || !payload || payload.length === 0 || label === undefined) {
    return null;
  }
  const distM = (label * barrierHeightM).toFixed(1);
  return (
    <div className="rounded-md border border-white/[0.1] bg-[#08090C]/95 px-3 py-2 text-[11px] backdrop-blur-md shadow-hud-float">
      <div className="mb-1.5 border-b border-white/[0.08] pb-1 font-medium text-[#F3F4F6] tabular-mono">
        {label >= 0 ? `+${label}H` : `${label}H`} · {distM} m
      </div>
      <div className="space-y-1">
        {payload.map((entry) => {
          const isDeposition =
            (compareMode && compareMetric === "deposition") ||
            entry.dataKey === "selected_deposition_pct";
          const formatted =
            typeof entry.value === "number"
              ? isDeposition
                ? `${entry.value.toFixed(1)}%`
                : `${entry.value.toFixed(3)} u/u₀`
              : "—";
          return (
            <div
              key={entry.dataKey ?? entry.name}
              className="flex items-center justify-between gap-4"
            >
              <span className="flex items-center gap-1.5 text-[#94A3B8]">
                <span
                  className="inline-block h-2 w-2 rounded-full"
                  style={{ backgroundColor: entry.color }}
                />
                {entry.name}
              </span>
              <span className="font-semibold text-[#F3F4F6] tabular-mono">
                {formatted}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const DownwindProfileChart: React.FC<DownwindProfileChartProps> = ({
  simulation,
  activeDesign,
}) => {
  const { isRtl, t } = useLanguage();
  const [compareAll, setCompareAll] = useState<boolean>(false);
  const [compareMetric, setCompareMetric] = useState<"velocity" | "deposition">(
    "velocity"
  );
  const [hiddenSeries, setHiddenSeries] = useState<Record<string, boolean>>({});

  const toggleSeries = (key: string) => {
    setHiddenSeries((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const barrierHeightM = simulation?.site.barrier_height_m ?? 1.5;
  const chartData = (simulation?.downwind_profile ?? []).map((pt) => ({
    ...pt,
    selected_deposition_pct: Number((pt.selected_deposition * 100).toFixed(1)),
    dense_weave_deposition_pct: Number((pt.dense_weave_deposition * 100).toFixed(1)),
    cross_lattice_deposition_pct: Number(
      (pt.cross_lattice_deposition * 100).toFixed(1)
    ),
    spaced_vertical_deposition_pct: Number(
      (pt.spaced_vertical_deposition * 100).toFixed(1)
    ),
    control_deposition_pct: 0,
  }));

  const shelteredMap = simulation?.design_comparison_sheltered_h;

  const singlePills = [
    { key: "velocity", label: "Wind velocity (u/u₀)", color: "#10B981" },
    { key: "deposition", label: "Sand capture (%)", color: "#F59E0B" },
  ];

  const comparePills = [
    {
      key: "cross_lattice",
      label: `Cross-Lattice 40% (${shelteredMap?.cross_lattice.toFixed(1) ?? "14.8"}H)`,
      color: "#10B981",
    },
    {
      key: "dense_weave",
      label: `Dense Weave 22% (${shelteredMap?.dense_weave.toFixed(1) ?? "6.8"}H)`,
      color: "#F59E0B",
    },
    {
      key: "spaced_vertical",
      label: `Spaced Vertical 56% (${shelteredMap?.spaced_vertical.toFixed(1) ?? "9.2"}H)`,
      color: "#F3F4F6",
    },
    {
      key: "control",
      label: "Control 100% (0.0H)",
      color: "#64748B",
    },
  ];

  return (
    <section className="flex flex-col rounded-md border border-[#1E2430] bg-[#11141B] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]">
      {/* Header */}
      <div
        dir={isRtl ? "rtl" : "ltr"}
        className="flex flex-wrap items-start justify-between gap-2.5 px-4 pt-3.5 pb-2.5"
      >
        <div>
          <h2 className="text-[13px] font-semibold text-[#F3F4F6]">
            <SandTooltip
              title={t.wakeChartTitle}
              content="Side-view slice of wind speed from 5 fence-heights upwind (−5H) to 20 fence-heights downwind (+20H). A wider, smoother dip in the green curve means longer-distance sand protection."
              underline
            >
              <span data-testid="chart-title-wake">{t.wakeChartTitle}</span>
            </SandTooltip>
          </h2>
          <p className="mt-0.5 text-[11px] text-[#94A3B8]">
            {compareAll
              ? "Overlaid comparison across all barrier porosities vs. open desert baseline"
              : `${simulation?.site.design_name ?? "Cross-Lattice"} (${
                  simulation?.site.porosity_pct ?? 40
                }% porosity)${
                  activeDesign
                    ? ` · ${activeDesign.tke_rating} · ${activeDesign.burial_risk}`
                    : ""
                }`}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {compareAll && (
            <div className="flex rounded border border-white/[0.08] bg-[#08090C] p-0.5 text-[11px] font-medium">
              <button
                type="button"
                onClick={() => setCompareMetric("velocity")}
                className={`cursor-pointer rounded-[3px] px-2 py-0.5 transition-colors ${
                  compareMetric === "velocity"
                    ? "bg-[#181C26] text-[#F3F4F6]"
                    : "text-[#94A3B8] hover:text-[#F3F4F6]"
                }`}
              >
                Velocity
              </button>
              <button
                type="button"
                onClick={() => setCompareMetric("deposition")}
                className={`cursor-pointer rounded-[3px] px-2 py-0.5 transition-colors ${
                  compareMetric === "deposition"
                    ? "bg-[#181C26] text-[#F3F4F6]"
                    : "text-[#94A3B8] hover:text-[#F3F4F6]"
                }`}
              >
                Sand capture
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setCompareAll((v) => !v)}
            data-testid="compare-designs-toggle"
            className={`cursor-pointer rounded border px-2.5 py-1 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#10B981] ${
              compareAll
                ? "border-[#10B981]/60 bg-[#10B981]/15 text-[#10B981]"
                : "border-white/[0.08] bg-[#181C26] text-[#F3F4F6] hover:border-[#10B981]/50 hover:bg-[#202634]"
            }`}
          >
            {compareAll ? t.comparingAll3 : t.compareAll3}
          </button>
        </div>
      </div>

      {/* Interactive Legend Pills */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-y border-white/[0.06] bg-[#0B0D13] px-4 py-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {(compareAll ? comparePills : singlePills).map((item) => {
            const isHidden = Boolean(hiddenSeries[item.key]);
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => toggleSeries(item.key)}
                aria-pressed={!isHidden}
                className={`flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-all ${
                  isHidden
                    ? "border-white/[0.05] bg-[#11141B] text-[#64748B] line-through opacity-60"
                    : "border-white/[0.08] bg-[#181C26] text-[#CBD5E1] hover:border-white/[0.16]"
                }`}
              >
                <span
                  className="inline-block h-2 w-2 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                <span className={compareAll ? "tabular-mono text-[10.5px]" : ""}>
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
        <SandTooltip
          title="Shelter Criterion (u/u₀ ≤ 0.725)"
          content="Safe shelter limit: when wind slows to 72.5% or less of open-desert speed, its cubic sand-carrying power drops by over 62%, allowing blowing grains to settle harmlessly before reaching the corridor."
          underline
        >
          <span
            className="text-[10px] text-[#64748B] tabular-mono"
            data-testid="shelter-limit-label"
          >
            0H barrier · u/u₀ ≤ 0.725 shelter
          </span>
        </SandTooltip>
      </div>

      {/* Chart Canvas */}
      <div className="h-[245px] w-full px-2 pt-3 pb-2">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={chartData}
            margin={{ top: 8, right: 14, left: 0, bottom: 2 }}
          >
            <defs>
              <linearGradient id="velEmeraldGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10B981" stopOpacity={0.26} />
                <stop offset="85%" stopColor="#10B981" stopOpacity={0.03} />
                <stop offset="100%" stopColor="#10B981" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="velCompareGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10B981" stopOpacity={0.16} />
                <stop offset="100%" stopColor="#10B981" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="depAmberGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#F59E0B" stopOpacity={0.24} />
                <stop offset="100%" stopColor="#F59E0B" stopOpacity={0.01} />
              </linearGradient>
            </defs>

            <CartesianGrid
              stroke="#1E2430"
              strokeDasharray="2 4"
              vertical={true}
            />
            <XAxis
              dataKey="x_h"
              type="number"
              domain={[-5, 20]}
              ticks={[-5, 0, 5, 10, 15, 20]}
              tickFormatter={(v: number) => (v > 0 ? `+${v}H` : `${v}H`)}
              stroke="#1E2430"
              tick={{
                fill: "#94A3B8",
                fontSize: 10,
                fontFamily: "JetBrains Mono, monospace",
              }}
            />

            {!compareAll ? (
              <>
                <YAxis
                  yAxisId="vel"
                  domain={[0, 1.1]}
                  ticks={[0, 0.25, 0.5, 0.725, 1.0]}
                  tickFormatter={(v: number) => v.toFixed(2)}
                  stroke="#1E2430"
                  width={44}
                  tick={{
                    fill: "#94A3B8",
                    fontSize: 10,
                    fontFamily: "JetBrains Mono, monospace",
                  }}
                />
                <YAxis
                  yAxisId="dep"
                  orientation="right"
                  domain={[0, 100]}
                  ticks={[0, 25, 50, 75, 100]}
                  tickFormatter={(v: number) => `${v}%`}
                  stroke="#1E2430"
                  width={40}
                  tick={{
                    fill: "#94A3B8",
                    fontSize: 10,
                    fontFamily: "JetBrains Mono, monospace",
                  }}
                />
                <ReferenceLine
                  yAxisId="vel"
                  x={0}
                  stroke="#CBD5E1"
                  strokeDasharray="3 3"
                  strokeOpacity={0.45}
                />
                <ReferenceLine
                  yAxisId="vel"
                  y={0.725}
                  stroke="#64748B"
                  strokeDasharray="4 4"
                />
                {!hiddenSeries.deposition && (
                  <Area
                    yAxisId="dep"
                    type="monotone"
                    dataKey="selected_deposition_pct"
                    name="Sand capture"
                    stroke="#F59E0B"
                    strokeWidth={1.6}
                    fill="url(#depAmberGrad)"
                    isAnimationActive={false}
                  />
                )}
                {!hiddenSeries.velocity && (
                  <Area
                    yAxisId="vel"
                    type="monotone"
                    dataKey="selected_u_ratio"
                    name="Wind velocity u/u₀"
                    stroke="#10B981"
                    strokeWidth={2.2}
                    fill="url(#velEmeraldGrad)"
                    isAnimationActive={false}
                  />
                )}
              </>
            ) : compareMetric === "velocity" ? (
              <>
                <YAxis
                  yAxisId="vel"
                  domain={[0, 1.1]}
                  ticks={[0, 0.25, 0.5, 0.725, 1.0]}
                  tickFormatter={(v: number) => v.toFixed(2)}
                  stroke="#1E2430"
                  width={44}
                  tick={{
                    fill: "#94A3B8",
                    fontSize: 10,
                    fontFamily: "JetBrains Mono, monospace",
                  }}
                />
                <ReferenceLine
                  yAxisId="vel"
                  x={0}
                  stroke="#CBD5E1"
                  strokeDasharray="3 3"
                  strokeOpacity={0.45}
                />
                <ReferenceLine
                  yAxisId="vel"
                  y={0.725}
                  stroke="#64748B"
                  strokeDasharray="4 4"
                />
                {!hiddenSeries.control && (
                  <Line
                    yAxisId="vel"
                    type="monotone"
                    dataKey="control_u_ratio"
                    name="Control (100%)"
                    stroke="#64748B"
                    strokeWidth={1.4}
                    strokeDasharray="2 3"
                    dot={false}
                    isAnimationActive={false}
                  />
                )}
                {!hiddenSeries.spaced_vertical && (
                  <Line
                    yAxisId="vel"
                    type="monotone"
                    dataKey="spaced_vertical_u_ratio"
                    name="Spaced Vertical (56%)"
                    stroke="#F3F4F6"
                    strokeWidth={1.6}
                    strokeDasharray="5 3"
                    dot={false}
                    isAnimationActive={false}
                  />
                )}
                {!hiddenSeries.dense_weave && (
                  <Line
                    yAxisId="vel"
                    type="monotone"
                    dataKey="dense_weave_u_ratio"
                    name="Dense Weave (22%)"
                    stroke="#F59E0B"
                    strokeWidth={1.9}
                    dot={false}
                    isAnimationActive={false}
                  />
                )}
                {!hiddenSeries.cross_lattice && (
                  <Area
                    yAxisId="vel"
                    type="monotone"
                    dataKey="cross_lattice_u_ratio"
                    name="Cross-Lattice (40% · Opt)"
                    stroke="#10B981"
                    strokeWidth={2.3}
                    fill="url(#velCompareGrad)"
                    isAnimationActive={false}
                  />
                )}
              </>
            ) : (
              <>
                <YAxis
                  yAxisId="dep"
                  domain={[0, 100]}
                  ticks={[0, 25, 50, 75, 100]}
                  tickFormatter={(v: number) => `${v}%`}
                  stroke="#1E2430"
                  width={44}
                  tick={{
                    fill: "#94A3B8",
                    fontSize: 10,
                    fontFamily: "JetBrains Mono, monospace",
                  }}
                />
                <ReferenceLine
                  yAxisId="dep"
                  x={0}
                  stroke="#CBD5E1"
                  strokeDasharray="3 3"
                  strokeOpacity={0.45}
                />
                {!hiddenSeries.control && (
                  <Line
                    yAxisId="dep"
                    type="monotone"
                    dataKey="control_deposition_pct"
                    name="Control (100%)"
                    stroke="#64748B"
                    strokeWidth={1.3}
                    strokeDasharray="2 3"
                    dot={false}
                    isAnimationActive={false}
                  />
                )}
                {!hiddenSeries.spaced_vertical && (
                  <Line
                    yAxisId="dep"
                    type="monotone"
                    dataKey="spaced_vertical_deposition_pct"
                    name="Spaced Vertical (56%)"
                    stroke="#F3F4F6"
                    strokeWidth={1.6}
                    strokeDasharray="5 3"
                    dot={false}
                    isAnimationActive={false}
                  />
                )}
                {!hiddenSeries.dense_weave && (
                  <Line
                    yAxisId="dep"
                    type="monotone"
                    dataKey="dense_weave_deposition_pct"
                    name="Dense Weave (22% · Self-Burial)"
                    stroke="#F59E0B"
                    strokeWidth={1.9}
                    dot={false}
                    isAnimationActive={false}
                  />
                )}
                {!hiddenSeries.cross_lattice && (
                  <Area
                    yAxisId="dep"
                    type="monotone"
                    dataKey="cross_lattice_deposition_pct"
                    name="Cross-Lattice (40% · Opt)"
                    stroke="#10B981"
                    strokeWidth={2.3}
                    fill="url(#velCompareGrad)"
                    isAnimationActive={false}
                  />
                )}
              </>
            )}

            <Tooltip
              content={
                <ProfileTooltip
                  barrierHeightM={barrierHeightM}
                  compareMode={compareAll}
                  compareMetric={compareMetric}
                />
              }
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
};
