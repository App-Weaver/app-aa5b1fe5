import { AIRPORT_MAP, type Airport } from "./airports";
import { lookupCarrierByIata, lookupCarrierByIcao } from "./carriers";
import {
  DISCOVERY_CACHE_TTL_SECONDS,
  TtlCache,
  computeInstanceCachePolicy,
  type FlightStatus,
} from "./cache";
import { parseFlightDesignator, type ParsedFlightDesignator } from "./parser";
import {
  getLocalDateInTimezone,
  shiftDateString,
  type FlightCarrierIdentity,
  type FlightDiscoveryQuery,
  type FlightDiscoveryResult,
  type FlightInstance,
  type FlightProviderError,
  type FlightTimes,
  type InstanceRefreshResult,
} from "./lookup";

export const AEROAPI_BASE_URL = "https://aeroapi.flightaware.com/aeroapi";

export interface AeroApiAirportRef {
  code?: string | null;
  code_icao?: string | null;
  code_iata?: string | null;
  code_lid?: string | null;
  timezone?: string | null;
  name?: string | null;
  city?: string | null;
  airport_info_url?: string | null;
}

export interface AeroApiFlight {
  ident: string;
  ident_icao?: string | null;
  ident_iata?: string | null;
  fa_flight_id: string;
  operator?: string | null;
  operator_icao?: string | null;
  operator_iata?: string | null;
  flight_number?: string | null;
  registration?: string | null;
  atc_ident?: string | null;
  codeshares?: string[] | null;
  codeshares_iata?: string[] | null;
  blocked?: boolean;
  diverted?: boolean;
  cancelled?: boolean;
  position_only?: boolean;
  origin?: AeroApiAirportRef | null;
  destination?: AeroApiAirportRef | null;
  departure_delay?: number | null;
  arrival_delay?: number | null;
  filed_ete?: number | null;
  scheduled_out?: string | null;
  estimated_out?: string | null;
  actual_out?: string | null;
  scheduled_off?: string | null;
  estimated_off?: string | null;
  actual_off?: string | null;
  scheduled_on?: string | null;
  estimated_on?: string | null;
  actual_on?: string | null;
  scheduled_in?: string | null;
  estimated_in?: string | null;
  actual_in?: string | null;
  progress_percent?: number | null;
  status?: string | null;
  aircraft_type?: string | null;
  route_distance?: number | null;
}

export interface AeroApiFlightsResponse {
  flights?: AeroApiFlight[];
  links?: { next?: string | null } | null;
  num_pages?: number;
}

export interface AeroApiAirportDetail {
  airport_code?: string;
  code_icao?: string | null;
  code_iata?: string | null;
  name?: string | null;
  city?: string | null;
  country_code?: string | null;
  timezone?: string | null;
  latitude?: number | null;
  longitude?: number | null;
}

export interface AeroApiClientOptions {
  apiKey: string;
  baseUrl?: string;
  fetchFn?: typeof fetch;
  nowFn?: () => number;
}

const AIRPORT_CACHE_TTL_SECONDS = 24 * 60 * 60;

function mapAeroApiStatus(flight: AeroApiFlight): FlightStatus {
  if (flight.cancelled) return "cancelled";
  if (flight.diverted) return "diverted";

  const rawStatus = (flight.status ?? "").toLowerCase();
  if (
    flight.actual_in ||
    flight.actual_on ||
    rawStatus.includes("arrived") ||
    rawStatus.includes("landed")
  ) {
    return "arrived";
  }

  if (
    flight.actual_off ||
    rawStatus.includes("en route") ||
    rawStatus.includes("airborne") ||
    rawStatus.includes("in air")
  ) {
    return "active";
  }

  if (
    rawStatus.includes("delayed") ||
    (typeof flight.departure_delay === "number" && flight.departure_delay >= 900)
  ) {
    return "delayed";
  }

  return "scheduled";
}

