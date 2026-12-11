import { AIRPORT_MAP, type Airport } from "./airports";
import { lookupCarrierByIata } from "./carriers";
import {
  DISCOVERY_CACHE_TTL_SECONDS,
  TtlCache,
  computeInstanceCachePolicy,
  type FlightStatus,
  type InstanceCachePolicy,
} from "./cache";
import {
  parseFlightDesignator,
  type ParsedFlightDesignator,
} from "./parser";

export interface FlightTimeGroup {
  scheduled: string | null; // ISO-8601 UTC
  estimated: string | null; // ISO-8601 UTC
  actual: string | null; // ISO-8601 UTC
}

export interface FlightTimes {
  gateOut: FlightTimeGroup;
  runwayOff: FlightTimeGroup;
  runwayOn: FlightTimeGroup;
  gateIn: FlightTimeGroup;
}

export interface FlightCarrierIdentity {
  iata: string;
  icao: string;
  number: string;
  suffix: string | null;
  display: string; // e.g. "UA 8812" or "F9 2345"
  airlineName: string;
}

export interface FlightInstance {
  /** Immutable primary key for all refreshes, caches, and webhooks. */
  instanceId: string;
  marketing: FlightCarrierIdentity;
  operating: FlightCarrierIdentity;
  atcCallsign: string;
  isCodeshare: boolean;
  originIata: string;
  originTimezone: string;
  origin: Airport;
  /** Original scheduled destination; NEVER overwritten on diversion. */
  destinationIata: string;
  destinationTimezone: string;
  destination: Airport;
  /** Populated only when diverted; destinationIata stays intact. */
  divertedToIata: string | null;
  divertedToTimezone: string | null;
  divertedTo: Airport | null;
  /** Departure date anchored to origin airport local timezone (YYYY-MM-DD). */
  originLocalDate: string;
  aircraft: string;
  durationMinutes: number;
  flightStatus: FlightStatus;
  times: FlightTimes;
  /** Optional 0-100 progress percentage from live FlightAware AeroAPI telemetry. */
  progressPercent?: number | null;
  /** Source of flight data ("aeroapi" for live FlightAware or "catalog" for built-in fallback). */
  dataSource?: "aeroapi" | "catalog";
  legNumber?: number;
  totalLegs?: number;
  statusNote?: string;
}

export interface FlightProviderError {
  code: "unauthorized" | "rate_limited" | "upstream_error";
  message: string;
}

export type FlightDiscoveryResult =
  | {
      status: "not_found";
      reason: string;
      parsed: ParsedFlightDesignator | null;
      searchedDates: string[];
      cacheHit: boolean;
      cacheTtlSeconds: number;
      dataSource?: "aeroapi" | "catalog";
      aeroApiConfigured?: boolean;
      providerError?: FlightProviderError;
    }
  | {
      status: "resolved";
      flight: FlightInstance;
      parsed: ParsedFlightDesignator;
      searchedDates: string[];
      retriedAdjacentDates: boolean;
      cacheHit: boolean;
      cacheTtlSeconds: number;
      dataSource?: "aeroapi" | "catalog";
      aeroApiConfigured?: boolean;
    }
  | {
      status: "ambiguous";
      candidates: FlightInstance[];
      parsed: ParsedFlightDesignator;
      searchedDates: string[];
      retriedAdjacentDates: boolean;
      cacheHit: boolean;
      cacheTtlSeconds: number;
      dataSource?: "aeroapi" | "catalog";
      aeroApiConfigured?: boolean;
    };

export interface FlightDiscoveryQuery {
  flightNumber: string;
  /** Optional YYYY-MM-DD anchored to origin airport local date. */
  date?: string;
  originIata?: string;
  destinationIata?: string;
}

export interface InstanceRefreshResult {
  flight: FlightInstance | null;
  cacheHit: boolean;
  policy: InstanceCachePolicy | null;
  fetchedAtUtc: string;
  dataSource?: "aeroapi" | "catalog";
  aeroApiConfigured?: boolean;
  providerError?: FlightProviderError;
}

/**
 * Formats a UTC Date into YYYY-MM-DD in the given IANA timezone.
 */
