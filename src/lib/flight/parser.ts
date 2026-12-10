import {
  lookupCarrierByIata,
  lookupCarrierByIcao,
} from "./carriers";

/**
 * Spec regex:
 *   Group 1: 3-letter ICAO carrier code (e.g. FFT, DAL, JBU)
 *   Group 2: 2-character IATA carrier code including alphanumeric codes (e.g. F9, B6, 9E, UA)
 *   0*     : strips leading zeros while rejecting pure zero flight numbers (e.g. F9 0000)
 *   Group 3: 1-4 digit flight number starting with 1-9
 *   Group 4: optional single-letter operational suffix (e.g. P in FFT345P)
 */
export const FLIGHT_DESIGNATOR_REGEX =
  /^(?:([A-Z]{3})|([A-Z]{2}|[A-Z]\d|\d[A-Z]))0*([1-9]\d{0,3})([A-Z]?)$/;

export interface ParsedFlightDesignator {
  raw: string;
  normalized: string;
  inputCarrierType: "IATA" | "ICAO";
  inputCarrierCode: string;
  iata: string | null;
  icao: string | null;
  airlineName: string;
  number: string; // normalized without leading zeros
  suffix: string | null;
  canonicalDisplay: string; // e.g. "F9 2345" or "FFT 345P"
  atcCallsign: string; // e.g. "FFT2345" or "FFT345P"
}

export type ParseFlightResult =
  | { ok: true; value: ParsedFlightDesignator }
  | { ok: false; error: string; normalized: string };

/**
 * Normalizes a raw user flight query by uppercasing and stripping whitespace/punctuation.
 */
export function normalizeRawFlightQuery(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

/**
 * Parses and validates a flight designator according to the Flight Lookup & Tracking Spec.
 * Never naively splits letters vs. digits so alphanumeric IATA codes (F9, B6, 9E) parse accurately.
 */
export function parseFlightDesignator(raw: string): ParseFlightResult {
  const normalized = normalizeRawFlightQuery(raw);
  if (!normalized) {
    return {
      ok: false,
      error: "Enter a flight number (for example, F9 2345, DL 405, or FFT345P).",
      normalized,
    };
  }

  const match = FLIGHT_DESIGNATOR_REGEX.exec(normalized);
  if (!match) {
    return {
      ok: false,
      error:
        "Invalid flight designator. Use a 2-character IATA or 3-letter ICAO carrier plus a non-zero flight number (1-9999).",
      normalized,
    };
  }

  const [, icaoMatch, iataMatch, flightNum, suffixRaw] = match;
  const suffix = suffixRaw || null;

  if (icaoMatch) {
    const carrier = lookupCarrierByIcao(icaoMatch);
    const iata = carrier?.iata ?? null;
    const icao = icaoMatch;
    const airlineName = carrier?.name ?? `${icao} Airlines`;
    const canonicalDisplay = `${iata ?? icao} ${flightNum}${suffix ?? ""}`;
    const atcCallsign = `${icao}${flightNum}${suffix ?? ""}`;

    return {
      ok: true,
      value: {
        raw,
        normalized: `${icao}${flightNum}${suffix ?? ""}`,
        inputCarrierType: "ICAO",
        inputCarrierCode: icao,
        iata,
        icao,
        airlineName,
        number: flightNum,
        suffix,
        canonicalDisplay,
        atcCallsign,
      },
    };
  }

  const iata = iataMatch;
  const carrier = lookupCarrierByIata(iata);
  const icao = carrier?.icao ?? null;
  const airlineName = carrier?.name ?? `${iata} Airlines`;
  const canonicalDisplay = `${iata} ${flightNum}${suffix ?? ""}`;
  const atcCallsign = `${icao ?? iata}${flightNum}${suffix ?? ""}`;

  return {
    ok: true,
    value: {
      raw,
      normalized: `${iata}${flightNum}${suffix ?? ""}`,
      inputCarrierType: "IATA",
      inputCarrierCode: iata,
      iata,
      icao,
      airlineName,
      number: flightNum,
      suffix,
      canonicalDisplay,
      atcCallsign,
    },
  };
}
