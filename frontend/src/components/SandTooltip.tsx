import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLanguage } from "../i18n";

interface SandTooltipProps {
  title?: string;
  content: string;
  preferredSide?: "top" | "bottom";
  underline?: boolean;
  className?: string;
  children: React.ReactNode;
}

interface TooltipCoords {
  top: number;
  left: number;
  ready: boolean;
}

const VIEWPORT_MARGIN = 12;
const VERTICAL_GAP = 10;

export const SandTooltip: React.FC<SandTooltipProps> = ({
  title,
  content,
  preferredSide = "top",
  underline = false,
  className = "",
  children,
}) => {
  const { isRtl } = useLanguage();
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<TooltipCoords>({
    top: 0,
    left: 0,
    ready: false,
  });

  const triggerRef = useRef<HTMLSpanElement | null>(null);
  const tooltipRef = useRef<HTMLDivElement | null>(null);

  const updatePosition = useCallback(() => {
    const triggerEl = triggerRef.current;
    const tipEl = tooltipRef.current;
    if (!triggerEl || !tipEl) return;

    const triggerRect = triggerEl.getBoundingClientRect();
    const tipRect = tipEl.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    let top =
      preferredSide === "top"
        ? triggerRect.top - tipRect.height - VERTICAL_GAP
        : triggerRect.bottom + VERTICAL_GAP;

    if (preferredSide === "top" && top < VIEWPORT_MARGIN) {
      top = triggerRect.bottom + VERTICAL_GAP;
    } else if (
      preferredSide === "bottom" &&
      top + tipRect.height > vh - VIEWPORT_MARGIN
    ) {
      top = triggerRect.top - tipRect.height - VERTICAL_GAP;
    }

    // Final vertical safety clamp inside viewport
    top = Math.max(
      VIEWPORT_MARGIN,
      Math.min(vh - tipRect.height - VIEWPORT_MARGIN, top)
    );

    const centeredLeft =
      triggerRect.left + triggerRect.width / 2 - tipRect.width / 2;
    const left = Math.max(
      VIEWPORT_MARGIN,
      Math.min(vw - tipRect.width - VIEWPORT_MARGIN, centeredLeft)
    );

    setCoords({ top, left, ready: true });
  }, [preferredSide]);

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
  }, [open, updatePosition, title, content]);

  useEffect(() => {
    if (!open) return;
    const handleDismiss = () => setOpen(false);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };

    window.addEventListener("scroll", handleDismiss, true);
    window.addEventListener("resize", updatePosition);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("scroll", handleDismiss, true);
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, updatePosition]);

  const handleOpen = () => {
    setCoords((prev) => ({ ...prev, ready: false }));
    setOpen(true);
  };

  const handleClose = () => {
    setOpen(false);
  };

  return (
    <>
      <span
        ref={triggerRef}
        onMouseEnter={handleOpen}
        onMouseLeave={handleClose}
        onFocus={handleOpen}
        onBlur={handleClose}
        className={`inline-flex items-center ${
          underline
            ? "cursor-help border-b border-dotted border-white/25 transition-colors hover:border-[#F59E0B]/70"
            : ""
        } ${className}`}
      >
        {children}
      </span>

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={tooltipRef}
            role="tooltip"
            data-testid="sand-tooltip-portal"
            style={{
              top: `${coords.top}px`,
              left: `${coords.left}px`,
              visibility: coords.ready ? "visible" : "hidden",
            }}
            className="sand-tooltip-shell pointer-events-none fixed z-[9999] max-w-[295px] overflow-hidden rounded-md border border-white/15 bg-[#11141B]/90 px-3 py-2.5 backdrop-blur-md shadow-hud-float"
          >
            {/* Leading-edge drifting amber sand-grain sweep */}
            <div
              aria-hidden="true"
              className="sand-gust-front pointer-events-none absolute inset-y-0 left-0 w-12"
            >
              <span className="absolute left-3 top-[18%] h-[2px] w-[2px] rounded-full bg-[#F59E0B]" />
              <span className="absolute left-6 top-[34%] h-[2.5px] w-[2.5px] rounded-full bg-[#FBBF24]" />
              <span className="absolute left-4 top-[52%] h-[1.5px] w-[1.5px] rounded-full bg-[#F59E0B]" />
              <span className="absolute left-7 top-[68%] h-[2px] w-[2px] rounded-full bg-[#F59E0B]" />
              <span className="absolute left-2.5 top-[82%] h-[1.5px] w-[1.5px] rounded-full bg-[#FBBF24]" />
            </div>

            {/* Progressive wind-swept left-to-right text reveal */}
            <div
              dir={isRtl ? "rtl" : "ltr"}
              className="sand-reveal-text relative z-10"
            >
              {title && (
                <div className="mb-1 flex items-center gap-1.5 text-[11.5px] font-semibold text-[#F3F4F6]">
                  <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#F59E0B]" />
                  <span>{title}</span>
                </div>
              )}
              <p className="text-[11.5px] leading-relaxed text-[#CBD5E1]">
                {content}
              </p>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};
