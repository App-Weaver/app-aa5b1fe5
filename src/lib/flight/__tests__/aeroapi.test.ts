import test from "node:test";
import assert from "node:assert/strict";
import {
  FlightAwareAeroApiClient,
  type AeroApiFlight,
} from "../aeroapiClient";

function makeJsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

test("AeroAPI discovery: sends x-apikey, resolves fa_flight_id, times, progress, and caches", async () => {
  const calls: { url: string; apiKey: string | null }[] = [];
  const fixedNow = Date.parse("2026-12-11T18:00:00Z");

  const sampleFlight: AeroApiFlight = {
    ident: "FFT2345",
    ident_icao: "FFT2345",
    ident_iata: "F92345",
    fa_flight_id: "FFT2345-1796990000-airline-0142",
    operator: "FFT",
    operator_icao: "FFT",
    operator_iata: "F9",
    flight_number: "2345",
    origin: {
      code: "KDEN",
      code_icao: "KDEN",
      code_iata: "DEN",
      timezone: "America/Denver",
      name: "Denver Intl",
      city: "Denver",
    },
    destination: {
      code: "KSFO",
      code_icao: "KSFO",
      code_iata: "SFO",
      timezone: "America/Los_Angeles",
      name: "San Francisco Intl",
      city: "San Francisco",
    },
    filed_ete: 9900,
    scheduled_out: "2026-12-11T17:15:00Z",
    estimated_out: "2026-12-11T17:20:00Z",
    actual_out: "2026-12-11T17:20:00Z",
    scheduled_off: "2026-12-11T17:30:00Z",
    estimated_off: "2026-12-11T17:34:00Z",
    actual_off: "2026-12-11T17:34:00Z",
    scheduled_on: "2026-12-11T19:50:00Z",
    estimated_on: "2026-12-11T19:55:00Z",
    actual_on: null,
    scheduled_in: "2026-12-11T20:00:00Z",
    estimated_in: "2026-12-11T20:05:00Z",
    actual_in: null,
    progress_percent: 48,
    status: "En Route / On Time",
    aircraft_type: "A21N",
  };

  const mockFetch: typeof fetch = async (input, init) => {
    const headers = new Headers(init?.headers);
    calls.push({ url: String(input), apiKey: headers.get("x-apikey") });
    return makeJsonResponse({ flights: [sampleFlight] });
  };

  const client = new FlightAwareAeroApiClient({
    apiKey: "test-aero-key",
    fetchFn: mockFetch,
    nowFn: () => fixedNow,
  });

  const first = await client.discover({ flightNumber: "F9 2345" });
  assert.equal(first.status, "resolved");
  assert.equal(first.cacheHit, false);
  assert.equal(first.dataSource, "aeroapi");
  assert.equal(first.flight.instanceId, "FFT2345-1796990000-airline-0142");
  assert.equal(first.flight.atcCallsign, "FFT2345");
  assert.equal(first.flight.flightStatus, "active");
  assert.equal(first.flight.progressPercent, 48);
  assert.equal(first.flight.times.gateOut.scheduled, "2026-12-11T17:15:00Z");
  assert.equal(first.flight.times.gateOut.actual, "2026-12-11T17:20:00Z");
  assert.equal(first.flight.times.runwayOn.actual, null);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].apiKey, "test-aero-key");

  // Second identical call hits discovery cache (0 extra AeroAPI calls)
  const second = await client.discover({ flightNumber: "F9 2345" });
  assert.equal(second.status, "resolved");
  assert.equal(second.cacheHit, true);
  assert.equal(calls.length, 1);
});

