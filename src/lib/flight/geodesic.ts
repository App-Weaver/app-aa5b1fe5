import type { Airport } from "./airports";
import type { AerialLandmark } from "./landmarks";

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;
const EARTH_RADIUS_KM = 6371;

export interface FlightPathPoint {
  lat: number;
  lng: number;
  progress: number; // 0..1
  bearing: number; // 0..360 deg true
  altitudeFt: number;
  groundspeedKts: number;
  elapsedMin: number;
}

export type WindowSide = "left" | "right";

export interface RouteLandmark {
  landmark: AerialLandmark;
  progress: number; // 0..1 along route
  etaMinutes: number;
  crossTrackKm: number;
  side: WindowSide | "below";
  clockPosition: string;
  windowStartProgress: number;
  windowEndProgress: number;
}

export interface TileCoord {
  z: number;
  x: number;
  y: number;
}

export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const dLat = (lat2 - lat1) * DEG_TO_RAD;
  const dLng = (lng2 - lng1) * DEG_TO_RAD;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * DEG_TO_RAD) *
      Math.cos(lat2 * DEG_TO_RAD) *
      Math.sin(dLng / 2) ** 2;
  return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function initialBearing(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const phi1 = lat1 * DEG_TO_RAD;
  const phi2 = lat2 * DEG_TO_RAD;
  const dLambda = (lng2 - lng1) * DEG_TO_RAD;
  const y = Math.sin(dLambda) * Math.cos(phi2);
  const x =
    Math.cos(phi1) * Math.sin(phi2) -
    Math.sin(phi1) * Math.cos(phi2) * Math.cos(dLambda);
  return ((Math.atan2(y, x) * RAD_TO_DEG) + 360) % 360;
}

export function interpolateGreatCircle(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
  fraction: number
): { lat: number; lng: number } {
  const f = Math.max(0, Math.min(1, fraction));
  const phi1 = lat1 * DEG_TO_RAD;
  const lam1 = lng1 * DEG_TO_RAD;
  const phi2 = lat2 * DEG_TO_RAD;
  const lam2 = lng2 * DEG_TO_RAD;

  const sinPhi1 = Math.sin(phi1);
  const cosPhi1 = Math.cos(phi1);
  const sinPhi2 = Math.sin(phi2);
  const cosPhi2 = Math.cos(phi2);

  const cosDelta = Math.max(
    -1,
    Math.min(1, sinPhi1 * sinPhi2 + cosPhi1 * cosPhi2 * Math.cos(lam2 - lam1))
  );
  const delta = Math.acos(cosDelta);

  if (delta < 1e-6) {
    return { lat: lat1, lng: lng1 };
  }

  const sinDelta = Math.sin(delta);
  const a = Math.sin((1 - f) * delta) / sinDelta;
  const b = Math.sin(f * delta) / sinDelta;

  const x = a * cosPhi1 * Math.cos(lam1) + b * cosPhi2 * Math.cos(lam2);
  const y = a * cosPhi1 * Math.sin(lam1) + b * cosPhi2 * Math.sin(lam2);
  const z = a * sinPhi1 + b * sinPhi2;

  const lat = Math.atan2(z, Math.sqrt(x * x + y * y)) * RAD_TO_DEG;
  const lng = Math.atan2(y, x) * RAD_TO_DEG;
  return { lat, lng };
}

function estimateAltitudeFt(progress: number, distanceKm: number): number {
  const cruiseFt =
    distanceKm > 4000 ? 38000 : distanceKm > 1500 ? 36000 : 32000;
  if (progress < 0.08) {
    return Math.round(cruiseFt * Math.sin((progress / 0.08) * (Math.PI / 2)));
  }
  if (progress > 0.9) {
    return Math.round(
      cruiseFt * Math.sin(((1 - progress) / 0.1) * (Math.PI / 2))
    );
  }
  return cruiseFt;
}

function estimateGroundspeedKts(progress: number, distanceKm: number, durationMin: number): number {
  const avgKts = Math.round(((distanceKm / 1.852) / Math.max(0.5, durationMin / 60)));
  const cruiseKts = Math.max(380, Math.min(540, avgKts + 25));
  if (progress < 0.05) {
    return Math.round(160 + (cruiseKts - 160) * (progress / 0.05));
  }
  if (progress > 0.93) {
    return Math.round(150 + (cruiseKts - 150) * ((1 - progress) / 0.07));
  }
  return cruiseKts;
}