export function getLocalDateInTimezone(
  utcDate: Date,
  ianaTimezone: string
): string {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: ianaTimezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return formatter.format(utcDate);
}

/**
 * Shifts a YYYY-MM-DD calendar date by deltaDays without DST drift.
 */
export function shiftDateString(ymd: string, deltaDays: number): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays, 12, 0, 0));
  return dt.toISOString().slice(0, 10);
}

/**
 * Converts a local wall-clock date+time in an IANA timezone to an ISO-8601 UTC string.
 */
export function zonedLocalDateTimeToUtcIso(
  ymd: string,
  hour: number,
  minute: number,
  ianaTimezone: string
): string {
  const [y, m, d] = ymd.split("-").map(Number);
  // Start with a UTC guess matching the wall clock components
  const guessMs = Date.UTC(y, m - 1, d, hour, minute, 0);
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: ianaTimezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(new Date(guessMs));

  const getPart = (type: string) =>
    Number(parts.find((p) => p.type === type)?.value ?? "0");
  const tzYear = getPart("year");
  const tzMonth = getPart("month");
  const tzDay = getPart("day");
  const tzHour = getPart("hour") === 24 ? 0 : getPart("hour");
  const tzMin = getPart("minute");

  const asUtcMs = Date.UTC(tzYear, tzMonth - 1, tzDay, tzHour, tzMin, 0);
  const offsetMs = asUtcMs - guessMs;
  return new Date(guessMs - offsetMs).toISOString();
}

function addMinutesIso(iso: string, minutes: number): string {
  return new Date(Date.parse(iso) + minutes * 60 * 1000).toISOString();
}

function buildCarrierIdentity(
  iata: string,
  number: string,
  suffix: string | null = null
): FlightCarrierIdentity {
  const carrier = lookupCarrierByIata(iata);
  const icao = carrier?.icao ?? iata;
  const airlineName = carrier?.name ?? `${iata} Airlines`;
  return {
    iata,
    icao,
    number,
    suffix,
    display: `${iata} ${number}${suffix ?? ""}`,
    airlineName,
  };
}

interface ScheduleTemplate {
  marketingIata: string;
  marketingNumber: string;
  suffix?: string | null;
  operatingIata?: string;
  operatingNumber?: string;
  originIata: string;
  destinationIata: string;
  divertedToIata?: string | null;
  localDepHour: number;
  localDepMinute: number;
  durationMinutes: number;
  aircraft: string;
  legNumber?: number;
  totalLegs?: number;
  /** Optional relative-day statuses or special flags */
  overnightDelayOverlap?: boolean;
  onlyOnOffsetDays?: number[]; // e.g. [1] means only operates tomorrow relative to now
  defaultStatus?: FlightStatus;
  statusNote?: string;
}

