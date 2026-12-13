import React, { useEffect, useState } from "react";

export const TUTORIAL_COOKIE_NAME = "sitr_hide_tutorial";

export function isTutorialHiddenByCookie(): boolean {
  if (typeof document === "undefined") return false;
  return document.cookie
    .split(";")
    .some((part) => part.trim() === `${TUTORIAL_COOKIE_NAME}=true`);
}

export function setTutorialCookie(hide: boolean): void {
  if (typeof document === "undefined") return;
  if (hide) {
    document.cookie = `${TUTORIAL_COOKIE_NAME}=true; max-age=31536000; path=/; SameSite=Lax`;
  } else {
    document.cookie = `${TUTORIAL_COOKIE_NAME}=; max-age=0; path=/; SameSite=Lax`;
  }
}

interface OnboardingModalProps {
  open: boolean;
  onClose: () => void;
}

const STEPS = [
  {
    num: "01",
    accent: "#10B981",
    title: "Pick a Corridor or Drop a Pin",
    body: "Explore Etihad Rail, Liwa date farms, E45 Highway, Al Mirfa Coast, or click anywhere on the Al Dhafra map.",
  },
  {
    num: "02",
    accent: "#F59E0B",
    title: "Test a Shamal Storm & Compare Barriers",
    body: "Flip on the 15 m/s NW Shamal Gust and toggle Compare All 3 Designs to see why the 40% date-palm lattice beats denser or sparser fences.",
  },
  {
    num: "03",
    accent: "#10B981",
    title: "Hover Anything for Plain-English Info",
    body: "Every slider, barrier option, KPI metric, and chart label sweeps away the sand to explain itself on hover.",
  },
];

