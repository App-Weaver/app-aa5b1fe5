export interface Airport {
  code: string;
  name: string;
  city: string;
  country: string;
  lat: number;
  lng: number;
  ianaTimezone: string;
}

export const AIRPORTS: Airport[] = [
  // North America
  { code: "JFK", name: "John F. Kennedy Intl", city: "New York", country: "USA", lat: 40.6413, lng: -73.7781, ianaTimezone: "America/New_York" },
  { code: "EWR", name: "Newark Liberty Intl", city: "Newark", country: "USA", lat: 40.6895, lng: -74.1745, ianaTimezone: "America/New_York" },
  { code: "LGA", name: "LaGuardia", city: "New York", country: "USA", lat: 40.7769, lng: -73.874, ianaTimezone: "America/New_York" },
  { code: "LAX", name: "Los Angeles Intl", city: "Los Angeles", country: "USA", lat: 33.9416, lng: -118.4085, ianaTimezone: "America/Los_Angeles" },
  { code: "SFO", name: "San Francisco Intl", city: "San Francisco", country: "USA", lat: 37.6213, lng: -122.379, ianaTimezone: "America/Los_Angeles" },
  { code: "ORD", name: "O'Hare Intl", city: "Chicago", country: "USA", lat: 41.9742, lng: -87.9073, ianaTimezone: "America/Chicago" },
  { code: "DEN", name: "Denver Intl", city: "Denver", country: "USA", lat: 39.8561, lng: -104.6737, ianaTimezone: "America/Denver" },
  { code: "SEA", name: "Seattle-Tacoma Intl", city: "Seattle", country: "USA", lat: 47.4502, lng: -122.3088, ianaTimezone: "America/Los_Angeles" },
  { code: "ATL", name: "Hartsfield-Jackson", city: "Atlanta", country: "USA", lat: 33.6407, lng: -84.4277, ianaTimezone: "America/New_York" },
  { code: "DFW", name: "Dallas/Fort Worth Intl", city: "Dallas", country: "USA", lat: 32.8998, lng: -97.0403, ianaTimezone: "America/Chicago" },
  { code: "MIA", name: "Miami Intl", city: "Miami", country: "USA", lat: 25.7959, lng: -80.287, ianaTimezone: "America/New_York" },
  { code: "MCO", name: "Orlando Intl", city: "Orlando", country: "USA", lat: 28.4312, lng: -81.3081, ianaTimezone: "America/New_York" },
  { code: "DTW", name: "Detroit Metropolitan", city: "Detroit", country: "USA", lat: 42.2162, lng: -83.3554, ianaTimezone: "America/Detroit" },
  { code: "IND", name: "Indianapolis Intl", city: "Indianapolis", country: "USA", lat: 39.7173, lng: -86.2944, ianaTimezone: "America/Indiana/Indianapolis" },
  { code: "BOS", name: "Logan Intl", city: "Boston", country: "USA", lat: 42.3656, lng: -71.0096, ianaTimezone: "America/New_York" },
  { code: "IAD", name: "Washington Dulles Intl", city: "Washington", country: "USA", lat: 38.9531, lng: -77.4565, ianaTimezone: "America/New_York" },
  { code: "LAS", name: "Harry Reid Intl", city: "Las Vegas", country: "USA", lat: 36.084, lng: -115.1537, ianaTimezone: "America/Los_Angeles" },
  { code: "PHX", name: "Phoenix Sky Harbor", city: "Phoenix", country: "USA", lat: 33.4373, lng: -112.0078, ianaTimezone: "America/Phoenix" },
  { code: "SLC", name: "Salt Lake City Intl", city: "Salt Lake City", country: "USA", lat: 40.7899, lng: -111.9791, ianaTimezone: "America/Denver" },
  { code: "MSP", name: "Minneapolis-Saint Paul", city: "Minneapolis", country: "USA", lat: 44.8848, lng: -93.2223, ianaTimezone: "America/Chicago" },
  { code: "IAH", name: "George Bush Intercontinental", city: "Houston", country: "USA", lat: 29.9902, lng: -95.3368, ianaTimezone: "America/Chicago" },
  { code: "HNL", name: "Daniel K. Inouye Intl", city: "Honolulu", country: "USA", lat: 21.3187, lng: -157.9225, ianaTimezone: "Pacific/Honolulu" },
  { code: "ANC", name: "Ted Stevens Anchorage", city: "Anchorage", country: "USA", lat: 61.1743, lng: -149.9963, ianaTimezone: "America/Anchorage" },
  { code: "YYZ", name: "Toronto Pearson Intl", city: "Toronto", country: "Canada", lat: 43.6777, lng: -79.6248, ianaTimezone: "America/Toronto" },
  { code: "YVR", name: "Vancouver Intl", city: "Vancouver", country: "Canada", lat: 49.1967, lng: -123.1815, ianaTimezone: "America/Vancouver" },
  { code: "YUL", name: "Montreal-Trudeau Intl", city: "Montreal", country: "Canada", lat: 45.4706, lng: -73.7408, ianaTimezone: "America/Toronto" },
  { code: "MEX", name: "Mexico City Intl", city: "Mexico City", country: "Mexico", lat: 19.4363, lng: -99.0721, ianaTimezone: "America/Mexico_City" },
  { code: "CUN", name: "Cancun Intl", city: "Cancun", country: "Mexico", lat: 21.0365, lng: -86.8771, ianaTimezone: "America/Cancun" },

  // Europe
  { code: "LHR", name: "London Heathrow", city: "London", country: "UK", lat: 51.47, lng: -0.4543, ianaTimezone: "Europe/London" },
  { code: "CDG", name: "Paris Charles de Gaulle", city: "Paris", country: "France", lat: 49.0097, lng: 2.5479, ianaTimezone: "Europe/Paris" },
  { code: "FRA", name: "Frankfurt Airport", city: "Frankfurt", country: "Germany", lat: 50.0379, lng: 8.5622, ianaTimezone: "Europe/Berlin" },
  { code: "AMS", name: "Amsterdam Schiphol", city: "Amsterdam", country: "Netherlands", lat: 52.3105, lng: 4.7683, ianaTimezone: "Europe/Amsterdam" },
  { code: "ZRH", name: "Zurich Airport", city: "Zurich", country: "Switzerland", lat: 47.4647, lng: 8.5492, ianaTimezone: "Europe/Zurich" },
  { code: "MUC", name: "Munich Airport", city: "Munich", country: "Germany", lat: 48.3537, lng: 11.775, ianaTimezone: "Europe/Berlin" },
  { code: "MAD", name: "Madrid-Barajas", city: "Madrid", country: "Spain", lat: 40.4983, lng: -3.5676, ianaTimezone: "Europe/Madrid" },
  { code: "BCN", name: "Barcelona-El Prat", city: "Barcelona", country: "Spain", lat: 41.2974, lng: 2.0833, ianaTimezone: "Europe/Madrid" },
  { code: "FCO", name: "Rome Fiumicino", city: "Rome", country: "Italy", lat: 41.8003, lng: 12.2389, ianaTimezone: "Europe/Rome" },
  { code: "MXP", name: "Milan Malpensa", city: "Milan", country: "Italy", lat: 45.63, lng: 8.7255, ianaTimezone: "Europe/Rome" },
  { code: "IST", name: "Istanbul Airport", city: "Istanbul", country: "Turkey", lat: 41.2753, lng: 28.7519, ianaTimezone: "Europe/Istanbul" },
  { code: "ATH", name: "Athens Intl", city: "Athens", country: "Greece", lat: 37.9364, lng: 23.9445, ianaTimezone: "Europe/Athens" },
  { code: "LIS", name: "Lisbon Humberto Delgado", city: "Lisbon", country: "Portugal", lat: 38.7756, lng: -9.1354, ianaTimezone: "Europe/Lisbon" },
  { code: "DUB", name: "Dublin Airport", city: "Dublin", country: "Ireland", lat: 53.4264, lng: -6.2499, ianaTimezone: "Europe/Dublin" },
  { code: "KEF", name: "Keflavik Intl", city: "Reykjavik", country: "Iceland", lat: 63.985, lng: -22.6056, ianaTimezone: "Atlantic/Reykjavik" },
  { code: "OSL", name: "Oslo Gardermoen", city: "Oslo", country: "Norway", lat: 60.1976, lng: 11.1004, ianaTimezone: "Europe/Oslo" },
  { code: "ARN", name: "Stockholm Arlanda", city: "Stockholm", country: "Sweden", lat: 59.6519, lng: 17.9186, ianaTimezone: "Europe/Stockholm" },
  { code: "CPH", name: "Copenhagen Airport", city: "Copenhagen", country: "Denmark", lat: 55.618, lng: 12.6508, ianaTimezone: "Europe/Copenhagen" },
  { code: "VIE", name: "Vienna Intl", city: "Vienna", country: "Austria", lat: 48.1103, lng: 16.5697, ianaTimezone: "Europe/Vienna" },

  // Asia & Middle East
  { code: "HND", name: "Tokyo Haneda", city: "Tokyo", country: "Japan", lat: 35.5494, lng: 139.7798, ianaTimezone: "Asia/Tokyo" },
  { code: "NRT", name: "Tokyo Narita", city: "Tokyo", country: "Japan", lat: 35.772, lng: 140.3929, ianaTimezone: "Asia/Tokyo" },
  { code: "KIX", name: "Kansai Intl", city: "Osaka", country: "Japan", lat: 34.4347, lng: 135.244, ianaTimezone: "Asia/Tokyo" },
  { code: "ICN", name: "Incheon Intl", city: "Seoul", country: "South Korea", lat: 37.4602, lng: 126.4407, ianaTimezone: "Asia/Seoul" },
  { code: "SIN", name: "Singapore Changi", city: "Singapore", country: "Singapore", lat: 1.3644, lng: 103.9915, ianaTimezone: "Asia/Singapore" },
  { code: "HKG", name: "Hong Kong Intl", city: "Hong Kong", country: "China", lat: 22.308, lng: 113.9185, ianaTimezone: "Asia/Hong_Kong" },
  { code: "PEK", name: "Beijing Capital", city: "Beijing", country: "China", lat: 40.0799, lng: 116.6031, ianaTimezone: "Asia/Shanghai" },
  { code: "PVG", name: "Shanghai Pudong", city: "Shanghai", country: "China", lat: 31.1443, lng: 121.8083, ianaTimezone: "Asia/Shanghai" },
  { code: "BKK", name: "Suvarnabhumi", city: "Bangkok", country: "Thailand", lat: 13.69, lng: 100.7501, ianaTimezone: "Asia/Bangkok" },
  { code: "DEL", name: "Indira Gandhi Intl", city: "New Delhi", country: "India", lat: 28.5562, lng: 77.1, ianaTimezone: "Asia/Kolkata" },
  { code: "BOM", name: "Chhatrapati Shivaji", city: "Mumbai", country: "India", lat: 19.0896, lng: 72.8656, ianaTimezone: "Asia/Kolkata" },
  { code: "KTM", name: "Tribhuvan Intl", city: "Kathmandu", country: "Nepal", lat: 27.6966, lng: 85.3591, ianaTimezone: "Asia/Kathmandu" },
  { code: "DXB", name: "Dubai Intl", city: "Dubai", country: "UAE", lat: 25.2532, lng: 55.3657, ianaTimezone: "Asia/Dubai" },
  { code: "DOH", name: "Hamad Intl", city: "Doha", country: "Qatar", lat: 25.2731, lng: 51.6081, ianaTimezone: "Asia/Qatar" },

  // Oceania, Africa, South America
  { code: "SYD", name: "Sydney Kingsford Smith", city: "Sydney", country: "Australia", lat: -33.9399, lng: 151.1753, ianaTimezone: "Australia/Sydney" },
  { code: "MEL", name: "Melbourne Airport", city: "Melbourne", country: "Australia", lat: -37.669, lng: 144.841, ianaTimezone: "Australia/Melbourne" },
  { code: "AKL", name: "Auckland Airport", city: "Auckland", country: "New Zealand", lat: -37.0082, lng: 174.785, ianaTimezone: "Pacific/Auckland" },
  { code: "ZQN", name: "Queenstown Airport", city: "Queenstown", country: "New Zealand", lat: -45.0211, lng: 168.7392, ianaTimezone: "Pacific/Auckland" },
  { code: "CAI", name: "Cairo Intl", city: "Cairo", country: "Egypt", lat: 30.1219, lng: 31.4056, ianaTimezone: "Africa/Cairo" },
  { code: "CPT", name: "Cape Town Intl", city: "Cape Town", country: "South Africa", lat: -33.9715, lng: 18.6021, ianaTimezone: "Africa/Johannesburg" },
  { code: "JNB", name: "O. R. Tambo Intl", city: "Johannesburg", country: "South Africa", lat: -26.1367, lng: 28.2411, ianaTimezone: "Africa/Johannesburg" },
  { code: "NBO", name: "Jomo Kenyatta Intl", city: "Nairobi", country: "Kenya", lat: -1.3192, lng: 36.9278, ianaTimezone: "Africa/Nairobi" },
  { code: "GRU", name: "Sao Paulo Guarulhos", city: "Sao Paulo", country: "Brazil", lat: -23.4356, lng: -46.4731, ianaTimezone: "America/Sao_Paulo" },
  { code: "GIG", name: "Rio de Janeiro Galeao", city: "Rio de Janeiro", country: "Brazil", lat: -22.8099, lng: -43.2506, ianaTimezone: "America/Sao_Paulo" },
  { code: "EZE", name: "Ministro Pistarini", city: "Buenos Aires", country: "Argentina", lat: -34.8222, lng: -58.5358, ianaTimezone: "America/Argentina/Buenos_Aires" },
  { code: "SCL", name: "Arturo Merino Benitez", city: "Santiago", country: "Chile", lat: -33.393, lng: -70.7858, ianaTimezone: "America/Santiago" },
  { code: "LIM", name: "Jorge Chavez Intl", city: "Lima", country: "Peru", lat: -12.0219, lng: -77.1143, ianaTimezone: "America/Lima" },
  { code: "BOG", name: "El Dorado Intl", city: "Bogota", country: "Colombia", lat: 4.7016, lng: -74.1469, ianaTimezone: "America/Bogota" },
];

