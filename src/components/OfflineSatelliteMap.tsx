"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import type { Airport } from "@/lib/flight/airports";
import {
  computeViewingCone,
  splitAntimeridianPolylines,
  type FlightPathPoint,
  type RouteLandmark,
  type WindowSide,
} from "@/lib/flight/geodesic";
import { getCachedTileBlob, putCachedTileBlob } from "@/lib/offline/tileCache";

export interface OfflineSatelliteMapProps {
  origin: Airport;
  destination: Airport;
  pathPoints: FlightPathPoint[];
  currentPoint: FlightPathPoint;
  gpsOverride: { lat: number; lng: number } | null;
  seatSide: WindowSide;
  landmarks: RouteLandmark[];
  selectedLandmarkId: string | null;
  onSelectLandmark: (id: string) => void;
  airplaneMode: boolean;
  followAircraft: boolean;
  cacheVersion: number;
  isFullscreen?: boolean;
}

function drawOfflineFallbackTile(
  canvas: HTMLCanvasElement,
  coords: L.Coords
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.fillStyle = "#081222";
  ctx.fillRect(0, 0, 256, 256);

  // Subtle radar/topographic grid
  ctx.strokeStyle = "rgba(56, 189, 248, 0.10)";
  ctx.lineWidth = 1;
  for (let i = 0; i <= 256; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }

  ctx.fillStyle = "rgba(148, 163, 184, 0.32)";
  ctx.font = "10px monospace";
  ctx.fillText(`Z${coords.z} ${coords.x}/${coords.y}`, 10, 20);
  ctx.fillStyle = "rgba(56, 189, 248, 0.25)";
  ctx.fillText("OUTSIDE OFFLINE CORRIDOR", 10, 242);
}

function createOfflineSatelliteLayer(getAirplaneMode: () => boolean) {
  const OfflineLayer = L.GridLayer.extend({
    createTile(coords: L.Coords, done: L.DoneCallback) {
      const tile = document.createElement("canvas");
      tile.width = 256;
      tile.height = 256;

      const n = 2 ** coords.z;
      const x = ((coords.x % n) + n) % n;
      const y = coords.y;

      if (y < 0 || y >= n || coords.z < 0 || coords.z > 11) {
        drawOfflineFallbackTile(tile, coords);
        setTimeout(() => done(undefined, tile), 0);
        return tile;
      }

      const drawBlob = (blob: Blob) => {
        const url = URL.createObjectURL(blob);
        const img = new Image();
        img.onload = () => {
          const ctx = tile.getContext("2d");
          if (ctx) ctx.drawImage(img, 0, 0, 256, 256);
          URL.revokeObjectURL(url);
          done(undefined, tile);
        };
        img.onerror = () => {
          URL.revokeObjectURL(url);
          drawOfflineFallbackTile(tile, coords);
          done(undefined, tile);
        };
        img.src = url;
      };

      getCachedTileBlob(coords.z, x, y)
        .then(async (cached) => {
          if (cached) {
            drawBlob(cached);
            return;
          }

          if (getAirplaneMode() || (typeof navigator !== "undefined" && !navigator.onLine)) {
            drawOfflineFallbackTile(tile, coords);
            done(undefined, tile);
            return;
          }

          try {
            const res = await fetch(`/api/tiles/${coords.z}/${x}/${y}`);
            if (!res.ok) {
              drawOfflineFallbackTile(tile, coords);
              done(undefined, tile);
              return;
            }
            const blob = await res.blob();
            // Opportunistically cache viewed tiles for offline use
            putCachedTileBlob(coords.z, x, y, blob).catch(() => undefined);
            drawBlob(blob);
          } catch {
            drawOfflineFallbackTile(tile, coords);
            done(undefined, tile);
          }
        })
        .catch(() => {
          drawOfflineFallbackTile(tile, coords);
          done(undefined, tile);
        });

      return tile;
    },
  });

  return new (OfflineLayer as unknown as new (opts?: L.GridLayerOptions) => L.GridLayer)({
    tileSize: 256,
    minZoom: 2,
    maxZoom: 10,
    attribution: "Satellite: Esri World Imagery · Cached locally for offline flight use",
  });
}

function createAirportIcon(code: string, isOrigin: boolean) {
  return L.divIcon({
    className: "windowseat-airport-marker",
    html: `<div style="display:flex;align-items:center;gap:4px;background:rgba(7,13,25,0.92);border:1.5px solid ${
      isOrigin ? "#38BDF8" : "#10B981"
    };color:#F1F5F9;padding:3px 7px;border-radius:999px;font-family:var(--font-mono),monospace;font-size:11px;font-weight:700;box-shadow:0 4px 12px rgba(0,0,0,0.55);white-space:nowrap;">
      <span style="width:6px;height:6px;border-radius:999px;background:${
        isOrigin ? "#38BDF8" : "#10B981"
      };display:inline-block;"></span>
      ${code}
    </div>`,
    iconSize: [56, 24],
    iconAnchor: [28, 12],
  });
}