export const OnboardingModal: React.FC<OnboardingModalProps> = ({
  open,
  onClose,
}) => {
  const [dontShowAgain, setDontShowAgain] = useState<boolean>(() =>
    isTutorialHiddenByCookie()
  );

  useEffect(() => {
    if (open) {
      setDontShowAgain(isTutorialHiddenByCookie());
    }
  }, [open]);

  const handleDismiss = () => {
    if (dontShowAgain) {
      setTutorialCookie(true);
    } else if (isTutorialHiddenByCookie()) {
      setTutorialCookie(false);
    }
    onClose();
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleDismiss();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, dontShowAgain]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#08090C]/75 p-4 backdrop-blur-sm"
      onClick={handleDismiss}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="sitr-onboarding-title"
        data-testid="onboarding-modal"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-[500px] overflow-hidden rounded-md border border-white/[0.12] bg-[#11141B] p-5 shadow-hud-float"
      >
        {/* Top Close Button */}
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Close guide"
          className="absolute right-3.5 top-3.5 flex h-7 w-7 cursor-pointer items-center justify-center rounded border border-white/[0.08] bg-[#181C26] text-[14px] text-[#94A3B8] transition-colors hover:border-white/[0.16] hover:text-[#F3F4F6] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#10B981]"
        >
          ×
        </button>

        {/* Header with Custom Geometric Desert-Sand / Wind-Spirit Mascot */}
        <div className="flex items-start gap-4 pr-8">
          <div
            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-md border border-white/[0.08] bg-[#08090C]"
            data-testid="onboarding-mascot"
          >
            <svg
              width="48"
              height="48"
              viewBox="0 0 48 48"
              fill="none"
              aria-hidden="true"
              className="sand-mascot-float"
            >
              {/* Outer geometric tactical diamond frame */}
              <polygon
                points="24,3 45,24 24,45 3,24"
                stroke="#10B981"
                strokeOpacity="0.35"
                strokeWidth="1"
                fill="rgba(16,185,129,0.06)"
              />
              {/* Porous cross-lattice shield core */}
              <path
                d="M24 12 L34 22 L24 32 L14 22 Z"
                stroke="#10B981"
                strokeWidth="1.4"
                fill="rgba(16,185,129,0.12)"
              />
              <line
                x1="19"
                y1="17"
                x2="29"
                y2="27"
                stroke="#10B981"
                strokeWidth="1.1"
                strokeOpacity="0.85"
              />
              <line
                x1="29"
                y1="17"
                x2="19"
                y2="27"
                stroke="#10B981"
                strokeWidth="1.1"
                strokeOpacity="0.85"
              />
              {/* Swept amber wind-spirit & dune crest arcs */}
              <path
                d="M8 29 C15 24, 21 26, 28 21 C33 17.5, 37 18.5, 41 16"
                stroke="#F59E0B"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <path
                d="M10 34 C18 30, 26 32, 36 26"
                stroke="#F59E0B"
                strokeOpacity="0.7"
                strokeWidth="1.2"
                strokeLinecap="round"
                strokeDasharray="3 2"
              />
              {/* Drifting geometric sand grains */}
              <g className="sand-grain-drift">
                <rect
                  x="11"
                  y="14"
                  width="2.2"
                  height="2.2"
                  transform="rotate(45 11 14)"
                  fill="#F59E0B"
                />
                <rect
                  x="35"
                  y="11"
                  width="2"
                  height="2"
                  transform="rotate(45 35 11)"
                  fill="#FBBF24"
                />
              </g>
              <g className="sand-grain-drift-delayed">
                <rect
                  x="34"
                  y="32"
                  width="2"
                  height="2"
                  transform="rotate(45 34 32)"
                  fill="#F59E0B"
                />
                <rect
                  x="15"
                  y="36"
                  width="1.8"
                  height="1.8"
                  transform="rotate(45 15 36)"
                  fill="#10B981"
                />
              </g>
            </svg>
          </div>

          <div>
            <div className="inline-flex items-center gap-1.5 rounded border border-[#10B981]/35 bg-[#10B981]/10 px-2 py-0.5 text-[10px] font-medium text-[#10B981] tabular-mono">
              SITR (سِتْر) · Quick Guide
            </div>
            <h2
              id="sitr-onboarding-title"
              className="mt-1.5 text-[16px] font-semibold leading-snug text-[#F3F4F6]"
            >
              AI-Powered Desert Protection for Al Dhafra
            </h2>
            <p className="mt-1 text-[12px] leading-relaxed text-[#94A3B8]">
              Test circular date-palm sand fences and Ma Hawa solar water
              stabilization across real desert corridors in 3 steps.
            </p>
          </div>
        </div>

        {/* 3 Short Plain-English Steps */}
        <ol className="mt-4 space-y-2">
          {STEPS.map((step) => (
            <li
              key={step.num}
              className="flex items-start gap-3 rounded-md border border-white/[0.07] bg-[#181C26] px-3.5 py-2.5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]"
            >
              <span
                className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded border border-white/[0.08] bg-[#08090C] text-[11px] font-semibold tabular-mono"
                style={{ color: step.accent }}
              >
                {step.num}
              </span>
              <div className="min-w-0">
                <div className="text-[12.5px] font-semibold text-[#F3F4F6]">
                  {step.title}
                </div>
                <p className="mt-0.5 text-[11.5px] leading-relaxed text-[#94A3B8]">
                  {step.body}
                </p>
              </div>
            </li>
          ))}
        </ol>

        {/* Footer: Cookie Persistence Checkbox + Primary CTA */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-3.5">
          <label className="flex cursor-pointer items-center gap-2 text-[12px] text-[#94A3B8] transition-colors hover:text-[#CBD5E1]">
            <input
              type="checkbox"
              checked={dontShowAgain}
              onChange={(e) => setDontShowAgain(e.target.checked)}
              data-testid="onboarding-dont-show"
              className="h-3.5 w-3.5 cursor-pointer rounded border border-white/20 bg-[#08090C] accent-[#10B981]"
            />
            <span>Don&apos;t show this again</span>
          </label>

          <button
            type="button"
            onClick={handleDismiss}
            data-testid="onboarding-dismiss-btn"
            className="cursor-pointer rounded border border-[#10B981]/60 bg-[#10B981]/18 px-4 py-1.5 text-[12px] font-semibold text-[#F3F4F6] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)] transition-colors hover:bg-[#10B981]/28 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#10B981]"
          >
            Enter Console
          </button>
        </div>
      </div>
    </div>
  );
};
