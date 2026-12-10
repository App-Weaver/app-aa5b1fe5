export type FlightStatus =
  | "scheduled"
  | "active"
  | "delayed"
  | "diverted"
  | "arrived"
  | "cancelled";

export type InstanceCacheTier =
  | "far_future"
  | "upcoming"
  | "imminent"
  | "active"
  | "terminal";

export interface InstanceCachePolicy {
  ttlSeconds: number;
  persistToDb: boolean;
  tier: InstanceCacheTier;
}

/** Discovery cache TTL: 30 minutes (within spec 15-60m). */
export const DISCOVERY_CACHE_TTL_SECONDS = 30 * 60;

/**
 * Computes dynamic cache TTL for a flight instance according to spec:
 * - >24h before scheduled departure: 6-12h (8h = 28800s)
 * - 4h-24h before scheduled departure: 15m (900s)
 * - <4h before scheduled departure or active/delayed/diverted: 30-120s (60s)
 * - arrived or cancelled: 24h+ / persist to DB (86400s)
 */
export function computeInstanceCachePolicy(
  flight: {
    flightStatus: FlightStatus;
    scheduledDepartureUtc: string | null;
  },
  nowMs: number = Date.now()
): InstanceCachePolicy {
  if (
    flight.flightStatus === "arrived" ||
    flight.flightStatus === "cancelled"
  ) {
    return {
      ttlSeconds: 24 * 60 * 60, // 86400s (24h+)
      persistToDb: true,
      tier: "terminal",
    };
  }

  if (
    flight.flightStatus === "active" ||
    flight.flightStatus === "delayed" ||
    flight.flightStatus === "diverted"
  ) {
    return {
      ttlSeconds: 60, // 60s (within 30-120s)
      persistToDb: false,
      tier: "active",
    };
  }

  if (flight.scheduledDepartureUtc) {
    const depMs = Date.parse(flight.scheduledDepartureUtc);
    if (Number.isFinite(depMs)) {
      const hoursUntilDep = (depMs - nowMs) / (60 * 60 * 1000);
      if (hoursUntilDep > 24) {
        return {
          ttlSeconds: 8 * 60 * 60, // 8h (within 6-12h)
          persistToDb: false,
          tier: "far_future",
        };
      }
      if (hoursUntilDep <= 4) {
        return {
          ttlSeconds: 60, // 60s (within 30-120s)
          persistToDb: false,
          tier: "imminent",
        };
      }
      return {
        ttlSeconds: 15 * 60, // 15m intermediate
        persistToDb: false,
        tier: "upcoming",
      };
    }
  }

  return {
    ttlSeconds: 15 * 60,
    persistToDb: false,
    tier: "upcoming",
  };
}

interface CacheEntry<T> {
  value: T;
  expiresAtMs: number;
  cachedAtMs: number;
  ttlSeconds: number;
}

export class TtlCache<T> {
  private store = new Map<string, CacheEntry<T>>();
  private readonly nowFn: () => number;

  constructor(nowFn: () => number = () => Date.now()) {
    this.nowFn = nowFn;
  }

  get(key: string): { value: T; ttlSeconds: number; cachedAtMs: number } | null {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (this.nowFn() >= entry.expiresAtMs) {
      this.store.delete(key);
      return null;
    }
    return {
      value: entry.value,
      ttlSeconds: entry.ttlSeconds,
      cachedAtMs: entry.cachedAtMs,
    };
  }

  set(key: string, value: T, ttlSeconds: number): void {
    const now = this.nowFn();
    this.store.set(key, {
      value,
      cachedAtMs: now,
      expiresAtMs: now + ttlSeconds * 1000,
      ttlSeconds,
    });
  }

  delete(key: string): void {
    this.store.delete(key);
  }

  clear(): void {
    this.store.clear();
  }

  size(): number {
    return this.store.size;
  }
}
