import React from "react";
import type {
  BarrierDesignId,
  BarrierDesignPreset,
  ScenarioPreset,
} from "../types/simulation";
import { SandTooltip } from "./SandTooltip";

interface ControlPanelProps {
  scenarios: ScenarioPreset[];
  designs: BarrierDesignPreset[];
  activeScenarioId: string | null;
  corridorBearingDeg: number;
  corridorLengthM: number;
  barrierHeightM: number;
  designId: BarrierDesignId;
  shamalOverride: boolean;
  maHawaEnabled: boolean;
  onSelectScenario: (scenario: ScenarioPreset) => void;
  onToggleShamal: (enabled: boolean) => void;
  onSelectDesign: (designId: BarrierDesignId) => void;
  onChangeCorridorLength: (lengthM: number) => void;
  onChangeBarrierHeight: (heightM: number) => void;
  onChangeBearing: (bearingDeg: number) => void;
  onToggleMaHawa: (enabled: boolean) => void;
}

const SHORT_SCENARIO_LABELS: Record<string, string> = {
  etihad_rail: "Etihad Rail",
  liwa_oasis: "Liwa Oasis Farms",
  e45_highway: "E45 Highway",
  al_mirfa_coastal: "Al Mirfa Coast",
};

const DESIGN_TOOLTIPS: Record<
  Exclude<BarrierDesignId, "control">,
  { title: string; content: string }
> = {
  dense_weave: {
    title: "Dense Weave · 22% Porosity",
    content:
      "Tightly woven palm fronds (22% open gaps). Blocks wind abruptly right behind the fence, but creates swirling vortices that cause fast self-burial in sand.",
  },
  cross_lattice: {
    title: "Cross-Lattice · 40% Porosity (Optimal)",
    content:
      "The aerodynamic sweet spot (40% open gaps). Controlled air bleeds through the lattice so swirling eddies cannot form—casting the longest calm shelter zone (up to 15× height) without burying itself.",
  },
  spaced_vertical: {
    title: "Spaced Vertical · 56% Porosity",
    content:
      "Widely spaced vertical palm ribs (56% open gaps). Uses fewer fronds, but lets too much fast wind and blowing sand slip through during strong storms.",
  },
};

