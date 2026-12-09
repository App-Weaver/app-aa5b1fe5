export interface Airport {
  code: string;
  name: string;
  city: string;
  country: string;
  lat: number;
  lng: number;
}

export const AIRPORTS: Airport[] = [
  // North America
  { code: "JFK", name: "John F. Kennedy Intl", city: "New York", country: "USA", lat: 40.6413, lng: -73.7781 },
  { code: "EWR", name: "Newark Liberty Intl", city: "Newark", country: "USA", lat: 40.6895, lng: -74.1745 },
  { code: "LGA", name: "LaGuardia", city: "New York", country: "USA", lat: 40.7769, lng: -73.874 },
  { code: "LAX", name: "Los Angeles Intl", city: "Los Angeles", country: "USA", lat: 33.9416, lng: -118.4085 },
  { code: "SFO", name: "San Francisco Intl", city: "San Francisco", country: "USA", lat: 37.6213, lng: -122.379 },
  { code: "ORD", name: "O'Hare Intl", city: "Chicago", country: "USA", lat: 41.9742, lng: -87.9073 },
  { code: "DEN", name: "Denver Intl", city: "Denver", country: "USA", lat: 39.8561, lng: -104.6737 },
  { code: "SEA", name: "Seattle-Tacoma Intl", city: "Seattle", country: "USA", lat: 47.4502, lng: -122.3088 },
  { code: "ATL", name: "Hartsfield-Jackson", city: "Atlanta", country: "USA", lat: 33.6407, lng: -84.4277 },
  { code: "DFW", name: "Dallas/Fort Worth Intl", city: "Dallas", country: "USA", lat: 32.8998, lng: -97.0403 },
  { code: "MIA", name: "Miami Intl", city: "Miami", country: "USA", lat: 25.7959, lng: -80.287 },
  { code: "BOS", name: "Logan Intl", city: "Boston", country: "USA", lat: 42.3656, lng: -71.0096 },
  { code: "IAD", name: "Washington Dulles Intl", city: "Washington", country: "USA", lat: 38.9531, lng: -77.4565 },
  { code: "LAS", name: "Harry Reid Intl", city: "Las Vegas", country: "USA", lat: 36.084, lng: -115.1537 },
  { code: "PHX", name: "Phoenix Sky Harbor", city: "Phoenix", country: "USA", lat: 33.4373, lng: -112.0078 },
  { code: "SLC", name: "Salt Lake City Intl", city: "Salt Lake City", country: "USA", lat: 40.7899, lng: -111.9791 },
  { code: "MSP", name: "Minneapolis-Saint Paul", city: "Minneapolis", country: "USA", lat: 44.8848, lng: -93.2223 },
  { code: "IAH", name: "George Bush Intercontinental", city: "Houston", country: "USA", lat: 29.9902, lng: -95.3368 },
  { code: "HNL", name: "Daniel K. Inouye Intl", city: "Honolulu", country: "USA", lat: 21.3187, lng: -157.9225 },
  { code: "ANC", name: "Ted Stevens Anchorage", city: "Anchorage", country: "USA", lat: 61.1743, lng: -149.9963 },
  { code: "YYZ", name: "Toronto Pearson Intl", city: "Toronto", country: "Canada", lat: 43.6777, lng: -79.6248 },
  { code: "YVR", name: "Vancouver Intl", city: "Vancouver", country: "Canada", lat: 49.1967, lng: -123.1815 },
  { code: "YUL", name: "Montreal-Trudeau Intl", city: "Montreal", country: "Canada", lat: 45.4706, lng: -73.7408 },
  { code: "MEX", name: "Mexico City Intl", city: "Mexico City", country: "Mexico", lat: 19.4363, lng: -99.0721 },
  { code: "CUN", name: "Cancun Intl", city: "Cancun", country: "Mexico", lat: 21.0365, lng: -86.8771 },

  // Europe
  { code: "LHR", name: "London Heathrow", city: "London", country: "UK", lat: 51.47, lng: -0.4543 },
  { code: "CDG", name: "Paris Charles de Gaulle", city: "Paris", country: "France", lat: 49.0097, lng: 2.5479 },
  { code: "FRA", name: "Frankfurt Airport", city: "Frankfurt", country: "Germany", lat: 50.0379, lng: 8.5622 },
  { code: "AMS", name: "Amsterdam Schiphol", city: "Amsterdam", country: "Netherlands", lat: 52.3105, lng: 4.7683 },
  { code: "ZRH", name: "Zurich Airport", city: "Zurich", country: "Switzerland", lat: 47.4647, lng: 8.5492 },
  { code: "MUC", name: "Munich Airport", city: "Munich", country: "Germany", lat: 48.3537, lng: 11.775 },
  { code: "MAD", name: "Madrid-Barajas", city: "Madrid", country: "Spain", lat: 40.4983, lng: -3.5676 },
  { code: "BCN", name: "Barcelona-El Prat", city: "Barcelona", country: "Spain", lat: 41.2974, lng: 2.0833 },
  { code: "FCO", name: "Rome Fiumicino", city: "Rome", country: "Italy", lat: 41.8003, lng: 12.2389 },
  { code: "MXP", name: "Milan Malpensa", city: "Milan", country: "Italy", lat: 45.63, lng: 8.7255 },
  { code: "IST", name: "Istanbul Airport", city: "Istanbul", country: "Turkey", lat: 41.2753, lng: 28.7519 },
  { code: "ATH", name: "Athens Intl", city: "Athens", country: "Greece", lat: 37.9364, lng: 23.9445 },
  { code: "LIS", name: "Lisbon Humberto Delgado", city: "Lisbon", country: "Portugal", lat: 38.7756, lng: -9.1354 },
  { code: "DUB", name: "Dublin Airport", city: "Dublin", country: "Ireland", lat: 53.4264, lng: -6.2499 },
  { code: "KEF", name: "Keflavik Intl", city: "Reykjavik", country: "Iceland", lat: 63.985, lng: -22.6056 },
  { code: "OSL", name: "Oslo Gardermoen", city: "Oslo", country: "Norway", lat: 60.1976, lng: 11.1004 },
  { code: "ARN", name: "Stockholm Arlanda", city: "Stockholm", country: "Sweden", lat: 59.6519, lng: 17.9186 },
  { code: "CPH", name: "Copenhagen Airport", city: "Copenhagen", country: "Denmark", lat: 55.618, lng: 12.6508 },
  { code: "VIE", name: "Vienna Intl", city: "Vienna", country: "Austria", lat: 48.1103, lng: 16.5697 },

  // Asia & Middle East
  { code: "HND", name: "Tokyo Haneda", city: "Tokyo", country: "Japan", lat: 35.5494, lng: 139.7798 },
  { code: "NRT", name: "Tokyo Narita", city: "Tokyo", country: "Japan", lat: 35.772, lng: 140.3929 },
  { code: "KIX", name: "Kansai Intl", city: "Osaka", country: "Japan", lat: 34.4347, lng: 135.244 },
  { code: "ICN", name: "Incheon Intl", city: "Seoul", country: "South Korea", lat: 37.4602, lng: 126.4407 },
  { code: "SIN", name: "Singapore Changi", city: "Singapore", country: "Singapore", lat: 1.3644, lng: 103.9915 },
  { code: "HKG", name: "Hong Kong Intl", city: "Hong Kong", country: "China", lat: 22.308, lng: 113.9185 },
  { code: "PEK", name: "Beijing Capital", city: "Beijing", country: "China", lat: 40.0799, lng: 116.6031 },
  { code: "PVG", name: "Shanghai Pudong", city: "Shanghai", country: "China", lat: 31.1443, lng: 121.8083 },
  { code: "BKK", name: "Suvarnabhumi", city: "Bangkok", country: "Thailand", lat: 13.69, lng: 100.7501 },
  { code: "DEL", name: "Indira Gandhi Intl", city: "New Delhi", country: "India", lat: 28.5562, lng: 77.1 },
  { code: "BOM", name: "Chhatrapati Shivaji", city: "Mumbai", country: "India", lat: 19.0896, lng: 72.8656 },
  { code: "KTM", name: "Tribhuvan Intl", city: "Kathmandu", country: "Nepal", lat: 27.6966, lng: 85.3591 },
  { code: "DXB", name: "Dubai Intl", city: "Dubai", country: "UAE", lat: 25.2532, lng: 55.3657 },
  { code: "DOH", name: "Hamad Intl", city: "Doha", country: "Qatar", lat: 25.2731, lng: 51.6081 },

  // Oceania, Africa, South America
  { code: "SYD", name: "Sydney Kingsford Smith", city: "Sydney", country: "Australia", lat: -33.9399, lng: 151.1753 },
  { code: "MEL", name: "Melbourne Airport", city: "Melbourne", country: "Australia", lat: -37.669, lng: 144.841 },
  { code: "AKL", name: "Auckland Airport", city: "Auckland", country: "New Zealand", lat: -37.0082, lng: 174.785 },
  { code: "ZQN", name: "Queenstown Airport", city: "Queenstown", country: "New Zealand", lat: -45.0211, lng: 168.7392 },
  { code: "CAI", name: "Cairo Intl", city: "Cairo", country: "Egypt", lat: 30.1219, lng: 31.4056 },
  { code: "CPT", name: "Cape Town Intl", city: "Cape Town", country: "South Africa", lat: -33.9715, lng: 18.6021 },
  { code: "JNB", name: "O. R. Tambo Intl", city: "Johannesburg", country: "South Africa", lat: -26.1367, lng: 28.2411 },
  { code: "NBO", name: "Jomo Kenyatta Intl", city: "Nairobi", country: "Kenya", lat: -1.3192, lng: 36.9278 },
  { code: "GRU", name: "Sao Paulo Guarulhos", city: "Sao Paulo", country: "Brazil", lat: -23.4356, lng: -46.4731 },
  { code: "GIG", name: "Rio de Janeiro Galeao", city: "Rio de Janeiro", country: "Brazil", lat: -22.8099, lng: -43.2506 },
  { code: "EZE", name: "Ministro Pistarini", city: "Buenos Aires", country: "Argentina", lat: -34.8222, lng: -58.5358 },
  { code: "SCL", name: "Arturo Merino Benitez", city: "Santiago", country: "Chile", lat: -33.393, lng: -70.7858 },
  { code: "LIM", name: "Jorge Chavez Intl", city: "Lima", country: "Peru", lat: -12.0219, lng: -77.1143 },
  { code: "BOG", name: "El Dorado Intl", city: "Bogota", country: "Colombia", lat: 4.7016, lng: -74.1469 },
];

