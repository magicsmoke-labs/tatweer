import React from "react";
import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { HourlyForecastPoint, SimulationResponse } from "../types/simulation";

interface HourlyForecastChartProps {
  simulation: SimulationResponse | null;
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
    <div className="rounded-sm border border-[#22262E] bg-[#0A0B0D] px-3 py-2 text-[11px] tabular-mono">
      <div className="mb-1.5 flex items-center justify-between gap-4 border-b border-[#22262E] pb-1">
        <span className="font-semibold text-[#F3F4F6]">{pt.time_label} GST</span>
        <span
          className={
            pt.exceeds_threshold ? "text-[#F59E0B]" : "text-[#10B981]"
          }
        >
          {pt.exceeds_threshold ? "SALTATION ACTIVE" : "SUB-THRESHOLD"}
        </span>
      </div>
      <div className="space-y-1">
        <div className="flex justify-between gap-4">
          <span className="text-[#8B949E]">Wind Speed (10m)</span>
          <span className="text-[#F3F4F6]">{pt.wind_speed_ms.toFixed(1)} m/s</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-[#8B949E]">Normal Component u⊥</span>
          <span className="text-[#F3F4F6]">{pt.u_perp_ms.toFixed(1)} m/s</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-[#8B949E]">Bagnold Threshold uₜ</span>
          <span className="text-[#F59E0B]">{pt.threshold_ut_ms.toFixed(2)} m/s</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-[#8B949E]">Unmitigated Flux</span>
          <span className="text-[#F59E0B]">
            {pt.unmitigated_flux_kg_m_h.toFixed(2)} kg/m·h
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-[#8B949E]">Leeward Residual Flux</span>
          <span className="text-[#10B981]">
            {pt.residual_flux_kg_m_h.toFixed(2)} kg/m·h
          </span>
        </div>
        <div className="flex justify-between gap-4 border-t border-[#22262E] pt-1 text-[10px] text-[#8B949E]">
          <span>
            {pt.temperature_c.toFixed(1)}°C · {pt.relative_humidity_pct.toFixed(0)}% RH
          </span>
          <span>DIR {Math.round(pt.wind_dir_deg)}°</span>
        </div>
      </div>
    </div>
  );
};

export const HourlyForecastChart: React.FC<HourlyForecastChartProps> = ({
  simulation,
}) => {
  const hourly = simulation?.hourly_forecast ?? [];
  const meta = simulation?.weather_meta;

  const maxFlux = Math.max(
    1,
    ...hourly.map((h) => h.unmitigated_flux_kg_m_h)
  );
  const maxWind = Math.max(
    10,
    Math.ceil(Math.max(...hourly.map((h) => h.wind_speed_ms), 8) + 2)
  );

  return (
    <section className="flex flex-col rounded-sm border border-[#22262E] bg-[#111317]">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#22262E] px-4 py-2.5">
        <div>
          <h2 className="text-[12px] font-semibold uppercase tracking-wider text-[#F3F4F6]">
            24h Sand Flux &amp; Wind Velocity Forecast
          </h2>
          <p className="text-[11px] text-[#8B949E]">
            Bagnold cubic saltation (u − uₜ)³ · Hours exceeding humidity-adjusted
            mobilization threshold highlighted in amber
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] tabular-mono">
          <div className="rounded-sm border border-[#22262E] bg-[#0A0B0D] px-2.5 py-1">
            <span className="text-[#8B949E]">PEAK </span>
            <span className="font-semibold text-[#F3F4F6]">
              {meta ? `${meta.peak_wind_ms.toFixed(1)} m/s` : "—"}
            </span>
          </div>
          <div className="rounded-sm border border-[#22262E] bg-[#0A0B0D] px-2.5 py-1">
            <span className="text-[#8B949E]">MEAN uₜ </span>
            <span className="font-semibold text-[#F59E0B]">
              {meta ? `${meta.mean_threshold_ut_ms.toFixed(2)} m/s` : "—"}
            </span>
          </div>
          <div
            className={`rounded-sm border px-2.5 py-1 ${
              (meta?.active_saltation_hours ?? 0) > 0
                ? "border-[#F59E0B]/50 bg-[#F59E0B]/10 text-[#F59E0B]"
                : "border-[#10B981]/50 bg-[#10B981]/10 text-[#10B981]"
            }`}
            data-testid="active-saltation-hours"
          >
            <span className="font-semibold">
              {meta ? `${meta.active_saltation_hours}/24H` : "—"}
            </span>{" "}
            <span>EXCEEDANCE</span>
          </div>
        </div>
      </div>

      {/* Legend Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#22262E] bg-[#0D0F13] px-4 py-1.5 text-[10px] uppercase tracking-wider tabular-mono">
        <div className="flex flex-wrap items-center gap-4">
          <span className="flex items-center gap-1.5 text-[#F59E0B]">
            <span className="inline-block h-2.5 w-2.5 bg-[#F59E0B]" />
            Unmitigated Sand Flux (&gt; uₜ, kg/m·h)
          </span>
          <span className="flex items-center gap-1.5 text-[#10B981]">
            <span className="inline-block h-0.5 w-4 bg-[#10B981]" />
            Leeward Residual Flux (kg/m·h)
          </span>
          <span className="flex items-center gap-1.5 text-[#F3F4F6]">
            <span className="inline-block h-0.5 w-4 bg-[#F3F4F6]" />
            Wind Speed (m/s)
          </span>
          <span className="flex items-center gap-1.5 text-[#F59E0B]">
            <span className="inline-block w-4 border-t border-dashed border-[#F59E0B]" />
            Bagnold Threshold uₜ (m/s)
          </span>
        </div>
        <span className="text-[#6E7681]">ASIA/DUBAI (GST)</span>
      </div>

      {/* Chart Canvas */}
      <div className="h-[255px] w-full px-2 py-3">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={hourly}
            margin={{ top: 10, right: 16, left: 0, bottom: 4 }}
          >
            <CartesianGrid
              stroke="#22262E"
              strokeDasharray="2 3"
              vertical={false}
            />
            <XAxis
              dataKey="time_label"
              interval={2}
              stroke="#22262E"
              tick={{
                fill: "#8B949E",
                fontSize: 10,
                fontFamily: "JetBrains Mono, monospace",
              }}
            />
            <YAxis
              yAxisId="flux"
              domain={[0, Math.ceil(maxFlux * 1.15)]}
              stroke="#22262E"
              width={46}
              tickFormatter={(v: number) => `${v}`}
              tick={{
                fill: "#8B949E",
                fontSize: 10,
                fontFamily: "JetBrains Mono, monospace",
              }}
            />
            <YAxis
              yAxisId="wind"
              orientation="right"
              domain={[0, maxWind]}
              stroke="#22262E"
              width={42}
              tickFormatter={(v: number) => `${v}m/s`}
              tick={{
                fill: "#8B949E",
                fontSize: 10,
                fontFamily: "JetBrains Mono, monospace",
              }}
            />
            <Bar
              yAxisId="flux"
              dataKey="unmitigated_flux_kg_m_h"
              name="Unmitigated Flux"
              barSize={12}
              isAnimationActive={false}
            >
              {hourly.map((entry) => (
                <Cell
                  key={`cell-${entry.hour_index}`}
                  fill={entry.exceeds_threshold ? "#F59E0B" : "#22262E"}
                  fillOpacity={entry.exceeds_threshold ? 0.72 : 0.6}
                />
              ))}
            </Bar>
            <Line
              yAxisId="flux"
              type="monotone"
              dataKey="residual_flux_kg_m_h"
              name="Leeward Residual Flux"
              stroke="#10B981"
              strokeWidth={1.8}
              dot={false}
              isAnimationActive={false}
            />
            <Line
              yAxisId="wind"
              type="monotone"
              dataKey="wind_speed_ms"
              name="Wind Speed"
              stroke="#F3F4F6"
              strokeWidth={1.8}
              dot={false}
              isAnimationActive={false}
            />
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
            <Tooltip content={<ForecastTooltip />} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
};
