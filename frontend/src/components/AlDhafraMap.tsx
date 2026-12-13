import React, { useEffect, useRef } from "react";
import maplibregl from "maplibre-gl";
import {
  buildCorridorPolyline,
  buildLeewardShelterPolygon,
} from "../services/api";
import type { ScenarioPreset } from "../types/simulation";

interface AlDhafraMapProps {
  lat: number;
  lon: number;
  corridorBearingDeg: number;
  corridorLengthM: number;
  shelteredZoneM: number;
  windDirDeg: number;
  windSpeedMs: number;
  thresholdUtMs: number;
  meanTempC?: number;
  meanRhPct?: number;
  activeScenario: ScenarioPreset | null;
  flyTrigger: number;
  onSelectLocation: (lat: number, lon: number) => void;
}

const OPENFREEMAP_DARK_STYLE = "https://tiles.openfreemap.org/styles/dark";
const RTL_TEXT_PLUGIN_URL =
  "https://unpkg.com/@mapbox/mapbox-gl-rtl-text@0.2.3/mapbox-gl-rtl-text.min.js";

const CAMERA_PADDING = { top: 84, bottom: 185, left: 32, right: 32 };

function ensureRtlPluginRegistered(): void {
  try {
    if (maplibregl.getRTLTextPluginStatus() === "unavailable") {
      maplibregl.setRTLTextPlugin(RTL_TEXT_PLUGIN_URL, false).catch(() => {
        // Non-fatal fallback when offline without CDN access
      });
    }
  } catch {
    // Ignore duplicate registration in React StrictMode
  }
}

function safeSetPaint(
  map: maplibregl.Map,
  layerId: string,
  prop: string,
  value: unknown
): void {
  try {
    if (map.getLayer(layerId)) {
      map.setPaintProperty(layerId, prop, value);
    }
  } catch {
    // Ignore unsupported paint property on style variations
  }
}

function enhanceBasemapContrast(map: maplibregl.Map): void {
  // Distinct desert land canvas vs deep Persian Gulf water
  safeSetPaint(map, "background", "background-color", "#0B0E14");
  safeSetPaint(map, "water", "fill-color", "#05070B");

  // Crisp Gulf coastline highlight derived dynamically from OpenFreeMap's water source
  try {
    const waterLayer = map.getLayer("water") as
      | (maplibregl.LayerSpecification & { source?: string; "source-layer"?: string })
      | undefined;
    if (
      waterLayer?.source &&
      !map.getLayer("sitr-coastline-edge")
    ) {
      const beforeId = map.getLayer("water_name") ? "water_name" : undefined;
      map.addLayer(
        {
          id: "sitr-coastline-edge",
          type: "line",
          source: waterLayer.source,
          "source-layer": waterLayer["source-layer"] ?? "water",
          paint: {
            "line-color": "#28364B",
            "line-width": 1.25,
            "line-opacity": 0.9,
          },
        },
        beforeId
      );
    }
  } catch {
    // Coastline enhancement is optional
  }

  // Boost Al Dhafra road network (E11, E45, Liwa) legibility
  safeSetPaint(map, "highway_motorway_casing", "line-color", "#141A24");
  safeSetPaint(map, "highway_motorway_inner", "line-color", "#313D52");
  safeSetPaint(map, "highway_motorway_subtle", "line-color", "#263042");
  safeSetPaint(map, "highway_major_casing", "line-color", "#121720");
  safeSetPaint(map, "highway_major_inner", "line-color", "#273142");
  safeSetPaint(map, "highway_major_subtle", "line-color", "#1F2736");
  safeSetPaint(map, "highway_minor", "line-color", "#1A212E");

  // Surface Etihad Rail freight tracks clearly on the dark basemap
  safeSetPaint(map, "railway", "line-color", "#41506B");
  safeSetPaint(map, "railway_dashline", "line-color", "#556684");
  safeSetPaint(map, "railway_minor", "line-color", "#344157");

  // Subtle regional & international boundaries
  safeSetPaint(map, "boundary_state", "line-color", "#2A3547");
  safeSetPaint(map, "boundary_country_z5-", "line-color", "#2E3A4E");

  // High-contrast bilingual English + connected Arabic Al Dhafra place labels
  const primaryPlaces = [
    "place_city_large",
    "place_city",
    "place_town",
    "place_state",
  ];
  for (const id of primaryPlaces) {
    safeSetPaint(map, id, "text-color", "#ECF2F8");
    safeSetPaint(map, id, "text-halo-color", "#05070B");
    safeSetPaint(map, id, "text-halo-width", 1.8);
    safeSetPaint(map, id, "text-halo-blur", 0.4);
  }

  const secondaryPlaces = ["place_village", "place_suburb", "place_other"];
  for (const id of secondaryPlaces) {
    safeSetPaint(map, id, "text-color", "#C8D3E3");
    safeSetPaint(map, id, "text-halo-color", "#05070B");
    safeSetPaint(map, id, "text-halo-width", 1.6);
  }

  const infraLabels = [
    "highway_name_motorway",
    "highway_name_other",
    "water_name",
  ];
  for (const id of infraLabels) {
    safeSetPaint(map, id, "text-color", "#94A3B8");
    safeSetPaint(map, id, "text-halo-color", "#05070B");
    safeSetPaint(map, id, "text-halo-width", 1.4);
  }
}