export const AIRPORT_MAP: Record<string, Airport> = Object.fromEntries(
  AIRPORTS.map((a) => [a.code, a])
);

export const AIRLINES: Record<string, string> = {
  UA: "United Airlines",
  DL: "Delta Air Lines",
  AA: "American Airlines",
  WN: "Southwest Airlines",
  B6: "JetBlue Airways",
  AS: "Alaska Airlines",
  BA: "British Airways",
  LH: "Lufthansa",
  AF: "Air France",
  KL: "KLM Royal Dutch Airlines",
  LX: "SWISS International",
  IB: "Iberia",
  AZ: "ITA Airways",
  TK: "Turkish Airlines",
  EK: "Emirates",
  QR: "Qatar Airways",
  SQ: "Singapore Airlines",
  JL: "Japan Airlines",
  NH: "ANA All Nippon Airways",
  KE: "Korean Air",
  CX: "Cathay Pacific",
  QF: "Qantas",
  NZ: "Air New Zealand",
  AC: "Air Canada",
  FI: "Icelandair",
  SK: "SAS Scandinavian",
  LA: "LATAM Airlines",
  AM: "Aeromexico",
  AI: "Air India",
};

export interface CuratedFlight {
  flightNumber: string;
  airlineName: string;
  originCode: string;
  destinationCode: string;
  durationMinutes: number;
  aircraft: string;
  highlight: string;
}

