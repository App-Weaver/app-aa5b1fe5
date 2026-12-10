import test from "node:test";
import assert from "node:assert/strict";
import { parseFlightDesignator } from "../parser";
import { iataToIcao, icaoToIata } from "../carriers";
import {
  DISCOVERY_CACHE_TTL_SECONDS,
  TtlCache,
  computeInstanceCachePolicy,
} from "../cache";
import {
  FlightLookupEngine,
  getLocalDateInTimezone,
  shiftDateString,
} from "../lookup";

test("parses alphanumeric IATA codes with normalization and leading zero stripping", () => {
  const f9 = parseFlightDesignator("  f9-2345 ");
  assert.equal(f9.ok, true);
  if (f9.ok) {
    assert.equal(f9.value.inputCarrierType, "IATA");
    assert.equal(f9.value.iata, "F9");
    assert.equal(f9.value.icao, "FFT");
    assert.equal(f9.value.number, "2345");
    assert.equal(f9.value.suffix, null);
    assert.equal(f9.value.canonicalDisplay, "F9 2345");
    assert.equal(f9.value.atcCallsign, "FFT2345");
  }

  const endeavor = parseFlightDesignator("9E 0042");
  assert.equal(endeavor.ok, true);
  if (endeavor.ok) {
    assert.equal(endeavor.value.inputCarrierType, "IATA");
    assert.equal(endeavor.value.iata, "9E");
    assert.equal(endeavor.value.icao, "EDV");
    assert.equal(endeavor.value.number, "42");
    assert.equal(endeavor.value.canonicalDisplay, "9E 42");
    assert.equal(endeavor.value.atcCallsign, "EDV42");
  }

  const jetblue = parseFlightDesignator("b6.0615");
  assert.equal(jetblue.ok, true);
  if (jetblue.ok) {
    assert.equal(jetblue.value.iata, "B6");
    assert.equal(jetblue.value.icao, "JBU");
    assert.equal(jetblue.value.number, "615");
  }

  // Bidirectional IATA <-> ICAO map check
  assert.equal(iataToIcao("F9"), "FFT");
  assert.equal(icaoToIata("FFT"), "F9");
});

test("parses 3-letter ICAO carrier codes and operational suffixes (FFT345P)", () => {
  const res = parseFlightDesignator("FFT345P");
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.value.inputCarrierType, "ICAO");
    assert.equal(res.value.icao, "FFT");
    assert.equal(res.value.iata, "F9");
    assert.equal(res.value.number, "345");
    assert.equal(res.value.suffix, "P");
    assert.equal(res.value.atcCallsign, "FFT345P");
    assert.equal(res.value.canonicalDisplay, "F9 345P");
  }

  const engine = new FlightLookupEngine(() => Date.parse("2026-12-09T15:00:00Z"));
  const discovery = engine.discover({ flightNumber: "FFT345P" });
  assert.equal(discovery.status, "resolved");
  if (discovery.status === "resolved") {
    assert.equal(discovery.flight.atcCallsign, "FFT345P");
    assert.equal(discovery.flight.originIata, "DEN");
    assert.equal(discovery.flight.destinationIata, "LAS");
  }
});

test("rejects invalid flight numbers including all-zero numbers (F9 0000)", () => {
  const invalidInputs = ["F9 0000", "UA 0", "0000", "", "   ", "1234", "ABCD123", "F9 12345"];
  for (const input of invalidInputs) {
    const parsed = parseFlightDesignator(input);
    assert.equal(parsed.ok, false, `Expected "${input}" to be rejected`);
  }

  const engine = new FlightLookupEngine();
  const res = engine.discover({ flightNumber: "F9 0000" });
  assert.equal(res.status, "not_found");
});

test("handles multi-leg ambiguity and disambiguates by origin or destination", () => {
  const engine = new FlightLookupEngine(() => Date.parse("2026-12-09T16:00:00Z"));

  // Without origin/destination filter -> ambiguous with both legs
  const ambiguous = engine.discover({ flightNumber: "WN 1420" });
  assert.equal(ambiguous.status, "ambiguous");
  if (ambiguous.status === "ambiguous") {
    assert.equal(ambiguous.candidates.length, 2);
    const routes = ambiguous.candidates.map(
      (c) => `${c.originIata}-${c.destinationIata}`
    );
    assert.deepEqual(routes, ["DEN-LAS", "LAS-SFO"]);
    assert.notEqual(
      ambiguous.candidates[0].instanceId,
      ambiguous.candidates[1].instanceId
    );
  }

  // With origin filter -> resolves to single immutable instanceId
  const leg2 = engine.discover({
    flightNumber: "WN 1420",
    originIata: "LAS",
  });
  assert.equal(leg2.status, "resolved");
  if (leg2.status === "resolved") {
    assert.equal(leg2.flight.originIata, "LAS");
    assert.equal(leg2.flight.destinationIata, "SFO");
  }
});

