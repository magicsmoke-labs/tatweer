import React from "react";
import type { RegionalCorridorStatus } from "../types/simulation";

interface TimelineScrubberProps {
  selectedHour: number;
  isPlaying: boolean;
  hours: string[];
  corridors: RegionalCorridorStatus[];
  drawerOpen: boolean;
  onChangeHour: (hour: number) => void;
  onTogglePlay: () => void;
}

export const TimelineScrubber: React.FC<TimelineScrubberProps> = ({
  selectedHour,
  isPlaying,
  hours,
  corridors,
  drawerOpen,
  onChangeHour,
  onTogglePlay,
}) => {
  const timeLabel =
    hours[selectedHour] ?? `${String(selectedHour).padStart(2, "0")}:00`;

  // Per-hour regional peak wind and mobilization check for 24-bar spark strip
  const hourBars = Array.from({ length: 24 }, (_, h) => {
    let peakWind = 0;
    let mobilizingCount = 0;
    for (const c of corridors) {
      const rec = c.hourly[h];
      if (!rec) continue;
      if (rec.wind_speed_ms > peakWind) peakWind = rec.wind_speed_ms;
      if (rec.risk_level !== "LOW") mobilizingCount += 1;
    }
    return { hour: h, peakWind, mobilizingCount };
  });

  const activeStats = hourBars[selectedHour] ?? {
    hour: selectedHour,
    peakWind: 0,
    mobilizingCount: 0,
  };

  return (
    <div
      className={`pointer-events-auto absolute bottom-3.5 z-20 w-[min(560px,calc(100vw-28px))] rounded-md border border-white/[0.08] bg-[#0B0D12]/88 px-3.5 py-2 backdrop-blur-md shadow-hud-float transition-all duration-300 ${
        drawerOpen
          ? "left-1/2 -translate-x-1/2 lg:left-[calc((100vw-445px)/2)]"
          : "left-1/2 -translate-x-1/2"
      }`}
      data-testid="timeline-scrubber"
    >
      <div className="flex items-center gap-3">
        {/* Play / Pause Button */}
        <button
          type="button"
          onClick={onTogglePlay}
          data-testid="timeline-play-btn"
          aria-label={isPlaying ? "Pause 24h forecast" : "Play 24h forecast"}
          className={`flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded border transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#10B981] ${
            isPlaying
              ? "border-[#10B981]/60 bg-[#10B981]/18 text-[#10B981]"
              : "border-white/[0.1] bg-[#181C26] text-[#F3F4F6] hover:border-[#10B981]/50 hover:bg-[#202634]"
          }`}
        >
          {isPlaying ? (
            <svg width="11" height="12" viewBox="0 0 11 12" fill="currentColor" aria-hidden="true">
              <rect x="1" y="1" width="3" height="10" rx="0.5" />
              <rect x="7" y="1" width="3" height="10" rx="0.5" />
            </svg>
          ) : (
            <svg width="11" height="12" viewBox="0 0 11 12" fill="currentColor" aria-hidden="true">
              <polygon points="2,1 10.5,6 2,11" />
            </svg>
          )}
        </button>

        {/* Active Hour Readout */}
        <div className="w-[74px] shrink-0 leading-tight tabular-mono">
          <div
            className="text-[12px] font-semibold text-[#F3F4F6]"
            data-testid="timeline-hour-label"
          >
            {timeLabel}
          </div>
          <div className="text-[10px] text-[#94A3B8]">
            {selectedHour === 0 ? "Now (+0h)" : `+${selectedHour}h GST`}
          </div>
        </div>

        {/* 24h Slider + Mini Risk Spark-Strip */}
        <div className="flex flex-1 flex-col gap-1">
          <input
            type="range"
            min={0}
            max={23}
            step={1}
            value={selectedHour}
            onChange={(e) => onChangeHour(Number(e.target.value))}
            aria-label="24-hour forecast timeline"
            data-testid="timeline-slider"
            className="hud-slider"
          />
          <div className="grid grid-cols-24 gap-[2px]" style={{ gridTemplateColumns: "repeat(24, minmax(0, 1fr))" }}>
            {hourBars.map((bar) => {
              const isSelected = bar.hour === selectedHour;
              const isRisk = bar.mobilizingCount > 0;
              return (
                <button
                  key={bar.hour}
                  type="button"
                  onClick={() => onChangeHour(bar.hour)}
                  aria-label={`Jump to hour ${bar.hour}:00`}
                  className={`h-1.5 cursor-pointer rounded-[1px] transition-opacity ${
                    isSelected
                      ? "bg-[#F3F4F6] opacity-100"
                      : isRisk
                        ? "bg-[#F59E0B] opacity-70 hover:opacity-100"
                        : "bg-[#10B981] opacity-30 hover:opacity-75"
                  }`}
                />
              );
            })}
          </div>
        </div>

        {/* Active Hour Summary */}
        <div className="hidden shrink-0 text-right leading-tight tabular-mono sm:block">
          <div
            className={`text-[11.5px] font-semibold ${
              activeStats.mobilizingCount > 0
                ? "text-[#F59E0B]"
                : "text-[#10B981]"
            }`}
          >
            {activeStats.peakWind.toFixed(1)} m/s
          </div>
          <div className="text-[10px] text-[#94A3B8]">
            {activeStats.mobilizingCount}/{corridors.length || 4} active
          </div>
        </div>
      </div>
    </div>
  );
};