function compassCardinal(deg: number): string {
  const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  const idx = Math.round((deg % 360) / 45) % 8;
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
  meanTempC,
  meanRhPct,
  activeScenario,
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

    ensureRtlPluginRegistered();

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
      enhanceBasemapContrast(map);

      map.jumpTo({
        center: [lon, lat],
        zoom: corridorLengthM >= 4000 ? 10.6 : 11.4,
        padding: CAMERA_PADDING,
      });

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
      map.addLayer({
        id: "shelter-zone-outline",
        type: "line",
        source: "shelter-zone",
        paint: {
          "line-color": "#10B981",
          "line-width": 1,
          "line-opacity": 0.45,
          "line-dasharray": [3, 2],
        },
      });

      map.addSource("corridor-line", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      map.addLayer({
        id: "corridor-line-casing",
        type: "line",
        source: "corridor-line",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": "#05070B",
          "line-width": 6,
          "line-opacity": 0.8,
        },
      });
      map.addLayer({
        id: "corridor-line-stroke",
        type: "line",
        source: "corridor-line",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": "#10B981",
          "line-width": 3,
        },
      });

      map.addSource("site-pin", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      map.addLayer({
        id: "site-pin-halo",
        type: "circle",
        source: "site-pin",
        paint: {
          "circle-radius": 14,
          "circle-color": "#10B981",
          "circle-opacity": 0.1,
          "circle-stroke-color": "#10B981",
          "circle-stroke-width": 1,
          "circle-stroke-opacity": 0.4,
        },
      });
      map.addLayer({
        id: "site-pin-outer",
        type: "circle",
        source: "site-pin",
        paint: {
          "circle-radius": 6.5,
          "circle-color": "#08090C",
          "circle-stroke-color": "#10B981",
          "circle-stroke-width": 2,
        },
      });
      map.addLayer({
        id: "site-pin-core",
        type: "circle",
        source: "site-pin",
        paint: {
          "circle-radius": 2.4,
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

    const resizeObserver = new ResizeObserver(() => {
      map.resize();
    });
    resizeObserver.observe(containerRef.current);

    mapRef.current = map;

    return () => {
      resizeObserver.disconnect();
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
      padding: CAMERA_PADDING,
      duration: 650,
    });
  }, [flyTrigger, lat, lon, corridorLengthM]);

  const handleZoom = (delta: number) => {
    const map = mapRef.current;
    if (!map) return;
    map.easeTo({ zoom: map.getZoom() + delta, duration: 220 });
  };

  const handleRecenter = () => {
    const map = mapRef.current;
    if (!map) return;
    map.flyTo({
      center: [lon, lat],
      zoom: corridorLengthM >= 4000 ? 10.6 : 11.4,
      padding: CAMERA_PADDING,
      duration: 500,
    });
  };

  const isRiskWind = windSpeedMs > thresholdUtMs;
  const windSignalColor = isRiskWind ? "#F59E0B" : "#10B981";
  const incidenceDeg = Math.round(
    Math.abs(Math.sin(((windDirDeg - corridorBearingDeg) * Math.PI) / 180)) * 90
  );

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#08090C]">
      <div
        ref={containerRef}
        className="h-full w-full cursor-crosshair"
        data-testid="al-dhafra-map"
      />

      {/* Top-Left Floating Tactical Site Brief HUD + Repositioned Zoom/Recenter Controls */}
      <div className="pointer-events-none absolute left-3.5 top-3.5 flex flex-col items-start gap-2">
        <div className="max-w-[360px] rounded-md border border-white/[0.08] bg-[#11141B]/90 px-3.5 py-2.5 backdrop-blur-md shadow-hud-float">
          <div className="flex items-center justify-between gap-3">
            <h2 className="truncate text-[13px] font-semibold text-[#F3F4F6]">
              {activeScenario ? activeScenario.name : "Custom Al Dhafra Corridor"}
            </h2>
            <span className="shrink-0 rounded border border-[#10B981]/35 bg-[#10B981]/10 px-1.5 py-0.5 text-[10px] font-medium text-[#10B981] tabular-mono">
              {activeScenario ? activeScenario.category : "Pin Drop"}
            </span>
          </div>

          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-[#CBD5E1] tabular-mono">
            <span>{lat.toFixed(4)}°N</span>
            <span className="text-[#475569]">·</span>
            <span>{lon.toFixed(4)}°E</span>
            <span className="text-[#475569]">·</span>
            <span className="text-[#10B981]">
              BRG {String(Math.round(corridorBearingDeg)).padStart(3, "0")}°
            </span>
          </div>

          <p className="mt-1.5 line-clamp-2 text-[11px] leading-relaxed text-[#94A3B8]">
            {activeScenario
              ? activeScenario.citation
              : "Click anywhere in Al Dhafra to reposition the protection corridor and evaluate local windblown drift."}
          </p>

          <div className="mt-2 flex items-center gap-3 border-t border-white/[0.06] pt-1.5 text-[10px] text-[#94A3B8]">
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-0.5 w-3 rounded-full bg-[#10B981]" />
              Barrier axis
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2 w-2 rounded-[2px] border border-[#10B981]/60 bg-[#10B981]/20" />
              Leeward shelter
            </span>
            <span className="ml-auto text-[#64748B]">Click map to relocate</span>
          </div>
        </div>

        {/* Tactical Map Zoom / Recenter Controls cleanly positioned below Corridor Card */}
        <div
          className="pointer-events-auto flex items-center overflow-hidden rounded-md border border-white/[0.08] bg-[#11141B]/90 backdrop-blur-md shadow-hud-float"
          data-testid="map-zoom-controls"
        >
          <button
            type="button"
            onClick={() => handleZoom(1)}
            aria-label="Zoom in"
            title="Zoom in"
            className="flex h-7 w-7 cursor-pointer items-center justify-center text-[13px] font-medium text-[#CBD5E1] transition-colors hover:bg-[#181C26] hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-[#10B981]"
          >
            +
          </button>
          <button
            type="button"
            onClick={() => handleZoom(-1)}
            aria-label="Zoom out"
            title="Zoom out"
            className="flex h-7 w-7 cursor-pointer items-center justify-center border-l border-white/[0.07] text-[13px] font-medium text-[#CBD5E1] transition-colors hover:bg-[#181C26] hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-[#10B981]"
          >
            −
          </button>
          <button
            type="button"
            onClick={handleRecenter}
            aria-label="Recenter on active corridor"
            title="Recenter on corridor"
            className="flex h-7 w-7 cursor-pointer items-center justify-center border-l border-white/[0.07] text-[#94A3B8] transition-colors hover:bg-[#181C26] hover:text-[#10B981] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-[#10B981]"
          >
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <circle cx="8" cy="8" r="4.5" stroke="currentColor" strokeWidth="1.4" />
              <circle cx="8" cy="8" r="1.3" fill="currentColor" />
            </svg>
          </button>
        </div>
      </div>

      {/* Top-Right Wind Vector Compass HUD (unobstructed) */}
      <div className="pointer-events-none absolute right-3.5 top-3.5">
        <div
          className="flex items-center gap-3 rounded-md border border-white/[0.08] bg-[#11141B]/90 px-3 py-2 backdrop-blur-md shadow-hud-float"
          data-testid="wind-bearing-hud"
        >
          <svg
            width="42"
            height="42"
            viewBox="0 0 42 42"
            aria-label="Wind bearing vector"
            className="shrink-0"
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
            {/* Corridor axis dashed emerald line */}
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
            {/* Wind flow vector pointing downwind */}
            <g transform={`rotate(${(windDirDeg + 180) % 360} 21 21)`}>
              <line
                x1="21"
                y1="30"
                x2="21"
                y2="11"
                stroke={windSignalColor}
                strokeWidth="2"
              />
              <polygon
                points="21,8.5 17.5,14.5 24.5,14.5"
                fill={windSignalColor}
              />
            </g>
          </svg>

          <div className="leading-snug">
            <div className="text-[11px] font-medium text-[#94A3B8]">
              Wind vector
            </div>
            <div
              className="text-[12px] font-semibold tabular-mono"
              style={{ color: windSignalColor }}
            >
              {Math.round(windDirDeg)}° {compassCardinal(windDirDeg)} ·{" "}
              {windSpeedMs.toFixed(1)} m/s
            </div>
            <div className="text-[10px] text-[#94A3B8] tabular-mono">
              {incidenceDeg}° normal
              {meanTempC !== undefined && meanRhPct !== undefined
                ? ` · ${meanTempC.toFixed(0)}°C · ${meanRhPct.toFixed(0)}% RH`
                : ""}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