test("handles overnight delay overlap and keeps polling locked to immutable instanceId", () => {
  let nowMs = Date.parse("2026-12-10T04:00:00Z"); // 2026-12-09 20:00 in America/Los_Angeles (SFO)
  const engine = new FlightLookupEngine(() => nowMs);

  const discovery = engine.discover({ flightNumber: "UA 1" });
  assert.equal(discovery.status, "ambiguous");
  if (discovery.status !== "ambiguous") return;

  assert.equal(discovery.candidates.length, 2);
  const delayedPrev = discovery.candidates.find((c) => c.flightStatus === "delayed");
  const scheduledToday = discovery.candidates.find(
    (c) => c.flightStatus === "scheduled"
  );
  assert.ok(delayedPrev, "Expected yesterday's delayed instance");
  assert.ok(scheduledToday, "Expected today's scheduled instance");
  assert.notEqual(delayedPrev.instanceId, scheduledToday.instanceId);
  assert.notEqual(delayedPrev.originLocalDate, scheduledToday.originLocalDate);

  // Lock onto yesterday's delayed instanceId and advance clock; polling by instanceId stays locked!
  const lockedId = delayedPrev.instanceId;
  nowMs += 120 * 1000; // expire 60s active/delayed TTL
  const poll = engine.getInstance(lockedId);
  assert.ok(poll.flight);
  assert.equal(poll.flight?.instanceId, lockedId);
  assert.equal(poll.flight?.originLocalDate, delayedPrev.originLocalDate);
  assert.equal(poll.flight?.flightStatus, "delayed");
});

test("anchors dates to origin local timezone and retries ±1 day when 0 matches on given date", () => {
  // 2026-12-10T02:00:00Z is still 2026-12-09 locally in America/Denver (UTC-7)
  const fixedNow = Date.parse("2026-12-10T02:00:00Z");
  const denLocalDate = getLocalDateInTimezone(new Date(fixedNow), "America/Denver");
  assert.equal(denLocalDate, "2026-12-09");

  const engine = new FlightLookupEngine(() => fixedNow);
  const f9 = engine.discover({ flightNumber: "F9 2345" });
  assert.equal(f9.status, "resolved");
  if (f9.status === "resolved") {
    assert.equal(f9.flight.originLocalDate, "2026-12-09");
    assert.equal(f9.flight.originTimezone, "America/Denver");
  }

  // FI 615 operates only on tomorrow (origin local date +1); querying today triggers ±1 day retry!
  const kefToday = getLocalDateInTimezone(new Date(fixedNow), "Atlantic/Reykjavik");
  const fiRetry = engine.discover({ flightNumber: "FI 615", date: kefToday });
  assert.equal(fiRetry.status, "resolved");
  if (fiRetry.status === "resolved") {
    assert.equal(fiRetry.retriedAdjacentDates, true);
    assert.equal(fiRetry.flight.originLocalDate, shiftDateString(kefToday, 1));
  }
});

test("resolves codeshare marketing flight to operating carrier/flight and ATC callsign", () => {
  const engine = new FlightLookupEngine(() => Date.parse("2026-12-09T12:00:00Z"));
  const res = engine.discover({ flightNumber: "UA 8812" });
  assert.equal(res.status, "resolved");
  if (res.status === "resolved") {
    assert.equal(res.flight.isCodeshare, true);
    assert.equal(res.flight.marketing.iata, "UA");
    assert.equal(res.flight.marketing.number, "8812");
    assert.equal(res.flight.operating.iata, "LH");
    assert.equal(res.flight.operating.icao, "DLH");
    assert.equal(res.flight.operating.number, "400");
    assert.equal(res.flight.atcCallsign, "DLH400");
    assert.ok(res.flight.instanceId.includes("DLH:400"));
  }
});