const SCHEDULE_TEMPLATES: ScheduleTemplate[] = [
  // Alphanumeric IATA: Frontier F9 2345 (DEN -> SFO)
  {
    marketingIata: "F9",
    marketingNumber: "2345",
    originIata: "DEN",
    destinationIata: "SFO",
    localDepHour: 10,
    localDepMinute: 15,
    durationMinutes: 165,
    aircraft: "Airbus A321neo",
    defaultStatus: "active",
  },
  // Alphanumeric IATA with leading zeros query: Endeavor Air 9E 0042 -> 9E 42 (DTW -> LGA)
  {
    marketingIata: "9E",
    marketingNumber: "42",
    originIata: "DTW",
    destinationIata: "LGA",
    localDepHour: 13,
    localDepMinute: 30,
    durationMinutes: 105,
    aircraft: "CRJ-900",
    defaultStatus: "scheduled",
  },
  // ICAO + operational suffix: FFT345P (F9 345P positioning flight DEN -> LAS)
  {
    marketingIata: "F9",
    marketingNumber: "345",
    suffix: "P",
    originIata: "DEN",
    destinationIata: "LAS",
    localDepHour: 8,
    localDepMinute: 0,
    durationMinutes: 115,
    aircraft: "Airbus A320neo",
    defaultStatus: "active",
    statusNote: "Positioning leg (suffix P)",
  },
  // Multi-leg direct flight: WN 1420 (Leg 1 DEN->LAS, Leg 2 LAS->SFO)
  {
    marketingIata: "WN",
    marketingNumber: "1420",
    originIata: "DEN",
    destinationIata: "LAS",
    localDepHour: 9,
    localDepMinute: 20,
    durationMinutes: 115,
    aircraft: "Boeing 737 MAX 8",
    legNumber: 1,
    totalLegs: 2,
    defaultStatus: "active",
    statusNote: "Leg 1 of 2 (DEN → LAS)",
  },
  {
    marketingIata: "WN",
    marketingNumber: "1420",
    originIata: "LAS",
    destinationIata: "SFO",
    localDepHour: 12,
    localDepMinute: 5,
    durationMinutes: 95,
    aircraft: "Boeing 737 MAX 8",
    legNumber: 2,
    totalLegs: 2,
    defaultStatus: "scheduled",
    statusNote: "Leg 2 of 2 (LAS → SFO)",
  },
  // Codeshare: UA 8812 marketed by United, operated by Lufthansa LH 400 (FRA -> JFK)
  {
    marketingIata: "UA",
    marketingNumber: "8812",
    operatingIata: "LH",
    operatingNumber: "400",
    originIata: "FRA",
    destinationIata: "JFK",
    localDepHour: 11,
    localDepMinute: 0,
    durationMinutes: 515,
    aircraft: "Boeing 747-8",
    defaultStatus: "active",
    statusNote: "Codeshare operated by Lufthansa LH 400",
  },
  // Operating flight LH 400 directly
  {
    marketingIata: "LH",
    marketingNumber: "400",
    originIata: "FRA",
    destinationIata: "JFK",
    localDepHour: 11,
    localDepMinute: 0,
    durationMinutes: 515,
    aircraft: "Boeing 747-8",
    defaultStatus: "active",
  },
  // Codeshare: AA 6180 marketed by American, operated by British Airways BA 117 (LHR -> JFK)
  {
    marketingIata: "AA",
    marketingNumber: "6180",
    operatingIata: "BA",
    operatingNumber: "117",
    originIata: "LHR",
    destinationIata: "JFK",
    localDepHour: 8,
    localDepMinute: 25,
    durationMinutes: 465,
    aircraft: "Boeing 777-200ER",
    defaultStatus: "active",
    statusNote: "Codeshare operated by British Airways BA 117",
  },
  // Overnight delay overlap: UA 1 (SFO -> SIN) where yesterday's flight is delayed 14h into today
  {
    marketingIata: "UA",
    marketingNumber: "1",
    originIata: "SFO",
    destinationIata: "SIN",
    localDepHour: 22,
    localDepMinute: 45,
    durationMinutes: 1015,
    aircraft: "Boeing 787-9 Dreamliner",
    overnightDelayOverlap: true,
    defaultStatus: "active",
  },
  // Diverted flight preserving destinationIata: DL 888 (JFK -> SFO, diverted to SLC)
  {
    marketingIata: "DL",
    marketingNumber: "888",
    originIata: "JFK",
    destinationIata: "SFO",
    divertedToIata: "SLC",
    localDepHour: 7,
    localDepMinute: 40,
    durationMinutes: 375,
    aircraft: "Boeing 757-200",
    defaultStatus: "diverted",
    statusNote: "Diverted to SLC (original destination SFO preserved)",
  },
  // Scenic catalog flights
  {
    marketingIata: "DL",
    marketingNumber: "405",
    originIata: "JFK",
    destinationIata: "LAX",
    localDepHour: 9,
    localDepMinute: 30,
    durationMinutes: 365,
    aircraft: "Boeing 767-400ER",
    defaultStatus: "active",
  },
  {
    marketingIata: "BA",
    marketingNumber: "117",
    originIata: "LHR",
    destinationIata: "JFK",
    localDepHour: 8,
    localDepMinute: 25,
    durationMinutes: 465,
    aircraft: "Boeing 777-200ER",
    defaultStatus: "active",
  },
  {
    marketingIata: "LX",
    marketingNumber: "38",
    originIata: "ZRH",
    destinationIata: "SFO",
    localDepHour: 13,
    localDepMinute: 10,
    durationMinutes: 710,
    aircraft: "Boeing 777-300ER",
    defaultStatus: "active",
  },
  {
    marketingIata: "AS",
    marketingNumber: "7",
    originIata: "SEA",
    destinationIata: "ANC",
    localDepHour: 10,
    localDepMinute: 50,
    durationMinutes: 225,
    aircraft: "Boeing 737 MAX 9",
    defaultStatus: "active",
  },
  {
    marketingIata: "AF",
    marketingNumber: "66",
    originIata: "CDG",
    destinationIata: "LAX",
    localDepHour: 10,
    localDepMinute: 35,
    durationMinutes: 685,
    aircraft: "Airbus A350-900",
    defaultStatus: "active",
  },
  {
    marketingIata: "JL",
    marketingNumber: "5",
    originIata: "JFK",
    destinationIata: "HND",
    localDepHour: 12,
    localDepMinute: 20,
    durationMinutes: 855,
    aircraft: "Airbus A350-1000",
    defaultStatus: "active",
  },
  {
    marketingIata: "AA",
    marketingNumber: "100",
    originIata: "JFK",
    destinationIata: "LHR",
    localDepHour: 18,
    localDepMinute: 15,
    durationMinutes: 425,
    aircraft: "Boeing 777-300ER",
    defaultStatus: "scheduled",
  },
  {
    marketingIata: "EK",
    marketingNumber: "202",
    originIata: "JFK",
    destinationIata: "DXB",
    localDepHour: 23,
    localDepMinute: 0,
    durationMinutes: 765,
    aircraft: "Airbus A380-800",
    defaultStatus: "scheduled",
  },
  {
    marketingIata: "UA",
    marketingNumber: "240",
    originIata: "SFO",
    destinationIata: "DEN",
    localDepHour: 11,
    localDepMinute: 15,
    durationMinutes: 155,
    aircraft: "Boeing 737-900ER",
    defaultStatus: "active",
  },
  {
    marketingIata: "B6",
    marketingNumber: "615",
    originIata: "BOS",
    destinationIata: "SFO",
    localDepHour: 8,
    localDepMinute: 45,
    durationMinutes: 390,
    aircraft: "Airbus A321neo",
    defaultStatus: "active",
  },
  {
    marketingIata: "LA",
    marketingNumber: "533",
    originIata: "JFK",
    destinationIata: "SCL",
    localDepHour: 21,
    localDepMinute: 30,
    durationMinutes: 630,
    aircraft: "Boeing 787-9",
    defaultStatus: "scheduled",
  },
  {
    marketingIata: "NZ",
    marketingNumber: "1",
    originIata: "AKL",
    destinationIata: "ZQN",
    localDepHour: 9,
    localDepMinute: 0,
    durationMinutes: 115,
    aircraft: "Airbus A320neo",
    defaultStatus: "active",
  },
  {
    marketingIata: "AI",
    marketingNumber: "213",
    originIata: "DEL",
    destinationIata: "KTM",
    localDepHour: 7,
    localDepMinute: 55,
    durationMinutes: 105,
    aircraft: "Airbus A320neo",
    defaultStatus: "active",
  },
  {
    marketingIata: "FI",
    marketingNumber: "615",
    originIata: "KEF",
    destinationIata: "JFK",
    localDepHour: 16,
    localDepMinute: 50,
    durationMinutes: 370,
    aircraft: "Boeing 737 MAX 8",
    onlyOnOffsetDays: [1], // operates tomorrow local date -> exercises ±1 day retry!
    defaultStatus: "scheduled",
  },
];