export function generateFlightPath(
  origin: Pick<Airport, "lat" | "lng">,
  destination: Pick<Airport, "lat" | "lng">,
  durationMinutes: number,
  segments = 120
): { points: FlightPathPoint[]; distanceKm: number } {
  const distanceKm = Math.round(
    haversineDistanceKm(origin.lat, origin.lng, destination.lat, destination.lng)
  );

  const rawCoords: Array<{ lat: number; lng: number; progress: number }> = [];
  for (let i = 0; i <= segments; i++) {
    const progress = i / segments;
    const pt = interpolateGreatCircle(
      origin.lat,
      origin.lng,
      destination.lat,
      destination.lng,
      progress
    );
    rawCoords.push({ ...pt, progress });
  }

  const points: FlightPathPoint[] = rawCoords.map((pt, idx) => {
    const next = rawCoords[Math.min(idx + 1, rawCoords.length - 1)];
    const prev = rawCoords[Math.max(idx - 1, 0)];
    const bearing =
      idx < rawCoords.length - 1
        ? initialBearing(pt.lat, pt.lng, next.lat, next.lng)
        : initialBearing(prev.lat, prev.lng, pt.lat, pt.lng);

    return {
      lat: pt.lat,
      lng: pt.lng,
      progress: pt.progress,
      bearing,
      altitudeFt: estimateAltitudeFt(pt.progress, distanceKm),
      groundspeedKts: estimateGroundspeedKts(pt.progress, distanceKm, durationMinutes),
      elapsedMin: Math.round(pt.progress * durationMinutes),
    };
  });

  return { points, distanceKm };
}

export function samplePointAtProgress(
  points: FlightPathPoint[],
  progress: number
): FlightPathPoint {
  if (!points.length) {
    return {
      lat: 0,
      lng: 0,
      progress: 0,
      bearing: 0,
      altitudeFt: 0,
      groundspeedKts: 0,
      elapsedMin: 0,
    };
  }
  const p = Math.max(0, Math.min(1, progress));
  const scaled = p * (points.length - 1);
  const idx = Math.floor(scaled);
  const nextIdx = Math.min(idx + 1, points.length - 1);
  const t = scaled - idx;
  const a = points[idx];
  const b = points[nextIdx];

  // Interpolate longitude safely across antimeridian
  let dLng = b.lng - a.lng;
  if (dLng > 180) dLng -= 360;
  if (dLng < -180) dLng += 360;
  let lng = a.lng + dLng * t;
  if (lng > 180) lng -= 360;
  if (lng < -180) lng += 360;

  return {
    lat: a.lat + (b.lat - a.lat) * t,
    lng,
    progress: p,
    bearing: a.bearing,
    altitudeFt: Math.round(a.altitudeFt + (b.altitudeFt - a.altitudeFt) * t),
    groundspeedKts: Math.round(
      a.groundspeedKts + (b.groundspeedKts - a.groundspeedKts) * t
    ),
    elapsedMin: Math.round(a.elapsedMin + (b.elapsedMin - a.elapsedMin) * t),
  };
}

export function computeRouteLandmarks(
  points: FlightPathPoint[],
  landmarks: AerialLandmark[],
  distanceKm: number,
  maxCrossTrackKm = 260
): RouteLandmark[] {
  const matches: RouteLandmark[] = [];

  for (const lm of landmarks) {
    let bestDist = Infinity;
    let bestPoint: FlightPathPoint | null = null;

    for (const pt of points) {
      const d = haversineDistanceKm(pt.lat, pt.lng, lm.lat, lm.lng);
      if (d < bestDist) {
        bestDist = d;
        bestPoint = pt;
      }
    }

    if (!bestPoint || bestDist > maxCrossTrackKm) continue;

    const bearingToLm = initialBearing(
      bestPoint.lat,
      bestPoint.lng,
      lm.lat,
      lm.lng
    );
    let relAngle = ((bearingToLm - bestPoint.bearing + 540) % 360) - 180; // -180..180
    const side: WindowSide | "below" =
      bestDist < 18 ? "below" : relAngle >= 0 ? "right" : "left";

    // Map relative angle to clock position (12 = ahead, 3 = right, 9 = left)
    const clockHourRaw = Math.round((((relAngle + 360) % 360) / 30)) % 12;
    const clockHour = clockHourRaw === 0 ? 12 : clockHourRaw;
    const clockPosition =
      side === "below" ? "Directly below" : `${clockHour} o'clock`;

    const visibilitySpanFraction = Math.min(
      0.12,
      Math.max(0.025, 160 / Math.max(300, distanceKm))
    );

    matches.push({
      landmark: lm,
      progress: bestPoint.progress,
      etaMinutes: bestPoint.elapsedMin,
      crossTrackKm: Math.round(bestDist),
      side,
      clockPosition,
      windowStartProgress: Math.max(0, bestPoint.progress - visibilitySpanFraction),
      windowEndProgress: Math.min(1, bestPoint.progress + visibilitySpanFraction),
    });
  }

  return matches.sort((a, b) => a.progress - b.progress);
}

export function destinationPoint(
  lat: number,
  lng: number,
  bearingDeg: number,
  distanceKm: number
): { lat: number; lng: number } {
  const phi1 = lat * DEG_TO_RAD;
  const lam1 = lng * DEG_TO_RAD;
  const theta = bearingDeg * DEG_TO_RAD;
  const delta = distanceKm / EARTH_RADIUS_KM;

  const sinPhi2 =
    Math.sin(phi1) * Math.cos(delta) +
    Math.cos(phi1) * Math.sin(delta) * Math.cos(theta);
  const phi2 = Math.asin(Math.max(-1, Math.min(1, sinPhi2)));
  const lam2 =
    lam1 +
    Math.atan2(
      Math.sin(theta) * Math.sin(delta) * Math.cos(phi1),
      Math.cos(delta) - Math.sin(phi1) * Math.sin(phi2)
    );

  return {
    lat: phi2 * RAD_TO_DEG,
    lng: (((lam2 * RAD_TO_DEG) + 540) % 360) - 180,
  };
}

