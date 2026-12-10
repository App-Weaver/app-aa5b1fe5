export interface CarrierRecord {
  iata: string;
  icao: string;
  name: string;
}

export const CARRIERS: CarrierRecord[] = [
  { iata: "F9", icao: "FFT", name: "Frontier Airlines" },
  { iata: "9E", icao: "EDV", name: "Endeavor Air" },
  { iata: "B6", icao: "JBU", name: "JetBlue Airways" },
  { iata: "UA", icao: "UAL", name: "United Airlines" },
  { iata: "DL", icao: "DAL", name: "Delta Air Lines" },
  { iata: "AA", icao: "AAL", name: "American Airlines" },
  { iata: "WN", icao: "SWA", name: "Southwest Airlines" },
  { iata: "AS", icao: "ASA", name: "Alaska Airlines" },
  { iata: "NK", icao: "NKS", name: "Spirit Airlines" },
  { iata: "G4", icao: "AAY", name: "Allegiant Air" },
  { iata: "OO", icao: "SKW", name: "SkyWest Airlines" },
  { iata: "YX", icao: "RPA", name: "Republic Airways" },
  { iata: "BA", icao: "BAW", name: "British Airways" },
  { iata: "LH", icao: "DLH", name: "Lufthansa" },
  { iata: "AF", icao: "AFR", name: "Air France" },
  { iata: "KL", icao: "KLM", name: "KLM Royal Dutch Airlines" },
  { iata: "LX", icao: "SWR", name: "SWISS International" },
  { iata: "IB", icao: "IBE", name: "Iberia" },
  { iata: "AZ", icao: "ITY", name: "ITA Airways" },
  { iata: "TK", icao: "THY", name: "Turkish Airlines" },
  { iata: "EK", icao: "UAE", name: "Emirates" },
  { iata: "QR", icao: "QTR", name: "Qatar Airways" },
  { iata: "SQ", icao: "SIA", name: "Singapore Airlines" },
  { iata: "JL", icao: "JAL", name: "Japan Airlines" },
  { iata: "NH", icao: "ANA", name: "ANA All Nippon Airways" },
  { iata: "KE", icao: "KAL", name: "Korean Air" },
  { iata: "CX", icao: "CPA", name: "Cathay Pacific" },
  { iata: "QF", icao: "QFA", name: "Qantas" },
  { iata: "NZ", icao: "ANZ", name: "Air New Zealand" },
  { iata: "AC", icao: "ACA", name: "Air Canada" },
  { iata: "FI", icao: "ICE", name: "Icelandair" },
  { iata: "SK", icao: "SAS", name: "SAS Scandinavian" },
  { iata: "LA", icao: "LAN", name: "LATAM Airlines" },
  { iata: "AM", icao: "AMX", name: "Aeromexico" },
  { iata: "AI", icao: "AIC", name: "Air India" },
  { iata: "U2", icao: "EZY", name: "easyJet" },
  { iata: "FR", icao: "RYR", name: "Ryanair" },
  { iata: "6E", icao: "IGO", name: "IndiGo" },
  { iata: "3U", icao: "CSC", name: "Sichuan Airlines" },
  { iata: "5J", icao: "CEB", name: "Cebu Pacific" },
];

export const IATA_TO_CARRIER: Record<string, CarrierRecord> = Object.fromEntries(
  CARRIERS.map((c) => [c.iata, c])
);

export const ICAO_TO_CARRIER: Record<string, CarrierRecord> = Object.fromEntries(
  CARRIERS.map((c) => [c.icao, c])
);

export function lookupCarrierByIata(iata: string): CarrierRecord | null {
  return IATA_TO_CARRIER[iata.toUpperCase()] ?? null;
}

export function lookupCarrierByIcao(icao: string): CarrierRecord | null {
  return ICAO_TO_CARRIER[icao.toUpperCase()] ?? null;
}

export function iataToIcao(iata: string): string | null {
  return lookupCarrierByIata(iata)?.icao ?? null;
}

export function icaoToIata(icao: string): string | null {
  return lookupCarrierByIcao(icao)?.iata ?? null;
}