function buildInstanceId(
  operatingIcao: string,
  operatingNumber: string,
  suffix: string | null,
  originLocalDate: string,
  originIata: string,
  destinationIata: string
): string {
  return `inst:${operatingIcao}:${operatingNumber}${suffix ?? ""}:${originLocalDate}:${originIata}-${destinationIata}`;
}

function instantiateTemplate(
  tpl: ScheduleTemplate,
  originLocalDate: string,
  options: {
    delayMinutes?: number;
    statusOverride?: FlightStatus;
    noteOverride?: string;
    divertedToIataOverride?: string | null;
  } = {}
): FlightInstance {
  const origin = AIRPORT_MAP[tpl.originIata];
  const destination = AIRPORT_MAP[tpl.destinationIata];
  const divertedIata =
    options.divertedToIataOverride !== undefined
      ? options.divertedToIataOverride
      : tpl.divertedToIata ?? null;
  const divertedTo = divertedIata ? AIRPORT_MAP[divertedIata] ?? null : null;

  const marketing = buildCarrierIdentity(
    tpl.marketingIata,
    tpl.marketingNumber,
    tpl.suffix ?? null
  );
  const operating = buildCarrierIdentity(
    tpl.operatingIata ?? tpl.marketingIata,
    tpl.operatingNumber ?? tpl.marketingNumber,
    tpl.suffix ?? null
  );
  const isCodeshare =
    marketing.iata !== operating.iata || marketing.number !== operating.number;

  const atcCallsign = `${operating.icao}${operating.number}${operating.suffix ?? ""}`;
  const instanceId = buildInstanceId(
    operating.icao,
    operating.number,
    operating.suffix,
    originLocalDate,
    origin.code,
    destination.code
  );

  const delayMin = options.delayMinutes ?? 0;
  const schedOut = zonedLocalDateTimeToUtcIso(
    originLocalDate,
    tpl.localDepHour,
    tpl.localDepMinute,
    origin.ianaTimezone
  );
  const schedOff = addMinutesIso(schedOut, 15);
  const schedOn = addMinutesIso(schedOff, tpl.durationMinutes - 25);
  const schedIn = addMinutesIso(schedOut, tpl.durationMinutes);

  const status: FlightStatus =
    options.statusOverride ??
    (divertedTo ? "diverted" : delayMin > 0 ? "delayed" : tpl.defaultStatus ?? "scheduled");

  const estOut = addMinutesIso(schedOut, delayMin);
  const estOff = addMinutesIso(schedOff, delayMin);
  const estOn = addMinutesIso(schedOn, delayMin);
  const estIn = addMinutesIso(schedIn, delayMin);

  const isDeparted =
    status === "active" || status === "diverted" || status === "arrived";
  const isLanded = status === "arrived";

  const times: FlightTimes = {
    gateOut: {
      scheduled: schedOut,
      estimated: estOut,
      actual: isDeparted ? estOut : null,
    },
    runwayOff: {
      scheduled: schedOff,
      estimated: estOff,
      actual: isDeparted ? estOff : null,
    },
    runwayOn: {
      scheduled: schedOn,
      estimated: estOn,
      actual: isLanded ? estOn : null,
    },
    gateIn: {
      scheduled: schedIn,
      estimated: estIn,
      actual: isLanded ? estIn : null,
    },
  };

  return {
    instanceId,
    marketing,
    operating,
    atcCallsign,
    isCodeshare,
    originIata: origin.code,
    originTimezone: origin.ianaTimezone,
    origin,
    destinationIata: destination.code,
    destinationTimezone: destination.ianaTimezone,
    destination,
    divertedToIata: divertedTo?.code ?? null,
    divertedToTimezone: divertedTo?.ianaTimezone ?? null,
    divertedTo,
    originLocalDate,
    aircraft: tpl.aircraft,
    durationMinutes: tpl.durationMinutes,
    flightStatus: status,
    times,
    legNumber: tpl.legNumber,
    totalLegs: tpl.totalLegs,
    statusNote: options.noteOverride ?? tpl.statusNote,
  };
}

