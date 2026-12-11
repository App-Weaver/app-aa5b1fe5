import "server-only";
import { FlightAwareAeroApiClient } from "./aeroapiClient";

let cachedClient: FlightAwareAeroApiClient | null = null;
let cachedKeyLength = -1;

export function isAeroApiConfigured(): boolean {
  return Boolean(process.env.FLIGHTAWARE_API_KEY?.trim());
}

export function getAeroApiClient(): FlightAwareAeroApiClient | null {
  const apiKey = process.env.FLIGHTAWARE_API_KEY?.trim();
  if (!apiKey) return null;

  if (!cachedClient || cachedKeyLength !== apiKey.length) {
    cachedClient = new FlightAwareAeroApiClient({ apiKey });
    cachedKeyLength = apiKey.length;
  }

  return cachedClient;
}
