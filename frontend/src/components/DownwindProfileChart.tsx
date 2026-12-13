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
import type { SimulationResponse } from "../types/simulation";

interface DownwindProfileChartProps {
  simulation: SimulationResponse | null;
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
    <div className="rounded-sm border border-[#22262E] bg-[#0A0B0D] px-3 py-2 text-[11px] tabular-mono">
      <div className="mb-1.5 border-b border-[#22262E] pb-1 text-[#F3F4F6]">
        {label >= 0 ? `+${label}H` : `${label}H`} ({distM} m)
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
              <span className="flex items-center gap-1.5 text-[#8B949E]">
                <span
                  className="inline-block h-2 w-2"
                  style={{ backgroundColor: entry.color }}
                />
                {entry.name}
              </span>
              <span className="font-semibold text-[#F3F4F6]">{formatted}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const DownwindProfileChart: React.FC<DownwindProfileChartProps> = ({
  simulation,
}) => {
  const [compareAll, setCompareAll] = useState<boolean>(false);
  const [compareMetric, setCompareMetric] = useState<"velocity" | "deposition">(
    "velocity"
  );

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

  return (
    <section className="flex flex-col rounded-sm border border-[#22262E] bg-[#111317]">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#22262E] px-4 py-2.5">
        <div>
          <h2 className="text-[12px] font-semibold uppercase tracking-wider text-[#F3F4F6]">
            2D Downwind Wind &amp; Sand-Capture Profile (−5H to +20H)
          </h2>
          <p className="text-[11px] text-[#8B949E]">
            {compareAll
              ? "Overlaid wake comparison: 40% Cross-Lattice vs. 22% Dense Weave, 56% Spaced Vertical & 100% Control"
              : `Active Barrier: ${simulation?.site.design_name ?? "Cross-Lattice"} (${
                  simulation?.site.porosity_pct ?? 40
                }% Porosity) · Shelter Criterion u/u₀ ≤ 0.725`}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {compareAll && (
            <div className="flex rounded-sm border border-[#22262E] bg-[#0A0B0D] text-[10px] uppercase tracking-wider tabular-mono">
              <button
                type="button"
                onClick={() => setCompareMetric("velocity")}
                className={`px-2 py-1 transition-colors ${
                  compareMetric === "velocity"
                    ? "bg-[#22262E] text-[#F3F4F6]"
                    : "text-[#8B949E] hover:text-[#F3F4F6]"
                }`}
              >
                Wind u/u₀
              </button>
              <button
                type="button"
                onClick={() => setCompareMetric("deposition")}
                className={`border-l border-[#22262E] px-2 py-1 transition-colors ${
                  compareMetric === "deposition"
                    ? "bg-[#22262E] text-[#F3F4F6]"
                    : "text-[#8B949E] hover:text-[#F3F4F6]"
                }`}
              >
                Sand Capture
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setCompareAll((v) => !v)}
            data-testid="compare-designs-toggle"
            className={`rounded-sm border px-2.5 py-1 text-[11px] font-medium uppercase tracking-wider transition-colors ${
              compareAll
                ? "border-[#10B981] bg-[#10B981]/15 text-[#10B981]"
                : "border-[#22262E] bg-[#0A0B0D] text-[#F3F4F6] hover:border-[#10B981]/60"
            }`}
          >
            {compareAll ? "Comparing All 3 Designs" : "Compare All 3 Designs"}
          </button>
        </div>
      </div>

      {/* Legend / Reach Telemetry Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#22262E] bg-[#0D0F13] px-4 py-1.5 text-[10px] uppercase tracking-wider tabular-mono">
        {compareAll ? (
          <div className="flex flex-wrap items-center gap-4">
            <span className="flex items-center gap-1.5 text-[#10B981]">
              <span className="inline-block h-0.5 w-4 bg-[#10B981]" />
              Cross-Lattice 40% ({shelteredMap?.cross_lattice.toFixed(1) ?? "14.8"}H)
            </span>
            <span className="flex items-center gap-1.5 text-[#F59E0B]">
              <span className="inline-block h-0.5 w-4 bg-[#F59E0B]" />
              Dense Weave 22% ({shelteredMap?.dense_weave.toFixed(1) ?? "6.8"}H)
            </span>
            <span className="flex items-center gap-1.5 text-[#F3F4F6]">
              <span className="inline-block w-4 border-t border-dashed border-[#F3F4F6]" />
              Spaced Vertical 56% ({shelteredMap?.spaced_vertical.toFixed(1) ?? "9.2"}H)
            </span>
            <span className="flex items-center gap-1.5 text-[#8B949E]">
              <span className="inline-block w-4 border-t border-dotted border-[#6E7681]" />
              Control 100% (0.0H)
            </span>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-4">
            <span className="flex items-center gap-1.5 text-[#10B981]">
              <span className="inline-block h-0.5 w-4 bg-[#10B981]" />
              Normalized Velocity (u/u₀)
            </span>
            <span className="flex items-center gap-1.5 text-[#F59E0B]">
              <span className="inline-block h-2 w-3 border border-[#F59E0B] bg-[#F59E0B]/20" />
              Sand-Capture Deposition (%)
            </span>
            <span className="flex items-center gap-1.5 text-[#8B949E]">
              <span className="inline-block w-4 border-t border-dashed border-[#6E7681]" />
              Shelter Threshold (0.725 u/u₀)
            </span>
          </div>
        )}
        <span className="text-[#6E7681]">0H = BARRIER PLANE</span>
      </div>

      {/* Chart Canvas */}
      <div className="h-[265px] w-full px-2 py-3">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={chartData}
            margin={{ top: 10, right: 16, left: 0, bottom: 4 }}
          >
            <CartesianGrid
              stroke="#22262E"
              strokeDasharray="2 3"
              vertical={true}
            />
            <XAxis
              dataKey="x_h"
              type="number"
              domain={[-5, 20]}
              ticks={[-5, 0, 5, 10, 15, 20]}
              tickFormatter={(v: number) => (v > 0 ? `+${v}H` : `${v}H`)}
              stroke="#22262E"
              tick={{
                fill: "#8B949E",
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
                  stroke="#22262E"
                  width={44}
                  tick={{
                    fill: "#8B949E",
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
                  stroke="#22262E"
                  width={40}
                  tick={{
                    fill: "#8B949E",
                    fontSize: 10,
                    fontFamily: "JetBrains Mono, monospace",
                  }}
                />
                <ReferenceLine
                  yAxisId="vel"
                  x={0}
                  stroke="#F3F4F6"
                  strokeDasharray="3 3"
                  strokeOpacity={0.5}
                />
                <ReferenceLine
                  yAxisId="vel"
                  y={0.725}
                  stroke="#6E7681"
                  strokeDasharray="4 4"
                />
                <Area
                  yAxisId="dep"
                  type="monotone"
                  dataKey="selected_deposition_pct"
                  name="Sand Capture"
                  stroke="#F59E0B"
                  strokeWidth={1.5}
                  fill="#F59E0B"
                  fillOpacity={0.12}
                  isAnimationActive={false}
                />
                <Line
                  yAxisId="vel"
                  type="monotone"
                  dataKey="selected_u_ratio"
                  name="Wind Velocity u/u₀"
                  stroke="#10B981"
                  strokeWidth={2.2}
                  dot={false}
                  isAnimationActive={false}
                />
              </>
            ) : compareMetric === "velocity" ? (
              <>
                <YAxis
                  yAxisId="vel"
                  domain={[0, 1.1]}
                  ticks={[0, 0.25, 0.5, 0.725, 1.0]}
                  tickFormatter={(v: number) => v.toFixed(2)}
                  stroke="#22262E"
                  width={44}
                  tick={{
                    fill: "#8B949E",
                    fontSize: 10,
                    fontFamily: "JetBrains Mono, monospace",
                  }}
                />
                <ReferenceLine
                  yAxisId="vel"
                  x={0}
                  stroke="#F3F4F6"
                  strokeDasharray="3 3"
                  strokeOpacity={0.5}
                />
                <ReferenceLine
                  yAxisId="vel"
                  y={0.725}
                  stroke="#6E7681"
                  strokeDasharray="4 4"
                />
                <Line
                  yAxisId="vel"
                  type="monotone"
                  dataKey="control_u_ratio"
                  name="Control (100%)"
                  stroke="#6E7681"
                  strokeWidth={1.4}
                  strokeDasharray="2 3"
                  dot={false}
                  isAnimationActive={false}
                />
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
                <Line
                  yAxisId="vel"
                  type="monotone"
                  dataKey="cross_lattice_u_ratio"
                  name="Cross-Lattice (40% · Opt)"
                  stroke="#10B981"
                  strokeWidth={2.3}
                  dot={false}
                  isAnimationActive={false}
                />
              </>
            ) : (
              <>
                <YAxis
                  yAxisId="dep"
                  domain={[0, 100]}
                  ticks={[0, 25, 50, 75, 100]}
                  tickFormatter={(v: number) => `${v}%`}
                  stroke="#22262E"
                  width={44}
                  tick={{
                    fill: "#8B949E",
                    fontSize: 10,
                    fontFamily: "JetBrains Mono, monospace",
                  }}
                />
                <ReferenceLine
                  yAxisId="dep"
                  x={0}
                  stroke="#F3F4F6"
                  strokeDasharray="3 3"
                  strokeOpacity={0.5}
                />
                <Line
                  yAxisId="dep"
                  type="monotone"
                  dataKey="control_deposition_pct"
                  name="Control (100%)"
                  stroke="#6E7681"
                  strokeWidth={1.3}
                  strokeDasharray="2 3"
                  dot={false}
                  isAnimationActive={false}
                />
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
                <Line
                  yAxisId="dep"
                  type="monotone"
                  dataKey="cross_lattice_deposition_pct"
                  name="Cross-Lattice (40% · Opt)"
                  stroke="#10B981"
                  strokeWidth={2.3}
                  dot={false}
                  isAnimationActive={false}
                />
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