export class FlightLookupEngine {
  private readonly discoveryCache: TtlCache<FlightDiscoveryResult>;
  private readonly instanceCache: TtlCache<FlightInstance>;
  private readonly instanceRegistry = new Map<string, FlightInstance>();
  private readonly nowFn: () => number;

  constructor(nowFn: () => number = () => Date.now()) {
    this.nowFn = nowFn;
    this.discoveryCache = new TtlCache<FlightDiscoveryResult>(nowFn);
    this.instanceCache = new TtlCache<FlightInstance>(nowFn);
  }

  /**
   * Registers or updates a flight instance directly in the backing operational store
   * (used for testing diversions, overnight delays, and live status updates by instanceId).
   */
  upsertInstance(instance: FlightInstance): void {
    this.instanceRegistry.set(instance.instanceId, instance);
    const policy = computeInstanceCachePolicy(
      {
        flightStatus: instance.flightStatus,
        scheduledDepartureUtc: instance.times.gateOut.scheduled,
      },
      this.nowFn()
    );
    this.instanceCache.set(instance.instanceId, instance, policy.ttlSeconds);
  }

  /**
   * Applies a diversion to an existing flight instance by immutable instanceId,
   * preserving destinationIata intact.
   */
  applyDiversion(
    instanceId: string,
    divertedToIata: string,
    note?: string
  ): FlightInstance | null {
    const existing = this.instanceRegistry.get(instanceId);
    const divAirport = AIRPORT_MAP[divertedToIata.toUpperCase()];
    if (!existing || !divAirport) return null;

    const updated: FlightInstance = {
      ...existing,
      // destinationIata is NEVER overwritten
      divertedToIata: divAirport.code,
      divertedToTimezone: divAirport.ianaTimezone,
      divertedTo: divAirport,
      flightStatus: "diverted",
      statusNote:
        note ??
        `Diverted to ${divAirport.code} (original destination ${existing.destinationIata} preserved)`,
    };
    this.upsertInstance(updated);
    return updated;
  }