test("AeroAPI codeshare resolution & fa_flight_id diversion preservation", async () => {
  let currentNow = Date.parse("2026-12-11T14:00:00Z");
  let phase: "discover" | "diverted" | "arrived" = "discover";

  const baseFlight: AeroApiFlight = {
    ident: "DLH400",
    ident_icao: "DLH400",
    ident_iata: "LH400",
    fa_flight_id: "DLH400-1796970000-airline-0001",
    operator_icao: "DLH",
    operator_iata: "LH",
    flight_number: "400",
    codeshares_iata: ["UA8812"],
    origin: {
      code_iata: "FRA",
      timezone: "Europe/Berlin",
    },
    destination: {
      code_iata: "JFK",
      timezone: "America/New_York",
    },
    scheduled_out: "2026-12-11T10:00:00Z",
    actual_out: "2026-12-11T10:05:00Z",
    actual_off: "2026-12-11T10:20:00Z",
    scheduled_in: "2026-12-11T18:35:00Z",
    estimated_in: "2026-12-11T18:40:00Z",
    progress_percent: 52,
    status: "En Route / On Time",
    aircraft_type: "B748",
  };

  const mockFetch: typeof fetch = async (input) => {
    const url = String(input);
    if (phase === "discover") {
      if (url.includes("/flights/UAL8812")) {
        return makeJsonResponse({ flights: [] });
      }
      assert.ok(url.includes("/flights/UA8812"));
      return makeJsonResponse({ flights: [baseFlight] });
    }
    assert.ok(url.includes("ident_type=fa_flight_id"));
    if (phase === "diverted") {
      return makeJsonResponse({
        flights: [
          {
            ...baseFlight,
            diverted: true,
            status: "Diverted",
            destination: { code_iata: "BOS", timezone: "America/New_York" },
          },
        ],
      });
    }
    return makeJsonResponse({
      flights: [
        {
          ...baseFlight,
          actual_on: "2026-12-11T18:30:00Z",
          actual_in: "2026-12-11T18:38:00Z",
          progress_percent: 100,
          status: "Arrived / Gate Arrival",
        },
      ],
    });
  };

  const client = new FlightAwareAeroApiClient({
    apiKey: "test-aero-key",
    fetchFn: mockFetch,
    nowFn: () => currentNow,
  });

  const disc = await client.discover({ flightNumber: "UA 8812" });
  assert.equal(disc.status, "resolved");
  assert.equal(disc.flight.isCodeshare, true);
  assert.equal(disc.flight.marketing.display, "UA 8812");
  assert.equal(disc.flight.operating.display, "LH 400");
  assert.equal(disc.flight.atcCallsign, "DLH400");
  assert.equal(disc.flight.destinationIata, "JFK");

  // Refresh strictly by fa_flight_id when diverted -> destinationIata JFK MUST be preserved!
  phase = "diverted";
  const diverted = await client.getInstance(disc.flight.instanceId, {
    bypassCache: true,
  });
  assert.ok(diverted.flight);
  assert.equal(diverted.flight.flightStatus, "diverted");
  assert.equal(diverted.flight.destinationIata, "JFK");
  assert.equal(diverted.flight.divertedToIata, "BOS");
  assert.equal(diverted.flight.marketing.display, "UA 8812");
  assert.equal(diverted.policy?.ttlSeconds, 60);

  // Refresh when arrived -> dynamic TTL moves to 24h+ (86400s) & persistToDb=true
  phase = "arrived";
  currentNow += 5 * 60 * 60 * 1000;
  const arrived = await client.getInstance(disc.flight.instanceId, {
    bypassCache: true,
  });
  assert.ok(arrived.flight);
  assert.equal(arrived.flight.flightStatus, "arrived");
  assert.equal(arrived.policy?.ttlSeconds, 86400);
  assert.equal(arrived.policy?.persistToDb, true);
});

test("AeroAPI multi-leg ambiguity, unknown airport lookup, and 401/429 error handling", async () => {
  const fixedNow = Date.parse("2026-12-11T16:00:00Z");

  // 1. Multi-leg ambiguity + unknown airport /airports/{code} fallback
  const multiFetch: typeof fetch = async (input) => {
    const url = String(input);
    if (url.includes("/airports/BOI")) {
      return makeJsonResponse({
        code_iata: "BOI",
        name: "Boise Air Terminal",
        city: "Boise",
        country_code: "US",
        timezone: "America/Boise",
        latitude: 43.5644,
        longitude: -116.2228,
      });
    }
    return makeJsonResponse({
      flights: [
        {
          ident: "SWA1420",
          ident_icao: "SWA1420",
          fa_flight_id: "SWA1420-leg1",
          operator_iata: "WN",
          operator_icao: "SWA",
          flight_number: "1420",
          origin: { code_iata: "DEN", timezone: "America/Denver" },
          destination: { code_iata: "BOI", timezone: "America/Boise" },
          scheduled_out: "2026-12-11T15:00:00Z",
          scheduled_in: "2026-12-11T16:50:00Z",
          status: "En Route",
        },
        {
          ident: "SWA1420",
          ident_icao: "SWA1420",
          fa_flight_id: "SWA1420-leg2",
          operator_iata: "WN",
          operator_icao: "SWA",
          flight_number: "1420",
          origin: { code_iata: "BOI", timezone: "America/Boise" },
          destination: { code_iata: "SFO", timezone: "America/Los_Angeles" },
          scheduled_out: "2026-12-11T17:40:00Z",
          scheduled_in: "2026-12-11T19:15:00Z",
          status: "Scheduled",
        },
      ],
    });
  };

  const client = new FlightAwareAeroApiClient({
    apiKey: "test-key",
    fetchFn: multiFetch,
    nowFn: () => fixedNow,
  });

  const ambig = await client.discover({ flightNumber: "WN 1420" });
  assert.equal(ambig.status, "ambiguous");
  assert.equal(ambig.candidates.length, 2);
  assert.equal(ambig.candidates[0].destination.code, "BOI");
  assert.equal(ambig.candidates[0].destination.lat, 43.5644);

  // 2. Unauthorized (401) returns structured providerError
  const unauthClient = new FlightAwareAeroApiClient({
    apiKey: "bad-key",
    fetchFn: async () => makeJsonResponse({ title: "Unauthorized" }, 401),
    nowFn: () => fixedNow,
  });
  const unauth = await unauthClient.discover({ flightNumber: "DL 405" });
  assert.equal(unauth.status, "not_found");
  assert.equal(unauth.providerError?.code, "unauthorized");

  // 3. Rate limited (429) returns structured providerError
  const rateClient = new FlightAwareAeroApiClient({
    apiKey: "rate-key",
    fetchFn: async () => makeJsonResponse({ title: "Too Many Requests" }, 429),
    nowFn: () => fixedNow,
  });
  const rateRes = await rateClient.discover({ flightNumber: "DL 405" });
  assert.equal(rateRes.status, "not_found");
  assert.equal(rateRes.providerError?.code, "rate_limited");
});