export const ControlPanel: React.FC<ControlPanelProps> = ({
  scenarios,
  designs,
  activeScenarioId,
  corridorBearingDeg,
  corridorLengthM,
  barrierHeightM,
  designId,
  shamalOverride,
  maHawaEnabled,
  onSelectScenario,
  onToggleShamal,
  onSelectDesign,
  onChangeCorridorLength,
  onChangeBarrierHeight,
  onChangeBearing,
  onToggleMaHawa,
}) => {
  const selectableDesigns = designs.filter((d) => d.id !== "control");

  return (
    <div className="pointer-events-auto rounded-md border border-white/[0.09] bg-[#11141B]/95 p-3 backdrop-blur-md shadow-hud-float">
      {/* Row 1: Quick Scenarios + Weather Regime Segmented Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] pb-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {scenarios.map((scenario) => {
            const isActive = activeScenarioId === scenario.id;
            return (
              <button
                key={scenario.id}
                type="button"
                onClick={() => onSelectScenario(scenario)}
                data-testid={`scenario-${scenario.id}`}
                className={`flex cursor-pointer items-center gap-1.5 rounded border px-2.5 py-1.5 text-[12px] font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#10B981] ${
                  isActive
                    ? "border-[#10B981]/60 bg-[#10B981]/15 text-[#F3F4F6] shadow-[inset_0_1px_0_0_rgba(16,185,129,0.2)]"
                    : "border-white/[0.07] bg-[#181C26] text-[#94A3B8] hover:border-white/[0.14] hover:bg-[#202634] hover:text-[#F3F4F6]"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isActive ? "bg-[#10B981]" : "bg-[#475569]"
                  }`}
                />
                <span>
                  {SHORT_SCENARIO_LABELS[scenario.id] ?? scenario.short_name}
                </span>
              </button>
            );
          })}
        </div>

        {/* Weather Mode Segmented Control */}
        <div className="flex items-center rounded border border-white/[0.08] bg-[#08090C] p-0.5">
          <SandTooltip
            title="Live Al Dhafra Weather"
            content="Streams real-time 24-hour wind speed, wind direction, temperature, and humidity for this exact Al Dhafra location (with automatic offline backup)."
          >
            <button
              type="button"
              onClick={() => onToggleShamal(false)}
              data-testid="weather-live-btn"
              className={`cursor-pointer rounded-[3px] px-2.5 py-1 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#10B981] ${
                !shamalOverride
                  ? "bg-[#181C26] text-[#F3F4F6] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]"
                  : "text-[#94A3B8] hover:text-[#F3F4F6]"
              }`}
            >
              Live Al Dhafra
            </button>
          </SandTooltip>

          <SandTooltip
            title="15 m/s NW Shamal Gust"
            content="Simulates a severe ~54 km/h Northwest Shamal sandstorm so you can stress-test how well each barrier design holds up on worst-case desert days."
          >
            <button
              type="button"
              onClick={() => onToggleShamal(true)}
              data-testid="weather-shamal-btn"
              className={`cursor-pointer rounded-[3px] px-2.5 py-1 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#F59E0B] ${
                shamalOverride
                  ? "bg-[#F59E0B]/20 text-[#F59E0B]"
                  : "text-[#94A3B8] hover:text-[#F59E0B]"
              }`}
            >
              15 m/s NW Shamal Gust
            </button>
          </SandTooltip>
        </div>
      </div>

      {/* Row 2: Barrier Architecture + Geometry Sliders + Ma Hawa Toggle */}
      <div className="mt-2.5 flex flex-col gap-2.5 xl:flex-row xl:items-center xl:justify-between">
        {/* Barrier Porosity Selector */}
        <div className="flex flex-wrap items-center gap-1.5">
          {selectableDesigns.map((design) => {
            const isSelected = design.id === designId;
            const selectedClasses = design.is_optimal
              ? "border-[#10B981]/60 bg-[#10B981]/14 text-[#F3F4F6]"
              : "border-[#F59E0B]/60 bg-[#F59E0B]/14 text-[#F3F4F6]";
            const tip =
              DESIGN_TOOLTIPS[design.id as Exclude<BarrierDesignId, "control">];

            return (
              <SandTooltip
                key={design.id}
                title={tip?.title ?? design.name}
                content={tip?.content ?? design.summary}
              >
                <button
                  type="button"
                  onClick={() => onSelectDesign(design.id)}
                  data-testid={`design-${design.id}`}
                  className={`flex cursor-pointer items-center gap-2 rounded border px-2.5 py-1.5 text-[12px] font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#10B981] ${
                    isSelected
                      ? selectedClasses
                      : "border-white/[0.07] bg-[#181C26] text-[#94A3B8] hover:border-white/[0.14] hover:bg-[#202634] hover:text-[#F3F4F6]"
                  }`}
                >
                  <span>{design.name}</span>
                  <span className="text-[11px] font-semibold tabular-mono text-[#CBD5E1]">
                    {design.porosity_label}
                  </span>
                  {design.is_optimal && (
                    <span className="rounded bg-[#10B981]/15 px-1 py-0.2 text-[10px] font-medium text-[#10B981]">
                      Optimal
                    </span>
                  )}
                </button>
              </SandTooltip>
            );
          })}
        </div>

        {/* Sliders & Ma Hawa Switch */}
        <div className="flex flex-wrap items-center gap-3.5 xl:flex-1 xl:justify-end">
          <div className="min-w-[118px] max-w-[155px] flex-1">
            <div className="mb-1 flex items-center justify-between text-[11px]">
              <SandTooltip
                title="Corridor Length"
                content="How long a stretch of railway, highway, or farm border you are shielding—from a 500 m dune crossing up to a 10 km corridor."
                underline
              >
                <label
                  htmlFor="corridor-length"
                  className="cursor-help text-[#94A3B8]"
                  data-testid="slider-label-length"
                >
                  Length
                </label>
              </SandTooltip>
              <span className="font-medium text-[#F3F4F6] tabular-mono">
                {corridorLengthM.toLocaleString()} m
              </span>
            </div>
            <input
              id="corridor-length"
              type="range"
              min={500}
              max={10000}
              step={100}
              value={corridorLengthM}
              onChange={(e) => onChangeCorridorLength(Number(e.target.value))}
              className="hud-slider"
            />
          </div>

          <div className="min-w-[96px] max-w-[120px] flex-1">
            <div className="mb-1 flex items-center justify-between text-[11px]">
              <SandTooltip
                title="Barrier Height (H)"
                content="Height of the palm-frond fence. Taller barriers cast a proportionally longer calm zone downwind—a 2 m fence shelters twice as far as a 1 m fence."
                underline
              >
                <label
                  htmlFor="barrier-height"
                  className="cursor-help text-[#94A3B8]"
                  data-testid="slider-label-height"
                >
                  Height
                </label>
              </SandTooltip>
              <span className="font-medium text-[#F3F4F6] tabular-mono">
                {barrierHeightM.toFixed(1)} m
              </span>
            </div>
            <input
              id="barrier-height"
              type="range"
              min={0.8}
              max={3.0}
              step={0.1}
              value={barrierHeightM}
              onChange={(e) => onChangeBarrierHeight(Number(e.target.value))}
              className="hud-slider"
            />
          </div>

          <div className="min-w-[96px] max-w-[120px] flex-1">
            <div className="mb-1 flex items-center justify-between text-[11px]">
              <SandTooltip
                title="Corridor Azimuth"
                content="Compass direction the road or railway runs (0° = North–South, 90° = East–West). Barriers intercept the most sand when built broadside to the incoming NW Shamal wind."
                underline
              >
                <label
                  htmlFor="corridor-bearing"
                  className="cursor-help text-[#94A3B8]"
                  data-testid="slider-label-azimuth"
                >
                  Azimuth
                </label>
              </SandTooltip>
              <span className="font-medium text-[#F3F4F6] tabular-mono">
                {String(Math.round(corridorBearingDeg)).padStart(3, "0")}°
              </span>
            </div>
            <input
              id="corridor-bearing"
              type="range"
              min={0}
              max={180}
              step={2}
              value={Math.round(corridorBearingDeg % 180)}
              onChange={(e) => onChangeBearing(Number(e.target.value))}
              className="hud-slider"
            />
          </div>

          <SandTooltip
            title="Ma Hawa Solar AWG"
            content="Estimates daily freshwater pulled from desert air by Ma Hawa solar atmospheric water generators to drip-irrigate native Ghaf, Arta, and Rimth shrubs—permanently locking dunes with living roots."
          >
            <button
              type="button"
              role="switch"
              aria-checked={maHawaEnabled}
              data-testid="ma-hawa-toggle"
              onClick={() => onToggleMaHawa(!maHawaEnabled)}
              className={`flex shrink-0 cursor-pointer items-center gap-2 rounded border px-2.5 py-1.5 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#10B981] ${
                maHawaEnabled
                  ? "border-[#10B981]/50 bg-[#10B981]/14 text-[#10B981]"
                  : "border-white/[0.08] bg-[#181C26] text-[#94A3B8] hover:text-[#F3F4F6]"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  maHawaEnabled ? "bg-[#10B981]" : "bg-[#475569]"
                }`}
              />
              <span>Ma Hawa AWG</span>
              <span className="tabular-mono text-[10px] opacity-80">
                {maHawaEnabled ? "ON" : "OFF"}
              </span>
            </button>
          </SandTooltip>
        </div>
      </div>
    </div>
  );
};