  /**
   * Discovers flight instances via (carrier, number, date) -> resolves to immutable instanceId(s).
   * Always returns a discriminated union: not_found | resolved | ambiguous.
   */
  discover(query: FlightDiscoveryQuery): FlightDiscoveryResult {
    const parsedResult = parseFlightDesignator(query.flightNumber);
    if (!parsedResult.ok) {
      return {
        status: "not_found",
        reason: parsedResult.error,
        parsed: null,
        searchedDates: [],
        cacheHit: false,
        cacheTtlSeconds: DISCOVERY_CACHE_TTL_SECONDS,
      };
    }

    const parsed = parsedResult.value;
    const originFilter = query.originIata?.trim().toUpperCase() || undefined;
    const destFilter = query.destinationIata?.trim().toUpperCase() || undefined;
    const dateFilter = query.date?.trim() || undefined;

    const cacheKey = [
      parsed.iata ?? parsed.icao ?? parsed.inputCarrierCode,
      parsed.number,
      parsed.suffix ?? "",
      dateFilter ?? "window",
      originFilter ?? "*",
      destFilter ?? "*",
    ].join("|");

    const cached = this.discoveryCache.get(cacheKey);
    if (cached) {
      return {
        ...cached.value,
        cacheHit: true,
        cacheTtlSeconds: cached.ttlSeconds,
      };
    }

    const nowDate = new Date(this.nowFn());
    const matchingTemplates = SCHEDULE_TEMPLATES.filter((tpl) => {
      const tplCarrier = lookupCarrierByIata(tpl.marketingIata);
      const matchesCarrier =
        (parsed.iata && tpl.marketingIata === parsed.iata) ||
        (parsed.icao && tplCarrier?.icao === parsed.icao);
      const matchesNumber = tpl.marketingNumber === parsed.number;
      const matchesSuffix = (tpl.suffix ?? null) === parsed.suffix;
      return matchesCarrier && matchesNumber && matchesSuffix;
    });

    const searchedDatesSet = new Set<string>();
    let retriedAdjacentDates = false;
    let candidates: FlightInstance[] = [];

    const collectForTemplatesOnDate = (
      templates: ScheduleTemplate[],
      targetDate: string | null
    ): FlightInstance[] => {
      const results: FlightInstance[] = [];
      for (const tpl of templates) {
        const origin = AIRPORT_MAP[tpl.originIata];
        if (!origin) continue;
        const originToday = getLocalDateInTimezone(nowDate, origin.ianaTimezone);

        if (targetDate) {
          searchedDatesSet.add(targetDate);
          if (tpl.onlyOnOffsetDays) {
            const allowedDates = tpl.onlyOnOffsetDays.map((off) =>
              shiftDateString(originToday, off)
            );
            if (!allowedDates.includes(targetDate)) continue;
          }

          if (tpl.overnightDelayOverlap) {
            // Yesterday's flight delayed 14h overlaps today's operational window
            const prevDate = shiftDateString(targetDate, -1);
            const delayedPrev = instantiateTemplate(tpl, prevDate, {
              delayMinutes: 840,
              statusOverride: "delayed",
              noteOverride: `Overnight 14h delay from ${prevDate} (operating on ${targetDate})`,
            });
            const scheduledCurr = instantiateTemplate(tpl, targetDate, {
              statusOverride: "scheduled",
              noteOverride: `Scheduled departure for ${targetDate}`,
            });
            results.push(delayedPrev, scheduledCurr);
          } else {
            results.push(instantiateTemplate(tpl, targetDate));
          }
        } else {
          // Date omitted: query [yesterday..tomorrow] anchored to origin local date
          const windowDates = [
            shiftDateString(originToday, -1),
            originToday,
            shiftDateString(originToday, 1),
          ];
          windowDates.forEach((d) => searchedDatesSet.add(d));

          if (tpl.onlyOnOffsetDays) {
            for (const off of tpl.onlyOnOffsetDays) {
              const d = shiftDateString(originToday, off);
              if (windowDates.includes(d)) {
                results.push(instantiateTemplate(tpl, d));
              }
            }
          } else if (tpl.overnightDelayOverlap) {
            // Overnight delay overlap: yesterday's delayed instance + today's scheduled instance
            const yesterday = shiftDateString(originToday, -1);
            results.push(
              instantiateTemplate(tpl, yesterday, {
                delayMinutes: 840,
                statusOverride: "delayed",
                noteOverride: `Overnight 14h delay from ${yesterday}`,
              }),
              instantiateTemplate(tpl, originToday, {
                statusOverride: "scheduled",
                noteOverride: `Scheduled departure for ${originToday}`,
              })
            );
          } else {
            // Primary operating instance for today (origin local date)
            results.push(instantiateTemplate(tpl, originToday));
          }
        }
      }
      return results;
    };

    if (matchingTemplates.length > 0) {
      candidates = collectForTemplatesOnDate(
        matchingTemplates,
        dateFilter ?? null
      );

      // If 0 matches on a given explicit date, retry ±1 day
      if (candidates.length === 0 && dateFilter) {
        retriedAdjacentDates = true;
        const prev = collectForTemplatesOnDate(
          matchingTemplates,
          shiftDateString(dateFilter, -1)
        );
        const next = collectForTemplatesOnDate(
          matchingTemplates,
          shiftDateString(dateFilter, 1)
        );
        candidates = [...prev, ...next];
      }
    }

    // Apply origin/destination disambiguation filters if supplied
    if (originFilter) {
      candidates = candidates.filter((c) => c.originIata === originFilter);
    }
    if (destFilter) {
      candidates = candidates.filter((c) => c.destinationIata === destFilter);
    }

    // Register every discovered instance in the immutable instance registry & cache
    for (const inst of candidates) {
      if (!this.instanceRegistry.has(inst.instanceId)) {
        this.upsertInstance(inst);
      } else {
        // Use latest operational state from registry if already tracked
        const existing = this.instanceRegistry.get(inst.instanceId)!;
        Object.assign(inst, existing);
      }
    }

    const searchedDates = Array.from(searchedDatesSet).sort();
    let result: FlightDiscoveryResult;

    if (candidates.length === 0) {
      result = {
        status: "not_found",
        reason: `No active or scheduled flights found for ${parsed.canonicalDisplay}${
          dateFilter ? ` around ${dateFilter}` : ""
        }.`,
        parsed,
        searchedDates,
        cacheHit: false,
        cacheTtlSeconds: DISCOVERY_CACHE_TTL_SECONDS,
      };
    } else if (candidates.length === 1) {
      result = {
        status: "resolved",
        flight: candidates[0],
        parsed,
        searchedDates,
        retriedAdjacentDates,
        cacheHit: false,
        cacheTtlSeconds: DISCOVERY_CACHE_TTL_SECONDS,
      };
    } else {
      result = {
        status: "ambiguous",
        candidates,
        parsed,
        searchedDates,
        retriedAdjacentDates,
        cacheHit: false,
        cacheTtlSeconds: DISCOVERY_CACHE_TTL_SECONDS,
      };
    }

    this.discoveryCache.set(cacheKey, result, DISCOVERY_CACHE_TTL_SECONDS);
    return result;
  }

