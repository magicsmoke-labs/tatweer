import React, { useEffect, useRef } from "react";
import maplibregl from "maplibre-gl";
import {
  buildCorridorPolyline,
  buildLeewardShelterPolygon,
} from "../services/api";

interface AlDhafraMapProps {
  lat: number;
  lon: number;
  corridorBearingDeg: number;
  corridorLengthM: number;
  shelteredZoneM: number;
  windDirDeg: number;
  windSpeedMs: number;
  thresholdUtMs: number;
  flyTrigger: number;
  onSelectLocation: (lat: number, lon: number) => void;
}

const OPENFREEMAP_DARK_STYLE = "https://tiles.openfreemap.org/styles/dark";

function compassCardinal(deg: number): string {
  const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  const idx = Math.round(((deg % 360) / 45)) % 8;
  return dirs[idx];
}

export const AlDhafraMap: React.FC<AlDhafraMapProps> = ({
  lat,
  lon,
  corridorBearingDeg,
  corridorLengthM,
  shelteredZoneM,
  windDirDeg,
  windSpeedMs,
  thresholdUtMs,
  flyTrigger,
  onSelectLocation,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const readyRef = useRef<boolean>(false);
  const clickHandlerRef = useRef(onSelectLocation);
  clickHandlerRef.current = onSelectLocation;

  const updateOverlays = (
    map: maplibregl.Map,
    cLat: number,
    cLon: number,
    bearing: number,
    lengthM: number,
    shelterM: number,
    wDir: number
  ) => {
    const polyline = buildCorridorPolyline(cLat, cLon, bearing, lengthM);
    const shelterCoords = buildLeewardShelterPolygon(polyline, wDir, shelterM);

    const corridorSrc = map.getSource("corridor-line") as
      | maplibregl.GeoJSONSource
      | undefined;
    if (corridorSrc) {
      corridorSrc.setData({
        type: "Feature",
        properties: {},
        geometry: { type: "LineString", coordinates: polyline },
      });
    }

    const shelterSrc = map.getSource("shelter-zone") as
      | maplibregl.GeoJSONSource
      | undefined;
    if (shelterSrc) {
      shelterSrc.setData({
        type: "Feature",
        properties: {},
        geometry: {
          type: "Polygon",
          coordinates: shelterCoords,
        },
      });
    }

    const pinSrc = map.getSource("site-pin") as
      | maplibregl.GeoJSONSource
      | undefined;
    if (pinSrc) {
      pinSrc.setData({
        type: "Feature",
        properties: {},
        geometry: { type: "Point", coordinates: [cLon, cLat] },
      });
    }
  };

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: OPENFREEMAP_DARK_STYLE,
      center: [lon, lat],
      zoom: 10.6,
      minZoom: 6.5,
      maxZoom: 15,
      attributionControl: false,
      dragRotate: false,
    });

    map.on("load", () => {
      readyRef.current = true;

      map.addSource("shelter-zone", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      map.addLayer({
        id: "shelter-zone-fill",
        type: "fill",
        source: "shelter-zone",
        paint: {
          "fill-color": "#10B981",
          "fill-opacity": 0.16,
        },
      });

      map.addSource("corridor-line", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      map.addLayer({
        id: "corridor-line-stroke",
        type: "line",
        source: "corridor-line",
        layout: {
          "line-cap": "square",
          "line-join": "miter",
        },
        paint: {
          "line-color": "#10B981",
          "line-width": 2.5,
        },
      });

      map.addSource("site-pin", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      map.addLayer({
        id: "site-pin-outer",
        type: "circle",
        source: "site-pin",
        paint: {
          "circle-radius": 7,
          "circle-color": "#0A0B0D",
          "circle-stroke-color": "#10B981",
          "circle-stroke-width": 1.5,
        },
      });
      map.addLayer({
        id: "site-pin-core",
        type: "circle",
        source: "site-pin",
        paint: {
          "circle-radius": 2.5,
          "circle-color": "#F3F4F6",
        },
      });

      updateOverlays(
        map,
        lat,
        lon,
        corridorBearingDeg,
        corridorLengthM,
        shelteredZoneM,
        windDirDeg
      );
    });

    map.on("click", (e) => {
      const clampedLat = Math.max(22.2, Math.min(26.0, e.lngLat.lat));
      const clampedLon = Math.max(51.2, Math.min(56.0, e.lngLat.lng));
      clickHandlerRef.current(
        Number(clampedLat.toFixed(4)),
        Number(clampedLon.toFixed(4))
      );
    });

    mapRef.current = map;

    return () => {
      readyRef.current = false;
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current) return;
    updateOverlays(
      map,
      lat,
      lon,
      corridorBearingDeg,
      corridorLengthM,
      shelteredZoneM,
      windDirDeg
    );
  }, [lat, lon, corridorBearingDeg, corridorLengthM, shelteredZoneM, windDirDeg]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || flyTrigger === 0) return;
    map.flyTo({
      center: [lon, lat],
      zoom: corridorLengthM >= 4000 ? 10.6 : 11.4,
      duration: 650,
    });
  }, [flyTrigger, lat, lon, corridorLengthM]);

  const isRiskWind = windSpeedMs > thresholdUtMs;
  const windSignalColor = isRiskWind ? "#F59E0B" : "#10B981";
  const incidenceDeg = Math.round(
    Math.abs(Math.sin(((windDirDeg - corridorBearingDeg) * Math.PI) / 180)) * 90
  );

  return (
    <div className="relative h-[240px] w-full overflow-hidden border-b border-[#22262E] bg-[#0A0B0D]">
      <div
        ref={containerRef}
        className="h-full w-full cursor-crosshair"
        data-testid="al-dhafra-map"
      />

      {/* Top-left coordinate & bearing HUD */}
      <div className="pointer-events-none absolute left-2 top-2 rounded-sm border border-[#22262E] bg-[#0A0B0D]/90 px-2 py-1 text-[10px] tracking-wider text-[#F3F4F6] tabular-mono">
        <div className="flex items-center gap-2">
          <span>{lat.toFixed(4)}°N</span>
          <span className="text-[#6E7681]">/</span>
          <span>{lon.toFixed(4)}°E</span>
          <span className="text-[#6E7681]">·</span>
          <span className="text-[#10B981]">
            BRG {String(Math.round(corridorBearingDeg)).padStart(3, "0")}°
          </span>
        </div>
        <div className="mt-0.5 text-[9px] uppercase tracking-widest text-[#8B949E]">
          Click Map To Drop Pin In Al Dhafra
        </div>
      </div>

      {/* Top-right Live Wind-Bearing Vector HUD */}
      <div
        className="pointer-events-none absolute right-2 top-2 flex items-center gap-2 rounded-sm border border-[#22262E] bg-[#0A0B0D]/90 px-2 py-1.5"
        data-testid="wind-bearing-hud"
      >
        <svg
          width="34"
          height="34"
          viewBox="0 0 36 36"
          aria-label="Wind bearing vector"
          className="shrink-0"
        >
          <circle
            cx="18"
            cy="18"
            r="15"
            fill="none"
            stroke="#22262E"
            strokeWidth="1"
          />
          <text
            x="18"
            y="7.5"
            textAnchor="middle"
            fill="#6E7681"
            fontSize="5.5"
            fontFamily="JetBrains Mono, monospace"
          >
            N
          </text>
          {/* Corridor axis reference line */}
          <line
            x1="18"
            y1="8"
            x2="18"
            y2="28"
            stroke="#10B981"
            strokeWidth="1.2"
            strokeDasharray="2 1.5"
            transform={`rotate(${corridorBearingDeg} 18 18)`}
          />
          {/* Incoming wind vector arrow pointing downwind (from windDirDeg toward windDirDeg + 180) */}
          <g transform={`rotate(${(windDirDeg + 180) % 360} 18 18)`}>
            <line
              x1="18"
              y1="26"
              x2="18"
              y2="9"
              stroke={windSignalColor}
              strokeWidth="1.8"
            />
            <polygon points="18,7 14.8,12.5 21.2,12.5" fill={windSignalColor} />
          </g>
        </svg>

        <div className="leading-tight tabular-mono">
          <div className="text-[9px] uppercase tracking-wider text-[#8B949E]">
            WIND VECTOR
          </div>
          <div
            className="text-[11px] font-semibold"
            style={{ color: windSignalColor }}
          >
            {Math.round(windDirDeg)}° {compassCardinal(windDirDeg)} ·{" "}
            {windSpeedMs.toFixed(1)} m/s
          </div>
          <div className="text-[9px] text-[#8B949E]">
            INCIDENCE {incidenceDeg}° NORMAL
          </div>
        </div>
      </div>

      {/* Bottom-left Legend strip */}
      <div className="pointer-events-none absolute bottom-2 left-2 flex items-center gap-3 rounded-sm border border-[#22262E] bg-[#0A0B0D]/90 px-2 py-0.5 text-[9px] uppercase tracking-wider text-[#8B949E] tabular-mono">
        <span className="flex items-center gap-1">
          <span className="inline-block h-0.5 w-3 bg-[#10B981]" />
          Barrier Axis
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block h-2 w-2 border border-[#10B981]/60 bg-[#10B981]/20" />
          Leeward Shelter
        </span>
      </div>
    </div>
  );
};
