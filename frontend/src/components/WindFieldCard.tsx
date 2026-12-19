import React, { useEffect, useRef, useState } from "react";
import { useLanguage } from "../i18n";

const CORRIDOR_NODE_LABELS: Record<string, string> = {
  etihad_rail: "ETIHAD RAIL",
  liwa_oasis: "LIWA FARMS",
  e45_highway: "E45 HWY",
  al_mirfa_coastal: "AL MIRFA",
};

function compassCardinal(deg: number): string {
  const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  const idx = Math.round((((deg % 360) + 360) % 360) / 45) % 8;
  return dirs[idx];
}

interface WindFieldCardProps {
  lat: number;
  lon: number;
  corridorBearingDeg: number;
  windDirDeg: number;
  windSpeedMs: number;
  windGustMs?: number;
  dustUgm3?: number;
  thresholdUtMs: number;
  meanTempC?: number;
  meanRhPct?: number;
  isSimulating?: boolean;
  activeScenarioId: string | null;
  activeScenarioName: string | null;
}

export const WindFieldCard: React.FC<WindFieldCardProps> = ({
  lat,
  lon,
  corridorBearingDeg,
  windDirDeg,
  windSpeedMs,
  windGustMs,
  dustUgm3,
  thresholdUtMs,
  meanTempC,
  meanRhPct,
  isSimulating = false,
  activeScenarioId,
  activeScenarioName,
}) => {
  const { isRtl, t } = useLanguage();
  const [justUpdated, setJustUpdated] = useState(false);
  const prevSimulatingRef = useRef(isSimulating);

  useEffect(() => {
    if (prevSimulatingRef.current && !isSimulating) {
      setJustUpdated(true);
      const timer = window.setTimeout(() => setJustUpdated(false), 650);
      prevSimulatingRef.current = isSimulating;
      return () => window.clearTimeout(timer);
    }
    prevSimulatingRef.current = isSimulating;
  }, [isSimulating]);

  const isRiskWind = windSpeedMs >= thresholdUtMs;
  const windSignalColor = isRiskWind ? "#F59E0B" : "#10B981";
  const incidenceDeg = Math.round(
    Math.abs(Math.sin(((windDirDeg - corridorBearingDeg) * Math.PI) / 180)) * 90
  );

  return (
    <div
      className={`pointer-events-auto flex max-w-[215px] sm:max-w-none shrink-0 items-center gap-2 sm:gap-2.5 rounded-md border bg-[#0B0D12]/88 px-2 py-1.5 sm:px-3 sm:py-2 backdrop-blur-md shadow-hud-float transition-colors duration-300 ${
        justUpdated
          ? "border-[#10B981]/75 shadow-[0_0_0_1px_rgba(16,185,129,0.28)]"
          : "border-white/[0.08]"
      }`}
      data-testid="wind-bearing-hud"
    >
      <svg
        viewBox="0 0 42 42"
        aria-label="Wind bearing vector"
        className="h-7 w-7 sm:h-[38px] sm:w-[38px] shrink-0"
      >
        <circle
          cx="21"
          cy="21"
          r="18"
          fill="rgba(8,9,12,0.75)"
          stroke="#1E2430"
          strokeWidth="1.2"
        />
        <text
          x="21"
          y="9"
          textAnchor="middle"
          fill="#64748B"
          fontSize="6"
          fontFamily="JetBrains Mono, monospace"
        >
          N
        </text>
        <line
          x1="21"
          y1="9"
          x2="21"
          y2="33"
          stroke="#10B981"
          strokeWidth="1.4"
          strokeDasharray="2.5 2"
          transform={`rotate(${corridorBearingDeg} 21 21)`}
        />
        <g transform={`rotate(${(windDirDeg + 180) % 360} 21 21)`}>
          <line
            x1="21"
            y1="30"
            x2="21"
            y2="11"
            stroke={windSignalColor}
            strokeWidth="2"
          />
          <polygon points="21,8.5 17.5,14.5 24.5,14.5" fill={windSignalColor} />
        </g>
      </svg>

      <div dir={isRtl ? "rtl" : "ltr"} className="min-w-0 leading-snug">
        <div className="flex items-center justify-between gap-1.5">
          <span className="truncate text-[10px] sm:text-[10.5px] font-medium text-[#94A3B8]">
            {t.activeWindField}
          </span>
          {isSimulating && (
            <span
              data-testid="hud-updating-badge"
              className="inline-flex shrink-0 items-center gap-1 rounded border border-[#10B981]/40 bg-[#10B981]/12 px-1 py-0.2 text-[8.5px] sm:text-[9px] font-semibold tracking-wider text-[#10B981] tabular-mono"
            >
              <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-[#10B981]" />
              <span className="hidden sm:inline">{t.updating}</span>
            </span>
          )}
        </div>
        <div
          data-testid="hud-site-label"
          className="truncate text-[9px] sm:text-[9.5px] font-medium tracking-wider text-[#CBD5E1] tabular-mono"
        >
          {activeScenarioId ? (
            <>
              <span>
                {t.corridors[activeScenarioId]?.tag ??
                  CORRIDOR_NODE_LABELS[activeScenarioId] ??
                  activeScenarioName ??
                  "CORRIDOR"}
              </span>{" "}
              ·{" "}
              <span dir="ltr">
                {lat.toFixed(2)}°N, {lon.toFixed(2)}°E
              </span>
            </>
          ) : (
            <>
              <span>{t.customPin}</span> ·{" "}
              <span dir="ltr">
                {lat.toFixed(2)}°N, {lon.toFixed(2)}°E
              </span>
            </>
          )}
        </div>
        <div
          dir="ltr"
          className="text-[11px] sm:text-[12px] font-semibold tabular-mono"
          style={{ color: windSignalColor }}
        >
          {Math.round(windDirDeg)}° {compassCardinal(windDirDeg)} ·{" "}
          {windSpeedMs.toFixed(1)} m/s
        </div>
        <div className="hidden text-[10px] text-[#94A3B8] tabular-mono sm:block">
          <span dir="ltr">{incidenceDeg}°</span> {t.normalIncidence}
          {meanTempC !== undefined && meanRhPct !== undefined ? (
            <span dir="ltr">
              {" "}
              · {meanTempC.toFixed(0)}°C · {meanRhPct.toFixed(0)}% RH
            </span>
          ) : (
            ""
          )}
        </div>
        {(windGustMs !== undefined || dustUgm3 !== undefined) && (
          <div className="mt-0.5 sm:mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 border-t border-white/[0.07] pt-0.5 sm:pt-1 text-[9.5px] sm:text-[10px] tabular-mono">
            {windGustMs !== undefined && (
              <span data-testid="hud-gusts" className="text-[#94A3B8]">
                {t.gusts}{" "}
                <span
                  dir="ltr"
                  className={
                    windGustMs >= thresholdUtMs + 3
                      ? "font-semibold text-[#F59E0B]"
                      : "font-medium text-[#CBD5E1]"
                  }
                >
                  {windGustMs.toFixed(1)} m/s
                </span>
              </span>
            )}
            {windGustMs !== undefined && dustUgm3 !== undefined && (
              <span className="text-[#475569]">·</span>
            )}
            {dustUgm3 !== undefined && (
              <span data-testid="hud-dust" className="text-[#94A3B8]">
                {t.dust}{" "}
                <span
                  dir="ltr"
                  className={
                    dustUgm3 >= 100
                      ? "font-semibold text-[#F59E0B]"
                      : "font-medium text-[#10B981]"
                  }
                >
                  {Math.round(dustUgm3)} µg/m³
                </span>
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