  /**
   * Fetches or refreshes a flight strictly by immutable instanceId (never by flight number).
   * Uses dynamic instance TTLs based on proximity to departure / terminal state.
   */
  getInstance(
    instanceId: string,
    options: { bypassCache?: boolean } = {}
  ): InstanceRefreshResult {
    const nowMs = this.nowFn();
    const fetchedAtUtc = new Date(nowMs).toISOString();

    if (!options.bypassCache) {
      const cached = this.instanceCache.get(instanceId);
      if (cached) {
        const policy = computeInstanceCachePolicy(
          {
            flightStatus: cached.value.flightStatus,
            scheduledDepartureUtc: cached.value.times.gateOut.scheduled,
          },
          nowMs
        );
        return {
          flight: cached.value,
          cacheHit: true,
          policy,
          fetchedAtUtc,
        };
      }
    }

    // Fetch from operational backing store strictly by instanceId
    const backed = this.instanceRegistry.get(instanceId) ?? null;
    if (!backed) {
      return {
        flight: null,
        cacheHit: false,
        policy: null,
        fetchedAtUtc,
      };
    }

    const policy = computeInstanceCachePolicy(
      {
        flightStatus: backed.flightStatus,
        scheduledDepartureUtc: backed.times.gateOut.scheduled,
      },
      nowMs
    );
    this.instanceCache.set(instanceId, backed, policy.ttlSeconds);

    return {
      flight: backed,
      cacheHit: false,
      policy,
      fetchedAtUtc,
    };
  }