export const CURATED_FLIGHTS: CuratedFlight[] = [
  {
    flightNumber: "UA 1",
    airlineName: "United Airlines",
    originCode: "SFO",
    destinationCode: "SIN",
    durationMinutes: 1015,
    aircraft: "Boeing 787-9 Dreamliner",
    highlight: "Golden Gate, Aleutian Arc & Mount Fuji",
  },
  {
    flightNumber: "DL 405",
    airlineName: "Delta Air Lines",
    originCode: "JFK",
    destinationCode: "LAX",
    durationMinutes: 365,
    aircraft: "Boeing 767-400ER",
    highlight: "Rocky Mountains, Colorado Plateau & Grand Canyon",
  },
  {
    flightNumber: "BA 117",
    airlineName: "British Airways",
    originCode: "LHR",
    destinationCode: "JFK",
    durationMinutes: 465,
    aircraft: "Boeing 777-200ER",
    highlight: "Irish Coast, Greenland Ice Sheet & Manhattan",
  },
  {
    flightNumber: "LX 38",
    airlineName: "SWISS International",
    originCode: "ZRH",
    destinationCode: "SFO",
    durationMinutes: 710,
    aircraft: "Boeing 777-300ER",
    highlight: "Swiss Alps, Icelandic Glaciers & Sierra Nevada",
  },
  {
    flightNumber: "AS 7",
    airlineName: "Alaska Airlines",
    originCode: "SEA",
    destinationCode: "ANC",
    durationMinutes: 225,
    aircraft: "Boeing 737 MAX 9",
    highlight: "Mount Rainier, Inside Passage & Wrangell-St. Elias",
  },
  {
    flightNumber: "LH 400",
    airlineName: "Lufthansa",
    originCode: "FRA",
    destinationCode: "JFK",
    durationMinutes: 515,
    aircraft: "Boeing 747-8",
    highlight: "Rhine Valley, Scottish Highlands & Newfoundland",
  },
  {
    flightNumber: "AF 66",
    airlineName: "Air France",
    originCode: "CDG",
    destinationCode: "LAX",
    durationMinutes: 685,
    aircraft: "Airbus A350-900",
    highlight: "Normandy Coast, Greenland Fjords & Yellowstone",
  },
  {
    flightNumber: "JL 5",
    airlineName: "Japan Airlines",
    originCode: "JFK",
    destinationCode: "HND",
    durationMinutes: 855,
    aircraft: "Airbus A350-1000",
    highlight: "Hudson Bay, Denali & Mount Fuji",
  },
  {
    flightNumber: "AA 100",
    airlineName: "American Airlines",
    originCode: "JFK",
    destinationCode: "LHR",
    durationMinutes: 425,
    aircraft: "Boeing 777-300ER",
    highlight: "Cape Cod, Nova Scotia & River Thames",
  },
  {
    flightNumber: "EK 202",
    airlineName: "Emirates",
    originCode: "JFK",
    destinationCode: "DXB",
    durationMinutes: 765,
    aircraft: "Airbus A380-800",
    highlight: "Alps, Bosphorus Strait & Persian Gulf",
  },
  {
    flightNumber: "UA 240",
    airlineName: "United Airlines",
    originCode: "SFO",
    destinationCode: "DEN",
    durationMinutes: 155,
    aircraft: "Boeing 737-900ER",
    highlight: "Yosemite, Lake Tahoe, Great Salt Lake & Rockies",
  },
  {
    flightNumber: "B6 615",
    airlineName: "JetBlue Airways",
    originCode: "BOS",
    destinationCode: "SFO",
    durationMinutes: 390,
    aircraft: "Airbus A321neo",
    highlight: "Niagara Falls, Great Lakes & Sierra Nevada",
  },
  {
    flightNumber: "LA 533",
    airlineName: "LATAM Airlines",
    originCode: "JFK",
    destinationCode: "SCL",
    durationMinutes: 630,
    aircraft: "Boeing 787-9",
    highlight: "Caribbean Reefs, Andes & Atacama Desert",
  },
  {
    flightNumber: "NZ 1",
    airlineName: "Air New Zealand",
    originCode: "AKL",
    destinationCode: "ZQN",
    durationMinutes: 115,
    aircraft: "Airbus A320neo",
    highlight: "Mount Taranaki, Southern Alps & Milford Sound",
  },
  {
    flightNumber: "AI 213",
    airlineName: "Air India",
    originCode: "DEL",
    destinationCode: "KTM",
    durationMinutes: 105,
    aircraft: "Airbus A320neo",
    highlight: "Gangetic Plain, Annapurna & Mount Everest",
  },
  {
    flightNumber: "FI 615",
    airlineName: "Icelandair",
    originCode: "KEF",
    destinationCode: "JFK",
    durationMinutes: 370,
    aircraft: "Boeing 737 MAX 8",
    highlight: "Vatnajokull Glacier, Southern Greenland & Labrador",
  },
];

