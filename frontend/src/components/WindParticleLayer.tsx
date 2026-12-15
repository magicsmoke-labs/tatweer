import React, { useEffect, useRef } from "react";
import type maplibregl from "maplibre-gl";

interface WindParticleLayerProps {
  map: maplibregl.Map | null;
  windSpeedMs: number;
  windDirDeg: number;
  thresholdUtMs: number;
  shelterPolygonGeo: [number, number][] | null;
  barrierSpeedFactor: number;
  barrierActive: boolean;
}

interface Particle {
  x: number;
  y: number;
  age: number;
  maxAge: number;
  speedJitter: number;
}

function pointInPolygon(
  x: number,
  y: number,
  poly: [number, number][]
): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];
    const intersect =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export const WindParticleLayer: React.FC<WindParticleLayerProps> = ({
  map,
  windSpeedMs,
  windDirDeg,
  thresholdUtMs,
  shelterPolygonGeo,
  barrierSpeedFactor,
  barrierActive,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const stateRef = useRef({
    windSpeedMs,
    windDirDeg,
    thresholdUtMs,
    shelterPolygonGeo,
    barrierSpeedFactor,
    barrierActive,
  });
  stateRef.current = {
    windSpeedMs,
    windDirDeg,
    thresholdUtMs,
    shelterPolygonGeo,
    barrierSpeedFactor,
    barrierActive,
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = canvas.clientWidth || window.innerWidth;
    let height = canvas.clientHeight || window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resizeCanvas = () => {
      width = canvas.clientWidth || window.innerWidth;
      height = canvas.clientHeight || window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resizeCanvas();

    const resizeObserver = new ResizeObserver(resizeCanvas);
    resizeObserver.observe(canvas);

    const spawnParticle = (): Particle => ({
      x: Math.random() * width,
      y: Math.random() * height,
      age: Math.floor(Math.random() * 55),
      maxAge: 50 + Math.floor(Math.random() * 65),
      speedJitter: 0.8 + Math.random() * 0.45,
    });

    const MAX_PARTICLES = 360;
    const particles: Particle[] = Array.from(
      { length: MAX_PARTICLES },
      spawnParticle
    );

    let shelterPolyPx: [number, number][] = [];
    let shelterBounds = { minX: 0, maxX: 0, minY: 0, maxY: 0 };

    const projectShelter = () => {
      const geo = stateRef.current.shelterPolygonGeo;
      if (!map || !geo || geo.length < 3) {
        shelterPolyPx = [];
        return;
      }
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      const pts: [number, number][] = [];
      for (const [lon, lat] of geo) {
        const pt = map.project([lon, lat]);
        pts.push([pt.x, pt.y]);
        if (pt.x < minX) minX = pt.x;
        if (pt.x > maxX) maxX = pt.x;
        if (pt.y < minY) minY = pt.y;
        if (pt.y > maxY) maxY = pt.y;
      }
      shelterPolyPx = pts;
      shelterBounds = { minX, maxX, minY, maxY };
    };

    const handleMapMoveStart = () => {
      ctx.clearRect(0, 0, width, height);
    };

    const handleMapMove = () => {
      projectShelter();
    };

    if (map) {
      projectShelter();
      map.on("movestart", handleMapMoveStart);
      map.on("zoomstart", handleMapMoveStart);
      map.on("move", handleMapMove);
      map.on("zoom", handleMapMove);
    }

    let rafId = 0;
    let tick = 0;

    const renderFrame = () => {
      tick += 1;
      const {
        windSpeedMs: speed,
        windDirDeg: dir,
        thresholdUtMs: ut,
        barrierSpeedFactor: speedFactor,
        barrierActive: hasBarrier,
      } = stateRef.current;

      if (tick % 6 === 0) {
        projectShelter();
      }

      // Transparent trail fade — preserves full clarity of MapLibre basemap underneath
      ctx.save();
      ctx.globalCompositeOperation = "destination-in";
      ctx.fillStyle = reducedMotion ? "rgba(0, 0, 0, 0.80)" : "rgba(0, 0, 0, 0.88)";
      ctx.fillRect(0, 0, width, height);
      ctx.restore();

      const isMobilizing = speed >= ut;
      const activeCount = reducedMotion
        ? 110
        : isMobilizing
          ? Math.min(MAX_PARTICLES, Math.round(250 + (speed - ut) * 14))
          : 210;

      // Meteorological windDirDeg is where wind blows FROM; particles travel downwind (+180 deg)
      const downwindRad = (((dir + 180) % 360) * Math.PI) / 180;
      const baseVx = Math.sin(downwindRad);
      const baseVy = -Math.cos(downwindRad);

      const baseSpeedPx =
        (reducedMotion ? 0.45 : 1.0) *
        Math.max(0.75, Math.min(4.8, 0.55 + speed * 0.27));

      const hasShelterPoly =
        hasBarrier && speedFactor < 0.95 && shelterPolyPx.length >= 3;

      ctx.lineCap = "round";

      for (let i = 0; i < activeCount; i++) {
        const p = particles[i];
        const prevX = p.x;
        const prevY = p.y;

        let inShelter = false;
        if (
          hasShelterPoly &&
          p.x >= shelterBounds.minX &&
          p.x <= shelterBounds.maxX &&
          p.y >= shelterBounds.minY &&
          p.y <= shelterBounds.maxY
        ) {
          inShelter = pointInPolygon(p.x, p.y, shelterPolyPx);
        }

        // Gentle organic spatial curl so streamlines read like desert wind ribbons
        const curl = Math.sin(p.x * 0.007 + p.y * 0.005 + tick * 0.015) * 0.14;
        const cosC = Math.cos(curl);
        const sinC = Math.sin(curl);
        const dirX = baseVx * cosC - baseVy * sinC;
        const dirY = baseVx * sinC + baseVy * cosC;

        const shelterMult = inShelter ? Math.max(0.22, speedFactor) : 1.0;
        const step = baseSpeedPx * p.speedJitter * shelterMult;

        p.x += dirX * step;
        p.y += dirY * step;
        p.age += 1;

        if (
          p.age >= p.maxAge ||
          p.x < -12 ||
          p.x > width + 12 ||
          p.y < -12 ||
          p.y > height + 12
        ) {
          particles[i] = spawnParticle();
          particles[i].age = 0;
          continue;
        }

        const lifeAlpha = Math.sin((p.age / p.maxAge) * Math.PI);

        if (inShelter) {
          // Calmed leeward pocket behind palm-frond barrier
          ctx.strokeStyle = `rgba(16, 185, 129, ${(0.55 * lifeAlpha).toFixed(3)})`;
          ctx.lineWidth = 1.25;
        } else if (isMobilizing) {
          // Active Bagnold sand-carrying Shamal streaks
          ctx.strokeStyle = `rgba(245, 158, 11, ${(0.76 * lifeAlpha).toFixed(3)})`;
          ctx.lineWidth = speed >= 12 ? 1.65 : 1.35;
        } else {
          // Sub-threshold calm desert breeze
          ctx.strokeStyle =
            i % 3 === 0
              ? `rgba(16, 185, 129, ${(0.36 * lifeAlpha).toFixed(3)})`
              : `rgba(148, 163, 184, ${(0.36 * lifeAlpha).toFixed(3)})`;
          ctx.lineWidth = 1.1;
        }

        ctx.beginPath();
        ctx.moveTo(prevX, prevY);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      }

      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      if (map) {
        map.off("movestart", handleMapMoveStart);
        map.off("zoomstart", handleMapMoveStart);
        map.off("move", handleMapMove);
        map.off("zoom", handleMapMove);
      }
    };
  }, [map]);

  return (
    <canvas
      ref={canvasRef}
      data-testid="wind-particle-canvas"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[5] h-full w-full"
    />
  );
};
