import React, { useState } from "react";
import {
  Area,
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useLanguage } from "../i18n";
import type { HourlyForecastPoint, SimulationResponse } from "../types/simulation";
import { SandTooltip } from "./SandTooltip";

interface HourlyForecastChartProps {
  simulation: SimulationResponse | null;
  selectedHour?: number;
}

interface ForecastTooltipProps {
  active?: boolean;
  payload?: Array<{ payload?: HourlyForecastPoint }>;
}

const ForecastTooltip: React.FC<ForecastTooltipProps> = ({ active, payload }) => {
  if (!active || !payload || payload.length === 0 || !payload[0].payload) {
    return null;
  }
  const pt = payload[0].payload;
  return (
    <div className="rounded-md border border-white/[0.1] bg-[#08090C]/95 px-3 py-2 text-[11px] backdrop-blur-md shadow-hud-float">
      <div className="mb-1.5 flex items-center justify-between gap-4 border-b border-white/[0.08] pb-1">
        <span className="font-semibold text-[#F3F4F6] tabular-mono">
          {pt.time_label} GST
        </span>
        <span
          className={`text-[10px] font-medium tabular-mono ${
            pt.exceeds_threshold ? "text-[#F59E0B]" : "text-[#10B981]"
          }`}
        >
          {pt.exceeds_threshold ? "Saltation active" : "Sub-threshold"}
        </span>
      </div>
      <div className="space-y-1">
        <div className="flex justify-between gap-4">
          <span className="text-[#94A3B8]">Wind speed (10m)</span>
          <span className="text-[#F3F4F6] tabular-mono">
            {pt.wind_speed_ms.toFixed(1)} m/s
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-[#94A3B8]">Normal component u⊥</span>
          <span className="text-[#F3F4F6] tabular-mono">
            {pt.u_perp_ms.toFixed(1)} m/s
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-[#94A3B8]">Bagnold threshold uₜ</span>
          <span className="text-[#F59E0B] tabular-mono">
            {pt.threshold_ut_ms.toFixed(2)} m/s
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-[#94A3B8]">Unmitigated flux</span>
          <span className="text-[#F59E0B] tabular-mono">
            {pt.unmitigated_flux_kg_m_h.toFixed(2)} kg/m·h
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-[#94A3B8]">Leeward residual</span>
          <span className="text-[#10B981] tabular-mono">
            {pt.residual_flux_kg_m_h.toFixed(2)} kg/m·h
          </span>
        </div>
        <div className="flex justify-between gap-4 border-t border-white/[0.07] pt-1 text-[10px] text-[#94A3B8] tabular-mono">
          <span>
            {pt.temperature_c.toFixed(1)}°C · {pt.relative_humidity_pct.toFixed(0)}% RH
          </span>
          <span>Dir {Math.round(pt.wind_dir_deg)}°</span>
        </div>
      </div>
    </div>
  );
};

export const HourlyForecastChart: React.FC<HourlyForecastChartProps> = ({
  simulation,
  selectedHour,
}) => {
  const { isRtl, t } = useLanguage();
  const [hiddenSeries, setHiddenSeries] = useState<Record<string, boolean>>({});
  const toggleSeries = (key: string) => {
    setHiddenSeries((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const hourly = simulation?.hourly_forecast ?? [];
  const meta = simulation?.weather_meta;
  const activeTimeLabel =
    selectedHour !== undefined ? hourly[selectedHour]?.time_label : undefined;

  const maxFlux = Math.max(
    1,
    ...hourly.map((h) => h.unmitigated_flux_kg_m_h)
  );
  const maxWind = Math.max(
    10,
    Math.ceil(Math.max(...hourly.map((h) => h.wind_speed_ms), 8) + 2)
  );

  const legendPills = [
    { key: "flux", label: "Sand flux (> uₜ)", color: "#F59E0B" },
    { key: "residual", label: "Leeward residual", color: "#10B981" },
    { key: "wind", label: "Wind speed", color: "#F3F4F6" },
    { key: "threshold", label: "Threshold uₜ", color: "#F59E0B", dashed: true },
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
              title={t.forecastChartTitle}
              content="Hour-by-hour forecast of blowing sand. Desert sand stays put until wind exceeds ~6 m/s (the humidity-adjusted Bagnold threshold)—amber bars highlight hours when active sand drift occurs."
              underline
            >
              <span data-testid="chart-title-forecast">
                {t.forecastChartTitle}
              </span>
            </SandTooltip>
          </h2>
          <p className="mt-0.5 text-[11px] text-[#94A3B8]">
            {t.forecastChartSubtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[11px] tabular-mono">
          <div className="rounded border border-white/[0.07] bg-[#181C26] px-2 py-0.5 text-[#CBD5E1]">
            <span className="text-[#94A3B8]">Peak </span>
            <span className="font-semibold text-[#F3F4F6]">
              {meta ? `${meta.peak_wind_ms.toFixed(1)} m/s` : "—"}
            </span>
          </div>
          <div className="rounded border border-white/[0.07] bg-[#181C26] px-2 py-0.5">
            <span className="text-[#94A3B8]">uₜ </span>
            <span className="font-semibold text-[#F59E0B]">
              {meta ? `${meta.mean_threshold_ut_ms.toFixed(2)}` : "—"}
            </span>
          </div>
          <SandTooltip
            title="Saltation Exceedance Hours"
            content="How many hours in the next 24 hours have wind fast enough to lift and blow sand grains across the corridor."
          >
            <div
              className={`cursor-help rounded border px-2 py-0.5 font-medium ${
                (meta?.active_saltation_hours ?? 0) > 0
                  ? "border-[#F59E0B]/40 bg-[#F59E0B]/12 text-[#F59E0B]"
                  : "border-[#10B981]/40 bg-[#10B981]/12 text-[#10B981]"
              }`}
              data-testid="active-saltation-hours"
            >
              {meta ? `${meta.active_saltation_hours}/24h` : "—"} exceedance
            </div>
          </SandTooltip>
        </div>
      </div>

      {/* Interactive Legend Pills */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-y border-white/[0.06] bg-[#0B0D13] px-4 py-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {legendPills.map((item) => {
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
                {item.dashed ? (
                  <span
                    className="inline-block w-3 border-t border-dashed"
                    style={{ borderColor: item.color }}
                  />
                ) : (
                  <span
                    className="inline-block h-2 w-2 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                )}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
        <span className="text-[10px] text-[#64748B] tabular-mono">
          Asia/Dubai (GST)
        </span>
      </div>

      {/* Chart Canvas */}
      <div className="h-[235px] w-full px-2 pt-3 pb-2">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={hourly}
            margin={{ top: 8, right: 14, left: 0, bottom: 2 }}
          >
            <defs>
              <linearGradient id="amberFluxBarGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#F59E0B" stopOpacity={0.88} />
                <stop offset="100%" stopColor="#F59E0B" stopOpacity={0.18} />
              </linearGradient>
              <linearGradient id="calmFluxBarGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#334155" stopOpacity={0.65} />
                <stop offset="100%" stopColor="#1E293B" stopOpacity={0.15} />
              </linearGradient>
              <linearGradient id="residualFluxGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10B981" stopOpacity={0.22} />
                <stop offset="100%" stopColor="#10B981" stopOpacity={0.01} />
              </linearGradient>
            </defs>

            <CartesianGrid
              stroke="#1E2430"
              strokeDasharray="2 4"
              vertical={false}
            />
            <XAxis
              dataKey="time_label"
              interval={2}
              stroke="#1E2430"
              tick={{
                fill: "#94A3B8",
                fontSize: 10,
                fontFamily: "JetBrains Mono, monospace",
              }}
            />
            <YAxis
              yAxisId="flux"
              domain={[0, Math.ceil(maxFlux * 1.15)]}
              stroke="#1E2430"
              width={44}
              tickFormatter={(v: number) => `${v}`}
              tick={{
                fill: "#94A3B8",
                fontSize: 10,
                fontFamily: "JetBrains Mono, monospace",
              }}
            />
            <YAxis
              yAxisId="wind"
              orientation="right"
              domain={[0, maxWind]}
              stroke="#1E2430"
              width={42}
              tickFormatter={(v: number) => `${v}m/s`}
              tick={{
                fill: "#94A3B8",
                fontSize: 10,
                fontFamily: "JetBrains Mono, monospace",
              }}
            />
            {!hiddenSeries.flux && (
              <Bar
                yAxisId="flux"
                dataKey="unmitigated_flux_kg_m_h"
                name="Unmitigated flux"
                barSize={12}
                radius={[2, 2, 0, 0]}
                isAnimationActive={false}
              >
                {hourly.map((entry) => (
                  <Cell
                    key={`cell-${entry.hour_index}`}
                    fill={
                      entry.exceeds_threshold
                        ? "url(#amberFluxBarGrad)"
                        : "url(#calmFluxBarGrad)"
                    }
                  />
                ))}
              </Bar>
            )}
            {!hiddenSeries.residual && (
              <Area
                yAxisId="flux"
                type="monotone"
                dataKey="residual_flux_kg_m_h"
                name="Leeward residual"
                stroke="#10B981"
                strokeWidth={1.8}
                fill="url(#residualFluxGrad)"
                isAnimationActive={false}
              />
            )}
            {!hiddenSeries.wind && (
              <Line
                yAxisId="wind"
                type="monotone"
                dataKey="wind_speed_ms"
                name="Wind speed"
                stroke="#F3F4F6"
                strokeWidth={1.8}
                dot={false}
                isAnimationActive={false}
              />
            )}
            {!hiddenSeries.threshold && (
              <Line
                yAxisId="wind"
                type="monotone"
                dataKey="threshold_ut_ms"
                name="Threshold uₜ"
                stroke="#F59E0B"
                strokeWidth={1.4}
                strokeDasharray="4 3"
                dot={false}
                isAnimationActive={false}
              />
            )}
            {activeTimeLabel && (
              <ReferenceLine
                yAxisId="flux"
                x={activeTimeLabel}
                stroke="#F3F4F6"
                strokeDasharray="3 3"
                strokeOpacity={0.55}
              />
            )}
            <Tooltip content={<ForecastTooltip />} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
};