  /**
   * Builds a custom route flight instance when the user manually chooses origin & destination.
   */
  createCustomRouteInstance(
    rawFlightNumber: string,
    originIata: string,
    destinationIata: string,
    date?: string
  ): FlightInstance | null {
    const origin = AIRPORT_MAP[originIata.toUpperCase()];
    const destination = AIRPORT_MAP[destinationIata.toUpperCase()];
    if (!origin || !destination || origin.code === destination.code) return null;

    const parsed = parseFlightDesignator(rawFlightNumber);
    const iata = parsed.ok ? parsed.value.iata ?? parsed.value.inputCarrierCode.slice(0, 2) : "WS";
    const num = parsed.ok ? parsed.value.number : "101";
    const suffix = parsed.ok ? parsed.value.suffix : null;

    const originLocalDate =
      date || getLocalDateInTimezone(new Date(this.nowFn()), origin.ianaTimezone);

    // Estimate flight duration from great-circle distance
    const rad = Math.PI / 180;
    const dLat = (destination.lat - origin.lat) * rad;
    const dLng = (destination.lng - origin.lng) * rad;
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(origin.lat * rad) *
        Math.cos(destination.lat * rad) *
        Math.sin(dLng / 2) ** 2;
    const distKm = 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const durationMinutes = Math.max(45, Math.round((distKm / 820) * 60 + 35));

    const inst = instantiateTemplate(
      {
        marketingIata: iata,
        marketingNumber: num,
        suffix,
        originIata: origin.code,
        destinationIata: destination.code,
        localDepHour: 10,
        localDepMinute: 0,
        durationMinutes,
        aircraft: "Commercial Jet",
        defaultStatus: "scheduled",
        statusNote: "Custom route flight plan",
      },
      originLocalDate
    );

    this.upsertInstance(inst);
    return inst;
  }

  clearCaches(): void {
    this.discoveryCache.clear();
    this.instanceCache.clear();
  }
}

// Singleton engine instance for server & client use
export const flightLookupEngine = new FlightLookupEngine();