function buildIdentityFromParts(
  iataRaw: string | null | undefined,
  icaoRaw: string | null | undefined,
  numberRaw: string | null | undefined,
  suffixRaw: string | null = null
): FlightCarrierIdentity {
  const cleanIata = iataRaw?.trim().toUpperCase() || null;
  const cleanIcao = icaoRaw?.trim().toUpperCase() || null;
  const carrier =
    (cleanIata ? lookupCarrierByIata(cleanIata) : null) ??
    (cleanIcao ? lookupCarrierByIcao(cleanIcao) : null);

  const iata = cleanIata ?? carrier?.iata ?? cleanIcao ?? "??";
  const icao = cleanIcao ?? carrier?.icao ?? cleanIata ?? "???";
  const number = (numberRaw ?? "").replace(/^0+/, "") || "0";
  const suffix = suffixRaw ? suffixRaw.trim().toUpperCase() : null;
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

function deriveOperatingIdentity(flight: AeroApiFlight): FlightCarrierIdentity {
  const parsedIdentIcao = flight.ident_icao
    ? parseFlightDesignator(flight.ident_icao)
    : null;
  const parsedIdentIata = flight.ident_iata
    ? parseFlightDesignator(flight.ident_iata)
    : null;
  const parsedIdent = parseFlightDesignator(flight.ident);

  const bestParsed =
    (parsedIdentIcao?.ok ? parsedIdentIcao.value : null) ??
    (parsedIdentIata?.ok ? parsedIdentIata.value : null) ??
    (parsedIdent.ok ? parsedIdent.value : null);

  const iata =
    flight.operator_iata ?? bestParsed?.iata ?? null;
  const icao =
    flight.operator_icao ?? flight.operator ?? bestParsed?.icao ?? null;
  const number =
    flight.flight_number ?? bestParsed?.number ?? "0";
  const suffix = bestParsed?.suffix ?? null;

  return buildIdentityFromParts(iata, icao, number, suffix);
}

function deriveMarketingIdentity(
  flight: AeroApiFlight,
  operating: FlightCarrierIdentity,
  queriedDesignator?: ParsedFlightDesignator | null,
  previousInstance?: FlightInstance | null
): FlightCarrierIdentity {
  if (queriedDesignator) {
    const queriedIata = queriedDesignator.iata ?? queriedDesignator.inputCarrierCode;
    const queriedIcao = queriedDesignator.icao ?? queriedDesignator.inputCarrierCode;
    const differsFromOperating =
      (queriedDesignator.iata && queriedDesignator.iata !== operating.iata) ||
      (queriedDesignator.icao && queriedDesignator.icao !== operating.icao) ||
      queriedDesignator.number !== operating.number;

    if (differsFromOperating) {
      return buildIdentityFromParts(
        queriedIata,
        queriedIcao,
        queriedDesignator.number,
        queriedDesignator.suffix
      );
    }
  }

  if (previousInstance?.isCodeshare) {
    return previousInstance.marketing;
  }

  return operating;
}

function estimateDurationMinutes(flight: AeroApiFlight, origin: Airport, destination: Airport): number {
  if (typeof flight.filed_ete === "number" && flight.filed_ete > 0) {
    return Math.max(15, Math.round(flight.filed_ete / 60));
  }

  const depIso = flight.scheduled_out ?? flight.scheduled_off ?? flight.estimated_out;
  const arrIso = flight.scheduled_in ?? flight.scheduled_on ?? flight.estimated_in;
  if (depIso && arrIso) {
    const diffMin = Math.round((Date.parse(arrIso) - Date.parse(depIso)) / 60000);
    if (Number.isFinite(diffMin) && diffMin >= 15 && diffMin <= 1440) {
      return diffMin;
    }
  }

  // Fallback rough estimate from great-circle distance (~820 km/h + 30m taxi/climb)
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(destination.lat - origin.lat);
  const dLng = toRad(destination.lng - origin.lng);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(origin.lat)) *
      Math.cos(toRad(destination.lat)) *
      Math.sin(dLng / 2) ** 2;
  const distKm = 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.max(35, Math.round((distKm / 820) * 60 + 30));
}

function extractAirportCode(ref: AeroApiAirportRef | null | undefined): string | null {
  const code = ref?.code_iata || ref?.code_icao || ref?.code;
  return code ? code.trim().toUpperCase() : null;
}

export class FlightAwareAeroApiClient {
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly fetchFn: typeof fetch;
  private readonly nowFn: () => number;
  private readonly discoveryCache: TtlCache<FlightDiscoveryResult>;
  private readonly instanceCache: TtlCache<FlightInstance>;
  private readonly airportCache: TtlCache<Airport>;