const FALLBACK_ROUTES: Array<[string, string, string]> = [
  ["SFO", "JFK", "Boeing 757-200"],
  ["LAX", "ORD", "Boeing 737 MAX 8"],
  ["DEN", "SEA", "Airbus A320"],
  ["LHR", "FCO", "Airbus A320neo"],
  ["CDG", "ATH", "Airbus A321"],
  ["ZRH", "BCN", "Airbus A220-300"],
  ["HND", "SIN", "Boeing 787-9"],
  ["SYD", "AKL", "Boeing 787-9"],
  ["MIA", "LIM", "Boeing 767-300ER"],
  ["CAI", "IST", "Airbus A321neo"],
  ["ORD", "SFO", "Boeing 737-900"],
  ["ATL", "LAX", "Airbus A321neo"],
  ["DFW", "SEA", "Boeing 737-800"],
  ["BOS", "LAX", "Airbus A321"],
];

export interface ResolvedFlight {
  flightNumber: string;
  airlineName: string;
  origin: Airport;
  destination: Airport;
  durationMinutes: number;
  aircraft: string;
  isExactScheduleMatch: boolean;
}

export function normalizeFlightNumber(raw: string): string {
  const cleaned = raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  const match = cleaned.match(/^([A-Z]{2}|[A-Z]\d|\d[A-Z])(\d{1,4})$/);
  if (match) {
    return `${match[1]} ${match[2]}`;
  }
  return raw.trim().toUpperCase();
}