export const AIRPORT_MAP: Record<string, Airport> = Object.fromEntries(
  AIRPORTS.map((a) => [a.code, a])
);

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
    flightNumber: "DL 405",
    airlineName: "Delta Air Lines",
    originCode: "JFK",
    destinationCode: "LAX",
    durationMinutes: 365,
    aircraft: "Boeing 767-400ER",
    highlight: "Rocky Mountains, Colorado Plateau & Grand Canyon",
  },
  {
    flightNumber: "F9 2345",
    airlineName: "Frontier Airlines",
    originCode: "DEN",
    destinationCode: "SFO",
    durationMinutes: 165,
    aircraft: "Airbus A321neo",
    highlight: "Colorado Rockies, Great Salt Lake & Lake Tahoe",
  },
  {
    flightNumber: "WN 1420",
    airlineName: "Southwest Airlines",
    originCode: "DEN",
    destinationCode: "LAS",
    durationMinutes: 115,
    aircraft: "Boeing 737 MAX 8",
    highlight: "Multi-leg route (DEN→LAS & LAS→SFO)",
  },
  {
    flightNumber: "UA 8812",
    airlineName: "United Airlines",
    originCode: "FRA",
    destinationCode: "JFK",
    durationMinutes: 515,
    aircraft: "Boeing 747-8",
    highlight: "Codeshare operated by Lufthansa LH 400",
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
    flightNumber: "JL 5",
    airlineName: "Japan Airlines",
    originCode: "JFK",
    destinationCode: "HND",
    durationMinutes: 855,
    aircraft: "Airbus A350-1000",
    highlight: "Hudson Bay, Denali & Mount Fuji",
  },
];
