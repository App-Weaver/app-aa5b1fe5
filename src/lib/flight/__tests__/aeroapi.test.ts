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