function createPlaneIcon(bearing: number) {
  return L.divIcon({
    className: "windowseat-plane-marker",
    html: `<div style="position:relative;width:40px;height:40px;display:flex;align-items:center;justify-content:center;">
      <div class="animate-beacon" style="position:absolute;width:32px;height:32px;border-radius:999px;border:2px solid #38BDF8;background:rgba(56,189,248,0.18);"></div>
      <div style="transform:rotate(${Math.round(bearing)}deg);transition:transform 180ms linear;filter:drop-shadow(0 3px 8px rgba(0,0,0,0.8));">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="#F8FAFC" stroke="#070D19" stroke-width="1">
          <path d="M12 2L14.3 9.2L21 12.2V14.3L14.2 12.8L13.7 18.6L16.5 20.5V22L12 20.8L7.5 22V20.5L10.3 18.6L9.8 12.8L3 14.3V12.2L9.7 9.2L12 2Z"/>
        </svg>
      </div>
    </div>`,
    iconSize: [40, 40],
    iconAnchor: [20, 20],
  });
}

function createLandmarkIcon(
  name: string,
  isSelected: boolean,
  isInWindow: boolean,
  isMatchingSide: boolean
) {
  const dotColor = isSelected
    ? "#F59E0B"
    : isInWindow
    ? "#38BDF8"
    : isMatchingSide
    ? "#E2E8F0"
    : "#64748B";
  const ring = isSelected
    ? "0 0 0 4px rgba(245,158,11,0.35)"
    : isInWindow
    ? "0 0 0 4px rgba(56,189,248,0.32)"
    : "0 2px 6px rgba(0,0,0,0.6)";

  return L.divIcon({
    className: "windowseat-landmark-marker",
    html: `<div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-50%);cursor:pointer;">
      <div style="width:${isSelected || isInWindow ? 12 : 9}px;height:${
      isSelected || isInWindow ? 12 : 9
    }px;border-radius:999px;background:${dotColor};border:2px solid #070D19;box-shadow:${ring};transition:transform 150ms ease;"></div>
      ${
        isSelected || isInWindow
          ? `<div style="margin-top:3px;background:rgba(7,13,25,0.88);border:1px solid ${
              isSelected ? "rgba(245,158,11,0.65)" : "rgba(56,189,248,0.5)"
            };color:#F1F5F9;padding:2px 6px;border-radius:6px;font-size:10px;font-weight:600;white-space:nowrap;backdrop-filter:blur(4px);">${name}</div>`
          : ""
      }
    </div>`,
    iconSize: [14, 14],
    iconAnchor: [7, 7],
  });
}

export default function OfflineSatelliteMap({
  origin,
  destination,
  pathPoints,
  currentPoint,
  gpsOverride,
  seatSide,
  landmarks,
  selectedLandmarkId,
  onSelectLandmark,
  airplaneMode,
  followAircraft,
  cacheVersion,
  isFullscreen = false,
}: OfflineSatelliteMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.GridLayer | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);
  const dynamicLayerRef = useRef<L.LayerGroup | null>(null);
  const landmarksLayerRef = useRef<L.LayerGroup | null>(null);
  const airplaneModeRef = useRef(airplaneMode);

  airplaneModeRef.current = airplaneMode;

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [currentPoint.lat, currentPoint.lng],
      zoom: 5,
      minZoom: 2,
      maxZoom: 10,
      zoomControl: true,
      worldCopyJump: true,
    });

    const satelliteLayer = createOfflineSatelliteLayer(() => airplaneModeRef.current);
    satelliteLayer.addTo(map);

    routeLayerRef.current = L.layerGroup().addTo(map);
    landmarksLayerRef.current = L.layerGroup().addTo(map);
    dynamicLayerRef.current = L.layerGroup().addTo(map);
    tileLayerRef.current = satelliteLayer;
    mapRef.current = map;

    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            map.invalidateSize({ animate: false });
          })
        : null;
    if (resizeObserver && containerRef.current) {
      resizeObserver.observe(containerRef.current);
    }

    return () => {
      resizeObserver?.disconnect();
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      routeLayerRef.current = null;
      landmarksLayerRef.current = null;
      dynamicLayerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Redraw tile layer when airplane mode toggles or offline pack finishes downloading
  useEffect(() => {
    tileLayerRef.current?.redraw();
  }, [airplaneMode, cacheVersion]);

  // Fit bounds & draw static route + airport markers when route changes
  useEffect(() => {
    const map = mapRef.current;
    const routeGroup = routeLayerRef.current;
    if (!map || !routeGroup) return;

    routeGroup.clearLayers();

    const segments = splitAntimeridianPolylines(pathPoints);
    for (const seg of segments) {
      L.polyline(seg, {
        color: "#38BDF8",
        weight: 2.5,
        opacity: 0.45,
        dashArray: "6 8",
      }).addTo(routeGroup);
    }

    L.marker([origin.lat, origin.lng], {
      icon: createAirportIcon(origin.code, true),
      interactive: false,
    }).addTo(routeGroup);

    L.marker([destination.lat, destination.lng], {
      icon: createAirportIcon(destination.code, false),
      interactive: false,
    }).addTo(routeGroup);

    // Fit map cleanly to the route corridor
    if (segments.length === 1 && segments[0].length > 1) {
      const bounds = L.latLngBounds(segments[0]);
      map.fitBounds(bounds, { padding: [48, 48], maxZoom: 6 });
    } else {
      map.setView([currentPoint.lat, currentPoint.lng], 4);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [origin.code, destination.code, pathPoints]);

  // Update completed path leg, viewing cone, and live aircraft marker
  useEffect(() => {
    const map = mapRef.current;
    const dynGroup = dynamicLayerRef.current;
    if (!map || !dynGroup) return;

    dynGroup.clearLayers();

    const activeLat = gpsOverride?.lat ?? currentPoint.lat;
    const activeLng = gpsOverride?.lng ?? currentPoint.lng;

    // Completed portion of flight path
    const completedPoints = pathPoints.filter(
      (p) => p.progress <= currentPoint.progress
    );
    completedPoints.push(currentPoint);
    const completedSegments = splitAntimeridianPolylines(completedPoints);
    for (const seg of completedSegments) {
      L.polyline(seg, {
        color: "#38BDF8",
        weight: 3.5,
        opacity: 0.95,
      }).addTo(dynGroup);
    }

    // Window viewing cone polygon
    const coneCoords = computeViewingCone(
      activeLat,
      activeLng,
      currentPoint.bearing,
      seatSide,
      210
    );
    const coneColor = seatSide === "left" ? "#38BDF8" : "#F59E0B";
    L.polygon(coneCoords, {
      color: coneColor,
      weight: 1.2,
      opacity: 0.55,
      fillColor: coneColor,
      fillOpacity: 0.14,
      interactive: false,
    }).addTo(dynGroup);

    // Aircraft marker
    L.marker([activeLat, activeLng], {
      icon: createPlaneIcon(currentPoint.bearing),
      zIndexOffset: 1000,
    }).addTo(dynGroup);

    if (followAircraft) {
      map.panTo([activeLat, activeLng], { animate: true, duration: 0.35 });
    }
  }, [currentPoint, gpsOverride, seatSide, pathPoints, followAircraft]);

  // Render landmark markers
  useEffect(() => {
    const lmGroup = landmarksLayerRef.current;
    if (!lmGroup) return;
    lmGroup.clearLayers();

    for (const item of landmarks) {
      const isMatchingSide = item.side === seatSide || item.side === "below";
      const isInWindow =
        isMatchingSide &&
        currentPoint.progress >= item.windowStartProgress &&
        currentPoint.progress <= item.windowEndProgress;
      const isSelected = item.landmark.id === selectedLandmarkId;

      const marker = L.marker([item.landmark.lat, item.landmark.lng], {
        icon: createLandmarkIcon(
          item.landmark.name,
          isSelected,
          isInWindow,
          isMatchingSide
        ),
        zIndexOffset: isSelected ? 900 : isInWindow ? 700 : 300,
      });

      marker.on("click", () => {
        onSelectLandmark(item.landmark.id);
      });

      marker.addTo(lmGroup);
    }
  }, [landmarks, seatSide, currentPoint.progress, selectedLandmarkId, onSelectLandmark]);

  // Smoothly pan to selected landmark when user clicks it in the sidebar
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedLandmarkId) return;
    const match = landmarks.find((l) => l.landmark.id === selectedLandmarkId);
    if (match) {
      map.flyTo([match.landmark.lat, match.landmark.lng], Math.max(map.getZoom(), 6), {
        duration: 0.6,
      });
    }
  }, [selectedLandmarkId, landmarks]);

  return (
    <div
      className={`relative h-full w-full overflow-hidden bg-[#060B14] transition-all duration-200 ${
        isFullscreen
          ? "rounded-none border-0"
          : "rounded-2xl border border-slate-800/80"
      }`}
    >
      <div ref={containerRef} className="h-full w-full" />
    </div>
  );
}