export function computeViewingCone(
  lat: number,
  lng: number,
  headingDeg: number,
  seatSide: WindowSide,
  rangeKm = 210
): Array<[number, number]> {
  const centerBearing =
    seatSide === "right" ? (headingDeg + 90) % 360 : (headingDeg + 270) % 360;
  const halfSpread = 36;
  const steps = 10;
  const coords: Array<[number, number]> = [[lat, lng]];

  for (let i = 0; i <= steps; i++) {
    const b =
      (centerBearing - halfSpread + (2 * halfSpread * i) / steps + 360) % 360;
    const pt = destinationPoint(lat, lng, b, rangeKm);
    coords.push([pt.lat, pt.lng]);
  }
  coords.push([lat, lng]);
  return coords;
}

export function latLngToTile(lat: number, lng: number, z: number): TileCoord {
  const n = 2 ** z;
  const clampedLat = Math.max(-85.0511, Math.min(85.0511, lat));
  const latRad = clampedLat * DEG_TO_RAD;
  const x = Math.floor(((lng + 180) / 360) * n);
  const y = Math.floor(
    ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n
  );
  return {
    z,
    x: ((x % n) + n) % n,
    y: Math.max(0, Math.min(n - 1, y)),
  };
}

export function computeCorridorTiles(
  points: FlightPathPoint[],
  zoomLevels: number[] = [3, 4, 5, 6, 7, 8, 9, 10],
  maxTiles = 1400
): TileCoord[] {
  const tileSet = new Map<string, TileCoord>();

  const addTileWithRadius = (z: number, x: number, y: number, radius: number) => {
    const n = 2 ** z;
    for (let dx = -radius; dx <= radius; dx++) {
      for (let dy = -radius; dy <= radius; dy++) {
        const tx = (((x + dx) % n) + n) % n;
        const ty = y + dy;
        if (ty < 0 || ty >= n) continue;
        const key = `${z}/${tx}/${ty}`;
        if (!tileSet.has(key)) {
          tileSet.set(key, { z, x: tx, y: ty });
        }
      }
    }
  };

  for (const z of zoomLevels) {
    // Wide corridor on overview/mid zooms; focused tight corridor on high zooms (8-9)
    const corridorRadius = z <= 7 ? 1 : z === 8 ? 1 : 0;
    const step = z <= 4 ? 4 : z <= 6 ? 2 : 1;

    for (let i = 0; i < points.length; i += step) {
      const pt = points[i];
      const tile = latLngToTile(pt.lat, pt.lng, z);
      addTileWithRadius(z, tile.x, tile.y, corridorRadius);

      // For zoomed-in levels (z >= 7), interpolate midpoints between consecutive samples
      // so no diagonal tile along the flight path is ever skipped
      if (z >= 7 && i + 1 < points.length) {
        const next = points[i + 1];
        let dLng = next.lng - pt.lng;
        if (dLng > 180) dLng -= 360;
        if (dLng < -180) dLng += 360;
        if (Math.abs(dLng) < 40) {
          const midLat = (pt.lat + next.lat) / 2;
          const midLng = pt.lng + dLng / 2;
          const midTile = latLngToTile(midLat, midLng, z);
          addTileWithRadius(z, midTile.x, midTile.y, corridorRadius);
        }
      }
    }

    // Always include zoomed-in surroundings around origin & destination airports
    if (points.length > 0) {
      const endpointRadius = z <= 9 ? 1 : 0;
      const startTile = latLngToTile(points[0].lat, points[0].lng, z);
      const endTile = latLngToTile(
        points[points.length - 1].lat,
        points[points.length - 1].lng,
        z
      );
      addTileWithRadius(z, startTile.x, startTile.y, endpointRadius);
      addTileWithRadius(z, endTile.x, endTile.y, endpointRadius);
    }
  }

  return Array.from(tileSet.values()).slice(0, maxTiles);
}

/**
 * Splits a flight path into continuous polylines when crossing the antimeridian (±180°).
 */
export function splitAntimeridianPolylines(
  points: FlightPathPoint[]
): Array<Array<[number, number]>> {
  if (points.length === 0) return [];
  const segments: Array<Array<[number, number]>> = [];
  let current: Array<[number, number]> = [[points[0].lat, points[0].lng]];

  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    if (Math.abs(curr.lng - prev.lng) > 180) {
      segments.push(current);
      current = [[curr.lat, curr.lng]];
    } else {
      current.push([curr.lat, curr.lng]);
    }
  }
  if (current.length > 0) segments.push(current);
  return segments;
}

export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (h <= 0) return `${m}m`;
  return `${h}h ${m.toString().padStart(2, "0")}m`;
}