test("preserves original destinationIata when flight is diverted", () => {
  const engine = new FlightLookupEngine(() => Date.parse("2026-12-09T15:00:00Z"));

  // Built-in diverted flight DL 888 (JFK -> SFO, diverted to SLC)
  const diverted = engine.discover({ flightNumber: "DL 888" });
  assert.equal(diverted.status, "resolved");
  if (diverted.status === "resolved") {
    assert.equal(diverted.flight.flightStatus, "diverted");
    assert.equal(diverted.flight.destinationIata, "SFO");
    assert.equal(diverted.flight.divertedToIata, "SLC");
  }

  // Runtime diversion applied by instanceId preserves destinationIata
  const f9 = engine.discover({ flightNumber: "F9 2345" });
  assert.equal(f9.status, "resolved");
  if (f9.status === "resolved") {
    const updated = engine.applyDiversion(f9.flight.instanceId, "SLC");
    assert.ok(updated);
    assert.equal(updated.destinationIata, "SFO");
    assert.equal(updated.divertedToIata, "SLC");
    assert.equal(updated.flightStatus, "diverted");

    const refreshed = engine.getInstance(f9.flight.instanceId);
    assert.equal(refreshed.flight?.destinationIata, "SFO");
    assert.equal(refreshed.flight?.divertedToIata, "SLC");
  }
});

test("computes dynamic cache TTLs and separates scheduled/estimated/actual gate & runway times", () => {
  const nowMs = Date.parse("2026-12-09T12:00:00Z");

  // Discovery TTL: 15-60 minutes
  assert.ok(
    DISCOVERY_CACHE_TTL_SECONDS >= 15 * 60 &&
      DISCOVERY_CACHE_TTL_SECONDS <= 60 * 60
  );

  // >24h out: 6-12h
  const farFuture = computeInstanceCachePolicy(
    {
      flightStatus: "scheduled",
      scheduledDepartureUtc: "2026-12-11T15:00:00Z",
    },
    nowMs
  );
  assert.ok(
    farFuture.ttlSeconds >= 6 * 3600 && farFuture.ttlSeconds <= 12 * 3600
  );
  assert.equal(farFuture.persistToDb, false);

  // <4h out or active: 30-120s
  const imminent = computeInstanceCachePolicy(
    {
      flightStatus: "scheduled",
      scheduledDepartureUtc: "2026-12-09T14:00:00Z",
    },
    nowMs
  );
  assert.ok(imminent.ttlSeconds >= 30 && imminent.ttlSeconds <= 120);

  const active = computeInstanceCachePolicy(
    {
      flightStatus: "active",
      scheduledDepartureUtc: "2026-12-09T11:00:00Z",
    },
    nowMs
  );
  assert.ok(active.ttlSeconds >= 30 && active.ttlSeconds <= 120);

  // Arrived / cancelled: 24h+ / DB
  for (const status of ["arrived", "cancelled"] as const) {
    const terminal = computeInstanceCachePolicy(
      {
        flightStatus: status,
        scheduledDepartureUtc: "2026-12-09T08:00:00Z",
      },
      nowMs
    );
    assert.ok(terminal.ttlSeconds >= 24 * 3600);
    assert.equal(terminal.persistToDb, true);
  }

  // TtlCache expiry verification
  let clock = 1_000_000;
  const cache = new TtlCache<string>(() => clock);
  cache.set("k", "v", 60);
  assert.equal(cache.get("k")?.value, "v");
  clock += 60_000;
  assert.equal(cache.get("k"), null);

  // Verify separate scheduled/estimated/actual ISO-8601 UTC gate & runway times
  const engine = new FlightLookupEngine(() => nowMs);
  const res = engine.discover({ flightNumber: "DL 405" });
  assert.equal(res.status, "resolved");
  if (res.status === "resolved") {
    const { gateOut, runwayOff, runwayOn, gateIn } = res.flight.times;
    assert.ok(gateOut.scheduled?.endsWith("Z"));
    assert.ok(runwayOff.scheduled?.endsWith("Z"));
    assert.ok(runwayOn.scheduled?.endsWith("Z"));
    assert.ok(gateIn.scheduled?.endsWith("Z"));
    assert.ok(gateOut.actual !== null); // active flight has actual departure
    assert.equal(gateIn.actual, null); // active flight has not arrived yet
  }
});
