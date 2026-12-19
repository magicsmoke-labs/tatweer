import React, { useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import maplibregl from "maplibre-gl";
import { useLanguage } from "../i18n";
import {
  buildCorridorPolyline,
  buildLeewardShelterPolygon,
} from "../services/api";
import type {
  BarrierDesignId,
  RegionalCorridorStatus,
  WindStationSample,
} from "../types/simulation";
import { WindParticleLayer } from "./WindParticleLayer";

export interface AlDhafraMapHandle {
  zoomIn: () => void;
  zoomOut: () => void;
  recenter: () => void;
  flyToOverview: () => void;
  flyToSite: (lat: number, lon: number, lengthM: number) => void;
}

interface AlDhafraMapProps {
  lat: number;
  lon: number;
  corridorBearingDeg: number;
  corridorLengthM: number;
  shelteredZoneM: number;
  designId: BarrierDesignId;
  windDirDeg: number;
  windSpeedMs: number;
  thresholdUtMs: number;
  drawerOpen: boolean;
  isSimulating: boolean;
  activeScenarioId: string | null;
  regionalCorridors: RegionalCorridorStatus[];
  windStations: WindStationSample[];
  selectedHour: number;
  onSelectLocation: (lat: number, lon: number) => void;
  onSelectCorridor: (corridorId: string) => void;
}

const OPENFREEMAP_DARK_STYLE = "https://tiles.openfreemap.org/styles/dark";
const RTL_TEXT_PLUGIN_URL =
  "https://unpkg.com/@mapbox/mapbox-gl-rtl-text@0.2.3/mapbox-gl-rtl-text.min.js";

const OVERVIEW_CENTER: [number, number] = [53.52, 23.62];
const OVERVIEW_ZOOM = 8.15;

const DESIGN_SPEED_FACTOR: Record<BarrierDesignId, number> = {
  dense_weave: 0.24,
  cross_lattice: 0.30,
  spaced_vertical: 0.58,
  control: 1.0,
};

const CORRIDOR_NODE_LABELS: Record<string, string> = {
  etihad_rail: "ETIHAD RAIL",
  liwa_oasis: "LIWA FARMS",
  e45_highway: "E45 HWY",
  al_mirfa_coastal: "AL MIRFA",
};

function ensureRtlPluginRegistered(): void {
  try {
    if (maplibregl.getRTLTextPluginStatus() === "unavailable") {
      maplibregl.setRTLTextPlugin(RTL_TEXT_PLUGIN_URL, false).catch(() => {});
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
    // Ignore unsupported paint property
  }
}

function enhanceBasemapContrast(map: maplibregl.Map): void {
  safeSetPaint(map, "background", "background-color", "#0A0D13");
  safeSetPaint(map, "water", "fill-color", "#05070B");

  try {
    const waterLayer = map.getLayer("water") as
      | (maplibregl.LayerSpecification & {
          source?: string;
          "source-layer"?: string;
        })
      | undefined;
    if (waterLayer?.source && !map.getLayer("sitr-coastline-edge")) {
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
    // Optional coastline highlight
  }

  safeSetPaint(map, "highway_motorway_casing", "line-color", "#141A24");
  safeSetPaint(map, "highway_motorway_inner", "line-color", "#313D52");
  safeSetPaint(map, "highway_motorway_subtle", "line-color", "#263042");
  safeSetPaint(map, "highway_major_casing", "line-color", "#121720");
  safeSetPaint(map, "highway_major_inner", "line-color", "#273142");
  safeSetPaint(map, "highway_major_subtle", "line-color", "#1F2736");
  safeSetPaint(map, "highway_minor", "line-color", "#1A212E");

  safeSetPaint(map, "railway", "line-color", "#41506B");
  safeSetPaint(map, "railway_dashline", "line-color", "#556684");
  safeSetPaint(map, "railway_minor", "line-color", "#344157");

  safeSetPaint(map, "boundary_state", "line-color", "#2A3547");
  safeSetPaint(map, "boundary_country_z5-", "line-color", "#2E3A4E");

  for (const id of [
    "place_city_large",
    "place_city",
    "place_town",
    "place_state",
  ]) {
    safeSetPaint(map, id, "text-color", "#ECF2F8");
    safeSetPaint(map, id, "text-halo-color", "#05070B");
    safeSetPaint(map, id, "text-halo-width", 1.8);
    safeSetPaint(map, id, "text-halo-blur", 0.4);
  }

  for (const id of ["place_village", "place_suburb", "place_other"]) {
    safeSetPaint(map, id, "text-color", "#C8D3E3");
    safeSetPaint(map, id, "text-halo-color", "#05070B");
    safeSetPaint(map, id, "text-halo-width", 1.6);
  }

  for (const id of ["highway_name_motorway", "highway_name_other", "water_name"]) {
    safeSetPaint(map, id, "text-color", "#94A3B8");
    safeSetPaint(map, id, "text-halo-color", "#05070B");
    safeSetPaint(map, id, "text-halo-width", 1.4);
  }
}

export const AlDhafraMap = React.forwardRef<AlDhafraMapHandle, AlDhafraMapProps>(
  (
    {
      lat,
      lon,
      corridorBearingDeg,
      corridorLengthM,
      shelteredZoneM,
      designId,
      windDirDeg,
      windSpeedMs,
      thresholdUtMs,
      drawerOpen,
      isSimulating,
      activeScenarioId,
      regionalCorridors,
      windStations,
      selectedHour,
      onSelectLocation,
      onSelectCorridor,
    },
    ref
  ) => {
    const { t } = useLanguage();
    const containerRef = useRef<HTMLDivElement | null>(null);
    const mapRef = useRef<maplibregl.Map | null>(null);
    const markersRef = useRef<
      Map<
        string,
        {
          marker: maplibregl.Marker;
          halo: HTMLSpanElement;
          dot: HTMLSpanElement;
          labelWrap: HTMLSpanElement;
          labelText: HTMLSpanElement;
        }
      >
    >(new Map());
    const [mapInstance, setMapInstance] = useState<maplibregl.Map | null>(null);
    const syncPingMarkerRef = useRef<maplibregl.Marker | null>(null);
    const readyRef = useRef<boolean>(false);

    const clickLocationRef = useRef(onSelectLocation);
    clickLocationRef.current = onSelectLocation;
    const clickCorridorRef = useRef(onSelectCorridor);
    clickCorridorRef.current = onSelectCorridor;

    const drawerOpenRef = useRef(drawerOpen);
    drawerOpenRef.current = drawerOpen;

    const getCameraPadding = () => {
      const vw = typeof window !== "undefined" ? window.innerWidth : 1440;
      if (vw < 768) {
        return { top: 72, bottom: 130, left: 24, right: 24 };
      }
      const feedW = Math.min(340, Math.max(250, vw * 0.22));
      const drawerW = Math.min(440, Math.max(320, vw * 0.3));
      return {
        top: 72,
        bottom: 92,
        left: Math.round(feedW + 20),
        right: drawerOpenRef.current ? Math.round(drawerW + 24) : 36,
      };
    };

    const activeGeometry = useMemo(() => {
      const polyline = buildCorridorPolyline(
        lat,
        lon,
        corridorBearingDeg,
        corridorLengthM
      );
      const shelterCoords = buildLeewardShelterPolygon(
        polyline,
        windDirDeg,
        shelteredZoneM
      );
      return {
        polyline,
        shelterCoords,
        shelterRing: shelterCoords[0] ?? null,
      };
    }, [lat, lon, corridorBearingDeg, corridorLengthM, windDirDeg, shelteredZoneM]);

    useImperativeHandle(
      ref,
      () => ({
        zoomIn: () => {
          const map = mapRef.current;
          if (map) map.easeTo({ zoom: map.getZoom() + 1, duration: 220 });
        },
        zoomOut: () => {
          const map = mapRef.current;
          if (map) map.easeTo({ zoom: map.getZoom() - 1, duration: 220 });
        },
        recenter: () => {
          const map = mapRef.current;
          if (!map) return;
          map.flyTo({
            center: [lon, lat],
            zoom: corridorLengthM >= 4000 ? 10.6 : 11.4,
            padding: getCameraPadding(),
            duration: 550,
          });
        },
        flyToOverview: () => {
          const map = mapRef.current;
          if (!map) return;
          map.flyTo({
            center: OVERVIEW_CENTER,
            zoom: OVERVIEW_ZOOM,
            padding: getCameraPadding(),
            duration: 650,
          });
        },
        flyToSite: (targetLat: number, targetLon: number, lengthM: number) => {
          const map = mapRef.current;
          if (!map) return;
          map.flyTo({
            center: [targetLon, targetLat],
            zoom: lengthM >= 4000 ? 10.6 : 11.4,
            padding: {
              top: 72,
              bottom: 84,
              left: 310,
              right: window.innerWidth >= 1024 ? 465 : 36,
            },
            duration: 650,
          });
        },
      }),
      [lat, lon, corridorLengthM]
    );

    const updateActiveOverlays = (map: maplibregl.Map) => {
      const corridorSrc = map.getSource("corridor-line") as
        | maplibregl.GeoJSONSource
        | undefined;
      if (corridorSrc) {
        corridorSrc.setData({
          type: "Feature",
          properties: {},
          geometry: {
            type: "LineString",
            coordinates: activeGeometry.polyline,
          },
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
            coordinates: activeGeometry.shelterCoords,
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
          geometry: { type: "Point", coordinates: [lon, lat] },
        });
      }
    };

    useEffect(() => {
      if (!containerRef.current || mapRef.current) return;

      ensureRtlPluginRegistered();

      const map = new maplibregl.Map({
        container: containerRef.current,
        style: OPENFREEMAP_DARK_STYLE,
        center: OVERVIEW_CENTER,
        zoom: OVERVIEW_ZOOM,
        minZoom: 6.5,
        maxZoom: 15,
        attributionControl: false,
        dragRotate: false,
      });

      map.on("load", () => {
        readyRef.current = true;
        enhanceBasemapContrast(map);

        // Active corridor leeward shelter polygon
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

        // Active barrier axis line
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

        // Active site target reticle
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
            "circle-opacity": 0.12,
            "circle-stroke-color": "#10B981",
            "circle-stroke-width": 1,
            "circle-stroke-opacity": 0.45,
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

        updateActiveOverlays(map);
      });

      map.on("click", (e) => {
        const clampedLat = Math.max(22.2, Math.min(26.0, e.lngLat.lat));
        const clampedLon = Math.max(51.2, Math.min(56.0, e.lngLat.lng));
        clickLocationRef.current(
          Number(clampedLat.toFixed(4)),
          Number(clampedLon.toFixed(4))
        );
      });

      const resizeObserver = new ResizeObserver(() => {
        map.resize();
      });
      resizeObserver.observe(containerRef.current);

      mapRef.current = map;
      setMapInstance(map);

      return () => {
        resizeObserver.disconnect();
        markersRef.current.forEach(({ marker }) => marker.remove());
        markersRef.current.clear();
        if (syncPingMarkerRef.current) {
          syncPingMarkerRef.current.remove();
          syncPingMarkerRef.current = null;
        }
        readyRef.current = false;
        map.remove();
        mapRef.current = null;
        setMapInstance(null);
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
      const map = mapRef.current;
      if (!map || !readyRef.current) return;
      updateActiveOverlays(map);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeGeometry, lat, lon]);

    // Unified pin + hover-only sand-reveal label locked to the exact same MapLibre Marker
    useEffect(() => {
      const map = mapInstance;
      if (!map) return;

      const activeIds = new Set(regionalCorridors.map((c) => c.id));
      markersRef.current.forEach(({ marker }, id) => {
        if (!activeIds.has(id)) {
          marker.remove();
          markersRef.current.delete(id);
        }
      });

      for (const c of regionalCorridors) {
        const hourRec = c.hourly[selectedHour] ?? c.hourly[0];
        const windSpeed = hourRec?.wind_speed_ms ?? 0;
        const isMobilizing = (hourRec?.risk_level ?? "LOW") !== "LOW";
        const isSelected = activeScenarioId === c.id;
        const shortTag =
          t.corridors[c.id]?.tag ??
          CORRIDOR_NODE_LABELS[c.id] ??
          c.short_name.toUpperCase();
        const labelString = `${shortTag} · ${windSpeed.toFixed(1)} m/s`;

        const signalHex = isMobilizing ? "#F59E0B" : "#10B981";
        const labelBorderClass = isMobilizing
          ? "border-[#F59E0B]/50 text-[#F59E0B]"
          : isSelected
            ? "border-[#10B981]/55 text-[#10B981]"
            : "border-white/15 text-[#F3F4F6]";

        const labelBaseClass =
          "map-pin-label pointer-events-none absolute left-full top-1/2 ml-2 -translate-y-1/2 overflow-hidden whitespace-nowrap rounded-sm border bg-[#11141B]/90 px-2 py-1 backdrop-blur-md shadow-hud-float opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100";

        const existing = markersRef.current.get(c.id);
        if (existing) {
          existing.halo.style.borderColor = signalHex;
          existing.halo.style.backgroundColor = isMobilizing
            ? "rgba(245, 158, 11, 0.16)"
            : "rgba(16, 185, 129, 0.16)";
          existing.dot.style.backgroundColor = signalHex;
          existing.labelWrap.className = `${labelBaseClass} ${labelBorderClass}`;
          existing.labelText.textContent = labelString;
          existing.marker.setLngLat([c.lon, c.lat]);
        } else {
          const rootEl = document.createElement("div");
          rootEl.className = "map-pin-root";

          const btn = document.createElement("button");
          btn.type = "button";
          btn.className =
            "group map-pin-marker relative flex h-7 w-7 cursor-pointer items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#10B981]";
          btn.dataset.testid = `map-node-${c.id}`;
          btn.setAttribute("aria-label", `${c.name} (${windSpeed.toFixed(1)} m/s)`);
          btn.addEventListener("click", (evt) => {
            evt.stopPropagation();
            clickCorridorRef.current(c.id);
          });

          const halo = document.createElement("span");
          halo.className =
            "absolute h-6 w-6 rounded-full border transition-transform duration-150 group-hover:scale-115";
          halo.style.borderColor = signalHex;
          halo.style.backgroundColor = isMobilizing
            ? "rgba(245, 158, 11, 0.16)"
            : "rgba(16, 185, 129, 0.16)";
          halo.style.opacity = "0.75";

          const dot = document.createElement("span");
          dot.className =
            "relative h-2.5 w-2.5 rounded-full border-[1.5px] border-[#08090C]";
          dot.style.backgroundColor = signalHex;

          const labelWrap = document.createElement("span");
          labelWrap.className = `${labelBaseClass} ${labelBorderClass}`;
          labelWrap.dataset.testid = `map-node-label-${c.id}`;

          const gust = document.createElement("span");
          gust.setAttribute("aria-hidden", "true");
          gust.className =
            "map-pin-gust pointer-events-none absolute inset-y-0 left-0 w-10";

          const labelText = document.createElement("span");
          labelText.className =
            "map-pin-reveal relative z-10 block tabular-mono text-[10px] font-medium uppercase tracking-wider";
          labelText.textContent = labelString;

          labelWrap.appendChild(gust);
          labelWrap.appendChild(labelText);
          btn.appendChild(halo);
          btn.appendChild(dot);
          btn.appendChild(labelWrap);
          rootEl.appendChild(btn);

          const marker = new maplibregl.Marker({
            element: rootEl,
            anchor: "center",
          })
            .setLngLat([c.lon, c.lat])
            .addTo(map);

          markersRef.current.set(c.id, {
            marker,
            halo,
            dot,
            labelWrap,
            labelText,
          });
        }
      }
    }, [mapInstance, regionalCorridors, selectedHour, activeScenarioId, t]);

    // Animated emerald radar ping ring around active/dropped pin while fetching live telemetry
    useEffect(() => {
      const map = mapInstance;
      if (!map) return;

      if (isSimulating) {
        if (!syncPingMarkerRef.current) {
          const pingRoot = document.createElement("div");
          pingRoot.className = "pointer-events-none z-[12]";
          pingRoot.innerHTML =
            '<span data-testid="pin-sync-ping" class="relative flex h-10 w-10 items-center justify-center"><span class="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#10B981]/45"></span><span class="relative inline-flex h-3 w-3 rounded-full border-2 border-[#08090C] bg-[#10B981]"></span></span>';
          syncPingMarkerRef.current = new maplibregl.Marker({
            element: pingRoot,
            anchor: "center",
          })
            .setLngLat([lon, lat])
            .addTo(map);
        } else {
          syncPingMarkerRef.current.setLngLat([lon, lat]);
        }
      } else if (syncPingMarkerRef.current) {
        syncPingMarkerRef.current.remove();
        syncPingMarkerRef.current = null;
      }
    }, [mapInstance, isSimulating, lat, lon]);

    return (
      <div className="relative h-full w-full overflow-hidden bg-[#08090C]">
        <div
          ref={containerRef}
          className="h-full w-full cursor-crosshair"
          data-testid="al-dhafra-map"
        />

        {/* Animated 8-Station Spatial IDW Wind & Sand-Drift Streamlines Overlay */}
        <WindParticleLayer
          map={mapInstance}
          windStations={windStations}
          fallbackWindSpeedMs={windSpeedMs}
          fallbackWindDirDeg={windDirDeg}
          thresholdUtMs={thresholdUtMs}
          shelterPolygonGeo={activeGeometry.shelterRing}
          barrierSpeedFactor={DESIGN_SPEED_FACTOR[designId] ?? 0.3}
          barrierActive={designId !== "control"}
        />
      </div>
    );
  }
);

AlDhafraMap.displayName = "AlDhafraMap";