  constructor(options: AeroApiClientOptions) {
    this.apiKey = options.apiKey;
    this.baseUrl = (options.baseUrl ?? AEROAPI_BASE_URL).replace(/\/+$/, "");
    this.fetchFn = options.fetchFn ?? fetch;
    this.nowFn = options.nowFn ?? (() => Date.now());
    this.discoveryCache = new TtlCache<FlightDiscoveryResult>(this.nowFn);
    this.instanceCache = new TtlCache<FlightInstance>(this.nowFn);
    this.airportCache = new TtlCache<Airport>(this.nowFn);
  }

  private async requestJson<T>(
    path: string,
    params?: Record<string, string | undefined>
  ): Promise<{ ok: true; data: T } | { ok: false; status: number; error: FlightProviderError }> {
    const url = new URL(`${this.baseUrl}${path}`);
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        if (v !== undefined && v !== "") {
          url.searchParams.set(k, v);
        }
      }
    }

    let response: Response;
    try {
      response = await this.fetchFn(url.toString(), {
        method: "GET",
        headers: {
          "x-apikey": this.apiKey,
          Accept: "application/json",
        },
        cache: "no-store",
      });
    } catch {
      return {
        ok: false,
        status: 503,
        error: {
          code: "upstream_error",
          message: "Could not reach FlightAware AeroAPI. Check your connection and try again.",
        },
      };
    }

    if (response.status === 401 || response.status === 403) {
      return {
        ok: false,
        status: response.status,
        error: {
          code: "unauthorized",
          message:
            "FlightAware AeroAPI rejected FLIGHTAWARE_API_KEY (401/403). Verify your API key in environment variables.",
        },
      };
    }

    if (response.status === 429) {
      return {
        ok: false,
        status: 429,
        error: {
          code: "rate_limited",
          message:
            "FlightAware AeroAPI rate limit or quota reached (429). Please retry in a moment.",
        },
      };
    }

    if (response.status === 404 || response.status === 400) {
      return {
        ok: true,
        data: { flights: [] } as unknown as T,
      };
    }

    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        error: {
          code: "upstream_error",
          message: `FlightAware AeroAPI returned HTTP ${response.status}.`,
        },
      };
    }

    try {
      const data = (await response.json()) as T;
      return { ok: true, data };
    } catch {
      return {
        ok: false,
        status: 502,
        error: {
          code: "upstream_error",
          message: "FlightAware AeroAPI returned an invalid JSON response.",
        },
      };
    }
  }

  private async resolveAirport(
    ref: AeroApiAirportRef | null | undefined
  ): Promise<Airport | null> {
    if (!ref) return null;
    const iata = ref.code_iata?.trim().toUpperCase() || null;
    const lookupCode = iata || ref.code_icao?.trim().toUpperCase() || ref.code?.trim().toUpperCase();
    if (!lookupCode) return null;

    if (iata && AIRPORT_MAP[iata]) {
      return {
        ...AIRPORT_MAP[iata],
        ianaTimezone: ref.timezone || AIRPORT_MAP[iata].ianaTimezone,
      };
    }

    const cached = this.airportCache.get(lookupCode);
    if (cached) return cached.value;

    const airportRes = await this.requestJson<AeroApiAirportDetail>(
      `/airports/${encodeURIComponent(lookupCode)}`
    );

    if (
      airportRes.ok &&
      typeof airportRes.data.latitude === "number" &&
      typeof airportRes.data.longitude === "number"
    ) {
      const resolved: Airport = {
        code: (airportRes.data.code_iata || iata || lookupCode).toUpperCase(),
        name: airportRes.data.name || ref.name || `${lookupCode} Airport`,
        city: airportRes.data.city || ref.city || lookupCode,
        country: airportRes.data.country_code || "",
        lat: airportRes.data.latitude,
        lng: airportRes.data.longitude,
        ianaTimezone: airportRes.data.timezone || ref.timezone || "UTC",
      };
      this.airportCache.set(lookupCode, resolved, AIRPORT_CACHE_TTL_SECONDS);
      return resolved;
    }

    return null;
  }

  async mapAeroApiFlight(
    aero: AeroApiFlight,
    options: {
      queriedDesignator?: ParsedFlightDesignator | null;
      previousInstance?: FlightInstance | null;
    } = {}
  ): Promise<FlightInstance | null> {
    const origin = await this.resolveAirport(aero.origin);
    const currentDest = await this.resolveAirport(aero.destination);
    if (!origin || !currentDest) {
      return null;
    }

    const operating = deriveOperatingIdentity(aero);
    const marketing = deriveMarketingIdentity(
      aero,
      operating,
      options.queriedDesignator,
      options.previousInstance
    );
    const isCodeshare =
      marketing.iata !== operating.iata || marketing.number !== operating.number;

    const atcCallsign =
      (aero.atc_ident || aero.ident_icao || `${operating.icao}${operating.number}${operating.suffix ?? ""}`)
        .trim()
        .toUpperCase();

    const status = mapAeroApiStatus(aero);

    // Preserve original scheduled destinationIata if this instance diverted
    let destination = currentDest;
    let divertedTo: Airport | null = null;
    if (aero.diverted) {
      if (
        options.previousInstance &&
        options.previousInstance.destinationIata !== currentDest.code
      ) {
        destination = options.previousInstance.destination;
        divertedTo = currentDest;
      } else if (options.previousInstance?.divertedTo) {
        destination = options.previousInstance.destination;
        divertedTo = options.previousInstance.divertedTo;
      }
    }

    const anchorIso =
      aero.scheduled_out ??
      aero.scheduled_off ??
      aero.estimated_out ??
      aero.actual_out ??
      new Date(this.nowFn()).toISOString();
    const originLocalDate = getLocalDateInTimezone(
      new Date(anchorIso),
      origin.ianaTimezone
    );

    const times: FlightTimes = {
      gateOut: {
        scheduled: aero.scheduled_out ?? null,
        estimated: aero.estimated_out ?? null,
        actual: aero.actual_out ?? null,
      },
      runwayOff: {
        scheduled: aero.scheduled_off ?? null,
        estimated: aero.estimated_off ?? null,
        actual: aero.actual_off ?? null,
      },
      runwayOn: {
        scheduled: aero.scheduled_on ?? null,
        estimated: aero.estimated_on ?? null,
        actual: aero.actual_on ?? null,
      },
      gateIn: {
        scheduled: aero.scheduled_in ?? null,
        estimated: aero.estimated_in ?? null,
        actual: aero.actual_in ?? null,
      },
    };

    const durationMinutes = estimateDurationMinutes(aero, origin, destination);
    const statusParts: string[] = [];
    if (aero.status) statusParts.push(aero.status);
    if (isCodeshare) {
      statusParts.push(`Operated by ${operating.airlineName} ${operating.display}`);
    }
    if (divertedTo) {
      statusParts.push(
        `Diverted to ${divertedTo.code} (original destination ${destination.code} preserved)`
      );
    }

    return {
      instanceId: aero.fa_flight_id,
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
      aircraft: aero.aircraft_type?.trim() || "Commercial Jet",
      durationMinutes,
      flightStatus: status,
      times,
      progressPercent:
        typeof aero.progress_percent === "number" ? aero.progress_percent : null,
      dataSource: "aeroapi",
      statusNote: statusParts.length > 0 ? statusParts.join(" · ") : undefined,
    };
  }

  /**
   * Discovers flights via FlightAware AeroAPI v4 using (carrier, number, date)
   * and returns the discriminated union contract: not_found | resolved | ambiguous.
   */
  async discover(query: FlightDiscoveryQuery): Promise<FlightDiscoveryResult> {
    const parsedResult = parseFlightDesignator(query.flightNumber);
    if (!parsedResult.ok) {
      return {
        status: "not_found",
        reason: parsedResult.error,
        parsed: null,
        searchedDates: [],
        cacheHit: false,
        cacheTtlSeconds: DISCOVERY_CACHE_TTL_SECONDS,
        dataSource: "aeroapi",
        aeroApiConfigured: true,
      };
    }

    const parsed = parsedResult.value;
    const originFilter = query.originIata?.trim().toUpperCase() || undefined;
    const destFilter = query.destinationIata?.trim().toUpperCase() || undefined;
    const dateFilter = query.date?.trim() || undefined;

    const cacheKey = [
      "aeroapi",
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

    // Build UTC query window covering origin local dates across all timezones
    let startUtc: string;
    let endUtc: string;
    const nowMs = this.nowFn();
    if (dateFilter) {
      // Wide +/- 36h around target date so we can filter exact date and retry +/-1 day in one call
      const prevDate = shiftDateString(dateFilter, -1);
      const nextDate = shiftDateString(dateFilter, 2);
      startUtc = `${prevDate}T00:00:00Z`;
      endUtc = `${nextDate}T00:00:00Z`;
    } else {
      startUtc = new Date(nowMs - 36 * 60 * 60 * 1000).toISOString();
      endUtc = new Date(nowMs + 48 * 60 * 60 * 1000).toISOString();
    }

    // Prefer ICAO callsign if user entered ICAO, else IATA designator (with ICAO fallback if empty)
    const primaryIdent =
      parsed.inputCarrierType === "ICAO"
        ? `${parsed.icao ?? parsed.inputCarrierCode}${parsed.number}${parsed.suffix ?? ""}`
        : `${parsed.iata ?? parsed.inputCarrierCode}${parsed.number}${parsed.suffix ?? ""}`;

    const secondaryIdent =
      parsed.inputCarrierType === "ICAO" && parsed.iata
        ? `${parsed.iata}${parsed.number}${parsed.suffix ?? ""}`
        : parsed.icao && `${parsed.icao}${parsed.number}${parsed.suffix ?? ""}` !== primaryIdent
          ? `${parsed.icao}${parsed.number}${parsed.suffix ?? ""}`
          : null;

    let response = await this.requestJson<AeroApiFlightsResponse>(
      `/flights/${encodeURIComponent(primaryIdent)}`,
      {
        ident_type: "designator",
        start: startUtc,
        end: endUtc,
      }
    );

    if (!response.ok) {
      return {
        status: "not_found",
        reason: response.error.message,
        parsed,
        searchedDates: dateFilter ? [dateFilter] : [],
        cacheHit: false,
        cacheTtlSeconds: 60,
        dataSource: "aeroapi",
        aeroApiConfigured: true,
        providerError: response.error,
      };
    }

    let rawFlights = (response.data.flights ?? []).filter((f) => !f.position_only && f.fa_flight_id);

    if (rawFlights.length === 0 && secondaryIdent) {
      const fallbackRes = await this.requestJson<AeroApiFlightsResponse>(
        `/flights/${encodeURIComponent(secondaryIdent)}`,
        {
          ident_type: "designator",
          start: startUtc,
          end: endUtc,
        }
      );
      if (fallbackRes.ok) {
        rawFlights = (fallbackRes.data.flights ?? []).filter(
          (f) => !f.position_only && f.fa_flight_id
        );
      }
    }

    // Pre-filter by origin/destination before resolving extra airports to save API calls
    const filteredRaw = rawFlights.filter((f) => {
      const origCode = extractAirportCode(f.origin);
      const destCode = extractAirportCode(f.destination);
      if (originFilter && origCode !== originFilter) return false;
      if (destFilter && destCode !== destFilter) return false;
      return true;
    });

    const mapped: FlightInstance[] = [];
    const seenIds = new Set<string>();
    for (const raw of filteredRaw) {
      if (seenIds.has(raw.fa_flight_id)) continue;
      seenIds.add(raw.fa_flight_id);
      const prev = this.instanceCache.get(raw.fa_flight_id)?.value ?? null;
      const inst = await this.mapAeroApiFlight(raw, {
        queriedDesignator: parsed,
        previousInstance: prev,
      });
      if (inst) {
        mapped.push(inst);
      }
    }

    // Anchor dates to origin airport local date
    let candidates = mapped;
    let searchedDates: string[] = [];
    let retriedAdjacentDates = false;

    if (dateFilter) {
      searchedDates = [dateFilter];
      const exactMatches = mapped.filter((c) => c.originLocalDate === dateFilter);
      if (exactMatches.length > 0) {
        candidates = exactMatches;
      } else {
        // Retry +/- 1 day anchored to origin local date
        const prevDay = shiftDateString(dateFilter, -1);
        const nextDay = shiftDateString(dateFilter, 1);
        searchedDates = [prevDay, dateFilter, nextDay];
        retriedAdjacentDates = true;
        candidates = mapped.filter(
          (c) => c.originLocalDate === prevDay || c.originLocalDate === nextDay
        );
      }
    } else {
      const utcToday = new Date(nowMs).toISOString().slice(0, 10);
      searchedDates = [
        shiftDateString(utcToday, -1),
        utcToday,
        shiftDateString(utcToday, 1),
      ];
      candidates = mapped.filter((c) => {
        const originToday = getLocalDateInTimezone(new Date(nowMs), c.originTimezone);
        const allowed = new Set([
          shiftDateString(originToday, -1),
          originToday,
          shiftDateString(originToday, 1),
        ]);
        return allowed.has(c.originLocalDate);
      });
    }

    // Cache every discovered instance by its immutable fa_flight_id with dynamic TTL
    for (const inst of candidates) {
      const policy = computeInstanceCachePolicy(
        {
          flightStatus: inst.flightStatus,
          scheduledDepartureUtc: inst.times.gateOut.scheduled,
        },
        nowMs
      );
      this.instanceCache.set(inst.instanceId, inst, policy.ttlSeconds);
    }

    // Sort chronologically by scheduled departure
    candidates.sort((a, b) => {
      const ta = a.times.gateOut.scheduled ?? "";
      const tb = b.times.gateOut.scheduled ?? "";
      return ta.localeCompare(tb);
    });

    let result: FlightDiscoveryResult;
    if (candidates.length === 0) {
      result = {
        status: "not_found",
        reason: `No live FlightAware flights found for ${parsed.canonicalDisplay}${
          dateFilter ? ` around ${dateFilter}` : " in [yesterday..tomorrow]"
        }.`,
        parsed,
        searchedDates,
        cacheHit: false,
        cacheTtlSeconds: DISCOVERY_CACHE_TTL_SECONDS,
        dataSource: "aeroapi",
        aeroApiConfigured: true,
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
        dataSource: "aeroapi",
        aeroApiConfigured: true,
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
        dataSource: "aeroapi",
        aeroApiConfigured: true,
      };
    }

    this.discoveryCache.set(cacheKey, result, DISCOVERY_CACHE_TTL_SECONDS);
    return result;
  }

  /**
   * Refreshes flight status strictly by immutable fa_flight_id (never by flight number).
   */
  async getInstance(
    instanceId: string,
    options: { bypassCache?: boolean } = {}
  ): Promise<InstanceRefreshResult> {
    const nowMs = this.nowFn();
    const nowIso = new Date(nowMs).toISOString();

    const cached = this.instanceCache.get(instanceId);
    if (!options.bypassCache && cached) {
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
        fetchedAtUtc: new Date(cached.cachedAtMs).toISOString(),
        dataSource: "aeroapi",
        aeroApiConfigured: true,
      };
    }

    const res = await this.requestJson<AeroApiFlightsResponse>(
      `/flights/${encodeURIComponent(instanceId)}`,
      { ident_type: "fa_flight_id" }
    );

    if (!res.ok) {
      return {
        flight: cached?.value ?? null,
        cacheHit: false,
        policy: null,
        fetchedAtUtc: nowIso,
        dataSource: "aeroapi",
        aeroApiConfigured: true,
        providerError: res.error,
      };
    }

    const raw = (res.data.flights ?? []).find((f) => f.fa_flight_id === instanceId) ?? res.data.flights?.[0];
    if (!raw) {
      return {
        flight: null,
        cacheHit: false,
        policy: null,
        fetchedAtUtc: nowIso,
        dataSource: "aeroapi",
        aeroApiConfigured: true,
      };
    }

    const mapped = await this.mapAeroApiFlight(raw, {
      previousInstance: cached?.value ?? null,
    });
    if (!mapped) {
      return {
        flight: null,
        cacheHit: false,
        policy: null,
        fetchedAtUtc: nowIso,
        dataSource: "aeroapi",
        aeroApiConfigured: true,
      };
    }

    const policy = computeInstanceCachePolicy(
      {
        flightStatus: mapped.flightStatus,
        scheduledDepartureUtc: mapped.times.gateOut.scheduled,
      },
      nowMs
    );
    this.instanceCache.set(instanceId, mapped, policy.ttlSeconds);

    return {
      flight: mapped,
      cacheHit: false,
      policy,
      fetchedAtUtc: nowIso,
      dataSource: "aeroapi",
      aeroApiConfigured: true,
    };
  }

  clearCaches(): void {
    this.discoveryCache.clear();
    this.instanceCache.clear();
    this.airportCache.clear();
  }
}
