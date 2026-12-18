import React, { useEffect, useRef } from "react";
import type maplibregl from "maplibre-gl";
import type { WindStationSample } from "../types/simulation";

interface WindParticleLayerProps {
  map: maplibregl.Map | null;
  windStations: WindStationSample[];
  fallbackWindSpeedMs: number;
  fallbackWindDirDeg: number;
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

interface PrecomputedStation {
  lat: number;
  lon: number;
  u: number; // eastward flow (m/s)
  v: number; // northward flow (m/s)
}

const COS_AL_DHAFRA = Math.cos((23.7 * Math.PI) / 180);
const IDW_EPSILON = 0.0025;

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

function precomputeStations(
  stations: WindStationSample[]
): PrecomputedStation[] {
  return stations.map((s) => {
    const rad = (s.wind_direction_deg * Math.PI) / 180;
    // Meteorological direction is where wind blows FROM; downwind vector is (-sin, -cos)
    return {
      lat: s.lat,
      lon: s.lon,
      u: -s.wind_speed_ms * Math.sin(rad),
      v: -s.wind_speed_ms * Math.cos(rad),
    };
  });
}

export const WindParticleLayer: React.FC<WindParticleLayerProps> = ({
  map,
  windStations,
  fallbackWindSpeedMs,
  fallbackWindDirDeg,
  thresholdUtMs,
  shelterPolygonGeo,
  barrierSpeedFactor,
  barrierActive,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const stateRef = useRef({
    stations: precomputeStations(windStations),
    fallbackWindSpeedMs,
    fallbackWindDirDeg,
    thresholdUtMs,
    shelterPolygonGeo,
    barrierSpeedFactor,
    barrierActive,
  });

  stateRef.current = {
    stations: precomputeStations(windStations),
    fallbackWindSpeedMs,
    fallbackWindDirDeg,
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

    let geoBounds = {
      topLat: 24.4,
      leftLon: 51.6,
      dLat: -1.6,
      dLon: 2.8,
    };

    const syncGeoBounds = () => {
      if (!map) return;
      const tl = map.unproject([0, 0]);
      const br = map.unproject([width, height]);
      geoBounds = {
        topLat: tl.lat,
        leftLon: tl.lng,
        dLat: br.lat - tl.lat,
        dLon: br.lng - tl.lng,
      };
    };

    const resizeCanvas = () => {
      width = canvas.clientWidth || window.innerWidth;
      height = canvas.clientHeight || window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      syncGeoBounds();
    };
    resizeCanvas();

    const resizeObserver = new ResizeObserver(resizeCanvas);
    resizeObserver.observe(canvas);

    const spawnParticle = (): Particle => ({
      x: Math.random() * width,
      y: Math.random() * height,
      age: Math.floor(Math.random() * 55),
      maxAge: 50 + Math.floor(Math.random() * 65),
      speedJitter: 0.82 + Math.random() * 0.4,
    });

    const MAX_PARTICLES = 340;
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
      syncGeoBounds();
      projectShelter();
    };

    if (map) {
      syncGeoBounds();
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
        stations,
        fallbackWindSpeedMs: fbSpeed,
        fallbackWindDirDeg: fbDir,
        thresholdUtMs: ut,
        barrierSpeedFactor: speedFactor,
        barrierActive: hasBarrier,
      } = stateRef.current;

      if (tick % 8 === 0) {
        syncGeoBounds();
        projectShelter();
      }

      // Transparent trail decay — preserves MapLibre basemap clarity underneath
      ctx.save();
      ctx.globalCompositeOperation = "destination-in";
      ctx.fillStyle = reducedMotion
        ? "rgba(0, 0, 0, 0.80)"
        : "rgba(0, 0, 0, 0.88)";
      ctx.fillRect(0, 0, width, height);
      ctx.restore();

      const hasStations = stations.length > 0;
      const fbRad = (fbDir * Math.PI) / 180;
      const fbU = -fbSpeed * Math.sin(fbRad);
      const fbV = -fbSpeed * Math.cos(fbRad);

      const activeCount = reducedMotion ? 110 : MAX_PARTICLES;
      const hasShelterPoly =
        hasBarrier && speedFactor < 0.95 && shelterPolyPx.length >= 3;

      ctx.lineCap = "round";

      for (let i = 0; i < activeCount; i++) {
        const p = particles[i];
        const prevX = p.x;
        const prevY = p.y;

        let u = fbU;
        let v = fbV;

        if (hasStations) {
          // Fast affine geographic coordinate lookup (zero per-frame heap allocation)
          const pLon = geoBounds.leftLon + (p.x / width) * geoBounds.dLon;
          const pLat = geoBounds.topLat + (p.y / height) * geoBounds.dLat;

          let sumW = 0;
          let sumU = 0;
          let sumV = 0;
          for (let s = 0; s < stations.length; s++) {
            const st = stations[s];
            const dLat = pLat - st.lat;
            const dLon = (pLon - st.lon) * COS_AL_DHAFRA;
            const w = 1.0 / (dLat * dLat + dLon * dLon + IDW_EPSILON);
            sumW += w;
            sumU += w * st.u;
            sumV += w * st.v;
          }
          u = sumU / sumW;
          v = sumV / sumW;
        }

        const localSpeed = Math.hypot(u, v);
        const invSpeed = localSpeed > 0.001 ? 1.0 / localSpeed : 0;
        // Convert geographic (east, north) to screen (right, down)
        const dirX = u * invSpeed;
        const dirY = -v * invSpeed;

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

        const stepPx =
          (reducedMotion ? 0.45 : 1.0) *
          Math.max(0.65, Math.min(4.6, 0.5 + localSpeed * 0.26)) *
          p.speedJitter *
          (inShelter ? Math.max(0.22, speedFactor) : 1.0);

        p.x += dirX * stepPx;
        p.y += dirY * stepPx;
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
        const isMobilizing = localSpeed >= ut;

        if (inShelter) {
          ctx.strokeStyle = `rgba(16, 185, 129, ${(0.56 * lifeAlpha).toFixed(3)})`;
          ctx.lineWidth = 1.25;
        } else if (isMobilizing) {
          ctx.strokeStyle = `rgba(245, 158, 11, ${(0.76 * lifeAlpha).toFixed(3)})`;
          ctx.lineWidth = localSpeed >= 12 ? 1.65 : 1.35;
        } else {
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