test("AeroAPI F92346 / FFT2346 discovery avoids invalid start/end 400s and supports future /schedules", async () => {
  const fixedNow = Date.parse("2026-12-11T17:56:00.123Z");
  const seenUrls: string[] = [];

  const mockFetch: typeof fetch = async (input) => {
    const url = String(input);
    seenUrls.push(url);

    // Ensure no millisecond timestamps are ever sent to AeroAPI v4
    assert.ok(!url.includes(".123Z"), `Unexpected millisecond timestamp in URL: ${url}`);

    if (url.includes("/flights/FFT2346")) {
      // Without date filter, start/end should be omitted to avoid 48h future ceiling 400s
      const parsedUrl = new URL(url);
      assert.equal(parsedUrl.searchParams.get("start"), null);
      assert.equal(parsedUrl.searchParams.get("end"), null);
      return makeJsonResponse({
        flights: [
          {
            ident: "FFT2346",
            ident_icao: "FFT2346",
            ident_iata: "F92346",
            fa_flight_id: "FFT2346-1797000000-airline-0234",
            operator_icao: "FFT",
            operator_iata: "F9",
            flight_number: "2346",
            origin: { code_iata: "IND", code_icao: "KIND", timezone: "America/Indiana/Indianapolis" },
            destination: { code_iata: "DEN", code_icao: "KDEN", timezone: "America/Denver" },
            scheduled_out: "2026-12-11T21:00:00Z",
            scheduled_in: "2026-12-12T00:15:00Z",
            status: "Scheduled",
            aircraft_type: "A21N",
          },
        ],
      });
    }

    if (url.includes("/schedules/")) {
      assert.ok(url.includes("airline=FFT"));
      assert.ok(url.includes("flight_number=2346"));
      return makeJsonResponse({
        scheduled: [
          {
            ident: "FFT2346",
            ident_icao: "FFT2346",
            ident_iata: "F92346",
            origin_iata: "IND",
            origin_icao: "KIND",
            destination_iata: "DEN",
            destination_icao: "KDEN",
            scheduled_out: "2026-12-16T21:00:00Z",
            scheduled_in: "2026-12-17T00:15:00Z",
            aircraft_type: "A21N",
          },
        ],
      });
    }

    return makeJsonResponse({ flights: [] });
  };

  const client = new FlightAwareAeroApiClient({
    apiKey: "test-key",
    fetchFn: mockFetch,
    nowFn: () => fixedNow,
  });

  // 1. Live lookup for F92346 (resolves via FFT2346)
  const liveRes = await client.discover({ flightNumber: "F92346" });
  assert.equal(liveRes.status, "resolved");
  assert.equal(liveRes.flight.originIata, "IND");
  assert.equal(liveRes.flight.destinationIata, "DEN");
  assert.equal(liveRes.flight.atcCallsign, "FFT2346");

  // 2. Future date lookup (>48h out) for FFT2346 uses /schedules fallback
  const futureRes = await client.discover({
    flightNumber: "FFT2346",
    date: "2026-12-16",
  });
  assert.equal(futureRes.status, "resolved");
  assert.equal(futureRes.flight.originLocalDate, "2026-12-16");
  assert.equal(futureRes.flight.originIata, "IND");
  assert.equal(futureRes.flight.destinationIata, "DEN");

  // 3. HTTP 400 is surfaced as providerError instead of silently returning empty not_found
  const badReqClient = new FlightAwareAeroApiClient({
    apiKey: "test-key",
    fetchFn: async () =>
      makeJsonResponse(
        { title: "Invalid Argument", detail: "end cannot be more than 2 days in the future" },
        400
      ),
    nowFn: () => fixedNow,
  });
  const errRes = await badReqClient.discover({ flightNumber: "F92346" });
  assert.equal(errRes.status, "not_found");
  assert.equal(errRes.providerError?.code, "upstream_error");
  assert.ok(errRes.reason.includes("end cannot be more than 2 days in the future"));
});