export function resolveFlightByNumber(
  rawInput: string,
  overrideOriginCode?: string,
  overrideDestCode?: string
): ResolvedFlight | null {
  const normalized = normalizeFlightNumber(rawInput);
  if (!normalized) return null;

  const exact = CURATED_FLIGHTS.find(
    (f) => f.flightNumber.replace(/\s+/g, "") === normalized.replace(/\s+/g, "")
  );

  if (exact && !overrideOriginCode && !overrideDestCode) {
    const origin = AIRPORT_MAP[exact.originCode];
    const destination = AIRPORT_MAP[exact.destinationCode];
    if (origin && destination) {
      return {
        flightNumber: exact.flightNumber,
        airlineName: exact.airlineName,
        origin,
        destination,
        durationMinutes: exact.durationMinutes,
        aircraft: exact.aircraft,
        isExactScheduleMatch: true,
      };
    }
  }

  const prefix = normalized.split(" ")[0]?.slice(0, 2) ?? "WS";
  const airlineName =
    exact?.airlineName ?? AIRLINES[prefix] ?? `${prefix} Airlines`;

  let origin: Airport | undefined = overrideOriginCode
    ? AIRPORT_MAP[overrideOriginCode.toUpperCase()]
    : exact
    ? AIRPORT_MAP[exact.originCode]
    : undefined;

  let destination: Airport | undefined = overrideDestCode
    ? AIRPORT_MAP[overrideDestCode.toUpperCase()]
    : exact
    ? AIRPORT_MAP[exact.destinationCode]
    : undefined;

  let aircraft = exact?.aircraft ?? "Boeing 787-9 Dreamliner";

  if (!origin || !destination || origin.code === destination.code) {
    // Deterministic route selection based on flight number hash
    let hash = 0;
    for (let i = 0; i < normalized.length; i++) {
      hash = (hash * 31 + normalized.charCodeAt(i)) >>> 0;
    }
    const [oCode, dCode, ac] = FALLBACK_ROUTES[hash % FALLBACK_ROUTES.length];
    origin = origin ?? AIRPORT_MAP[oCode];
    destination =
      destination && destination.code !== origin.code
        ? destination
        : AIRPORT_MAP[dCode === origin.code ? "JFK" : dCode];
    aircraft = ac;
  }

  // Estimate duration from great-circle distance (~820 km/h + 35 min climb/descent)
  const rad = Math.PI / 180;
  const dLat = (destination.lat - origin.lat) * rad;
  const dLng = (destination.lng - origin.lng) * rad;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(origin.lat * rad) *
      Math.cos(destination.lat * rad) *
      Math.sin(dLng / 2) ** 2;
  const distKm = 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const durationMinutes =
    exact && !overrideOriginCode && !overrideDestCode
      ? exact.durationMinutes
      : Math.max(45, Math.round((distKm / 820) * 60 + 35));

  return {
    flightNumber: normalized,
    airlineName,
    origin,
    destination,
    durationMinutes,
    aircraft,
    isExactScheduleMatch: Boolean(exact && !overrideOriginCode && !overrideDestCode),
  };
}
