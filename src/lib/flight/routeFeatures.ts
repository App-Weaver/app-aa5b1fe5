import {
  haversineDistanceKm,
  initialBearing,
  type FlightPathPoint,
  type WindowSide,
} from "./geodesic";

export type MapFeatureKind = "city" | "water";

export interface GeographicFeature {
  id: string;
  name: string;
  region: string;
  kind: MapFeatureKind;
  lat: number;
  lng: number;
  /** Extra capture radius in km for large water bodies (oceans, seas, Great Lakes). */
  extentKm?: number;
}

export interface RouteMapFeature {
  feature: GeographicFeature;
  progress: number;
  etaMinutes: number;
  crossTrackKm: number;
  side: WindowSide | "below";
}

export const ROUTE_CITIES: GeographicFeature[] = [
  // United States — Northeast & Mid-Atlantic
  { id: "city-nyc", name: "New York City", region: "NY, USA", kind: "city", lat: 40.7128, lng: -74.006 },
  { id: "city-boston", name: "Boston", region: "MA, USA", kind: "city", lat: 42.3601, lng: -71.0589 },
  { id: "city-philadelphia", name: "Philadelphia", region: "PA, USA", kind: "city", lat: 39.9526, lng: -75.1652 },
  { id: "city-dc", name: "Washington, D.C.", region: "DC, USA", kind: "city", lat: 38.9072, lng: -77.0369 },
  { id: "city-baltimore", name: "Baltimore", region: "MD, USA", kind: "city", lat: 39.2904, lng: -76.6122 },
  { id: "city-pittsburgh", name: "Pittsburgh", region: "PA, USA", kind: "city", lat: 40.4406, lng: -79.9959 },
  { id: "city-buffalo", name: "Buffalo", region: "NY, USA", kind: "city", lat: 42.8864, lng: -78.8784 },
  { id: "city-rochester", name: "Rochester", region: "NY, USA", kind: "city", lat: 43.1566, lng: -77.6088 },
  { id: "city-albany", name: "Albany", region: "NY, USA", kind: "city", lat: 42.6526, lng: -73.7562 },
  { id: "city-hartford", name: "Hartford", region: "CT, USA", kind: "city", lat: 41.7658, lng: -72.6734 },
  { id: "city-providence", name: "Providence", region: "RI, USA", kind: "city", lat: 41.824, lng: -71.4128 },
  { id: "city-portland-me", name: "Portland", region: "ME, USA", kind: "city", lat: 43.6591, lng: -70.2568 },
  { id: "city-richmond", name: "Richmond", region: "VA, USA", kind: "city", lat: 37.5407, lng: -77.436 },
  { id: "city-norfolk", name: "Norfolk", region: "VA, USA", kind: "city", lat: 36.8508, lng: -76.2859 },

  // United States — Midwest
  { id: "city-chicago", name: "Chicago", region: "IL, USA", kind: "city", lat: 41.8781, lng: -87.6298 },
  { id: "city-indianapolis", name: "Indianapolis", region: "IN, USA", kind: "city", lat: 39.7684, lng: -86.1581 },
  { id: "city-detroit", name: "Detroit", region: "MI, USA", kind: "city", lat: 42.3314, lng: -83.0458 },
  { id: "city-columbus", name: "Columbus", region: "OH, USA", kind: "city", lat: 39.9612, lng: -82.9988 },
  { id: "city-cleveland", name: "Cleveland", region: "OH, USA", kind: "city", lat: 41.4993, lng: -81.6944 },
  { id: "city-cincinnati", name: "Cincinnati", region: "OH, USA", kind: "city", lat: 39.1031, lng: -84.512 },
  { id: "city-milwaukee", name: "Milwaukee", region: "WI, USA", kind: "city", lat: 43.0389, lng: -87.9065 },
  { id: "city-madison", name: "Madison", region: "WI, USA", kind: "city", lat: 43.0731, lng: -89.4012 },
  { id: "city-minneapolis", name: "Minneapolis", region: "MN, USA", kind: "city", lat: 44.9778, lng: -93.265 },
  { id: "city-duluth", name: "Duluth", region: "MN, USA", kind: "city", lat: 46.7867, lng: -92.1005 },
  { id: "city-st-louis", name: "St. Louis", region: "MO, USA", kind: "city", lat: 38.627, lng: -90.1994 },
  { id: "city-kansas-city", name: "Kansas City", region: "MO, USA", kind: "city", lat: 39.0997, lng: -94.5786 },
  { id: "city-des-moines", name: "Des Moines", region: "IA, USA", kind: "city", lat: 41.5868, lng: -93.625 },
  { id: "city-omaha", name: "Omaha", region: "NE, USA", kind: "city", lat: 41.2565, lng: -95.9345 },
  { id: "city-wichita", name: "Wichita", region: "KS, USA", kind: "city", lat: 37.6872, lng: -97.3301 },
  { id: "city-sioux-falls", name: "Sioux Falls", region: "SD, USA", kind: "city", lat: 43.546, lng: -96.7313 },
  { id: "city-fargo", name: "Fargo", region: "ND, USA", kind: "city", lat: 46.8772, lng: -96.7898 },
  { id: "city-grand-rapids", name: "Grand Rapids", region: "MI, USA", kind: "city", lat: 42.9634, lng: -85.6681 },
  { id: "city-fort-wayne", name: "Fort Wayne", region: "IN, USA", kind: "city", lat: 41.0793, lng: -85.1394 },
  { id: "city-louisville", name: "Louisville", region: "KY, USA", kind: "city", lat: 38.2527, lng: -85.7585 },
  { id: "city-lexington", name: "Lexington", region: "KY, USA", kind: "city", lat: 38.0406, lng: -84.5037 },

  // United States — South & Southwest
  { id: "city-atlanta", name: "Atlanta", region: "GA, USA", kind: "city", lat: 33.749, lng: -84.388 },
  { id: "city-charlotte", name: "Charlotte", region: "NC, USA", kind: "city", lat: 35.2271, lng: -80.8431 },
  { id: "city-raleigh", name: "Raleigh", region: "NC, USA", kind: "city", lat: 35.7796, lng: -78.6382 },
  { id: "city-charleston", name: "Charleston", region: "SC, USA", kind: "city", lat: 32.7765, lng: -79.9311 },
  { id: "city-savannah", name: "Savannah", region: "GA, USA", kind: "city", lat: 32.0809, lng: -81.0912 },
  { id: "city-jacksonville", name: "Jacksonville", region: "FL, USA", kind: "city", lat: 30.3322, lng: -81.6557 },
  { id: "city-orlando", name: "Orlando", region: "FL, USA", kind: "city", lat: 28.5383, lng: -81.3792 },
  { id: "city-tampa", name: "Tampa", region: "FL, USA", kind: "city", lat: 27.9506, lng: -82.4572 },
  { id: "city-miami", name: "Miami", region: "FL, USA", kind: "city", lat: 25.7617, lng: -80.1918 },
  { id: "city-fort-myers", name: "Fort Myers", region: "FL, USA", kind: "city", lat: 26.6406, lng: -81.8723 },
  { id: "city-nashville", name: "Nashville", region: "TN, USA", kind: "city", lat: 36.1627, lng: -86.7816 },
  { id: "city-memphis", name: "Memphis", region: "TN, USA", kind: "city", lat: 35.1495, lng: -90.049 },
  { id: "city-knoxville", name: "Knoxville", region: "TN, USA", kind: "city", lat: 35.9606, lng: -83.9207 },
  { id: "city-birmingham", name: "Birmingham", region: "AL, USA", kind: "city", lat: 33.5186, lng: -86.8104 },
  { id: "city-new-orleans", name: "New Orleans", region: "LA, USA", kind: "city", lat: 29.9511, lng: -90.0715 },
  { id: "city-little-rock", name: "Little Rock", region: "AR, USA", kind: "city", lat: 34.7465, lng: -92.2896 },
  { id: "city-dallas", name: "Dallas", region: "TX, USA", kind: "city", lat: 32.7767, lng: -96.797 },
  { id: "city-houston", name: "Houston", region: "TX, USA", kind: "city", lat: 29.7604, lng: -95.3698 },
  { id: "city-austin", name: "Austin", region: "TX, USA", kind: "city", lat: 30.2672, lng: -97.7431 },
  { id: "city-san-antonio", name: "San Antonio", region: "TX, USA", kind: "city", lat: 29.4241, lng: -98.4936 },
  { id: "city-el-paso", name: "El Paso", region: "TX, USA", kind: "city", lat: 31.7619, lng: -106.485 },
  { id: "city-okc", name: "Oklahoma City", region: "OK, USA", kind: "city", lat: 35.4676, lng: -97.5164 },
  { id: "city-tulsa", name: "Tulsa", region: "OK, USA", kind: "city", lat: 36.154, lng: -95.9928 },
  { id: "city-albuquerque", name: "Albuquerque", region: "NM, USA", kind: "city", lat: 35.0844, lng: -106.6504 },
  { id: "city-phoenix", name: "Phoenix", region: "AZ, USA", kind: "city", lat: 33.4484, lng: -112.074 },
  { id: "city-tucson", name: "Tucson", region: "AZ, USA", kind: "city", lat: 32.2226, lng: -110.9747 },

  // United States — Mountain & West Coast
  { id: "city-denver", name: "Denver", region: "CO, USA", kind: "city", lat: 39.7392, lng: -104.9903 },
  { id: "city-colorado-springs", name: "Colorado Springs", region: "CO, USA", kind: "city", lat: 38.8339, lng: -104.8214 },
  { id: "city-slc", name: "Salt Lake City", region: "UT, USA", kind: "city", lat: 40.7608, lng: -111.891 },
  { id: "city-las-vegas", name: "Las Vegas", region: "NV, USA", kind: "city", lat: 36.1699, lng: -115.1398 },
  { id: "city-reno", name: "Reno", region: "NV, USA", kind: "city", lat: 39.5296, lng: -119.8138 },
  { id: "city-boise", name: "Boise", region: "ID, USA", kind: "city", lat: 43.615, lng: -116.2023 },
  { id: "city-billings", name: "Billings", region: "MT, USA", kind: "city", lat: 45.7833, lng: -108.5007 },
  { id: "city-spokane", name: "Spokane", region: "WA, USA", kind: "city", lat: 47.6588, lng: -117.426 },
  { id: "city-seattle", name: "Seattle", region: "WA, USA", kind: "city", lat: 47.6062, lng: -122.3321 },
  { id: "city-portland-or", name: "Portland", region: "OR, USA", kind: "city", lat: 45.5152, lng: -122.6784 },
  { id: "city-sf", name: "San Francisco", region: "CA, USA", kind: "city", lat: 37.7749, lng: -122.4194 },
  { id: "city-sacramento", name: "Sacramento", region: "CA, USA", kind: "city", lat: 38.5816, lng: -121.4944 },
  { id: "city-san-jose", name: "San Jose", region: "CA, USA", kind: "city", lat: 37.3382, lng: -121.8863 },
  { id: "city-fresno", name: "Fresno", region: "CA, USA", kind: "city", lat: 36.7378, lng: -119.7871 },
  { id: "city-la", name: "Los Angeles", region: "CA, USA", kind: "city", lat: 34.0522, lng: -118.2437 },
  { id: "city-san-diego", name: "San Diego", region: "CA, USA", kind: "city", lat: 32.7157, lng: -117.1611 },
  { id: "city-anchorage", name: "Anchorage", region: "AK, USA", kind: "city", lat: 61.2181, lng: -149.9003 },
  { id: "city-juneau", name: "Juneau", region: "AK, USA", kind: "city", lat: 58.3019, lng: -134.4197 },
  { id: "city-honolulu", name: "Honolulu", region: "HI, USA", kind: "city", lat: 21.3069, lng: -157.8583 },

  // Canada & Mexico
  { id: "city-toronto", name: "Toronto", region: "ON, Canada", kind: "city", lat: 43.6532, lng: -79.3832 },
  { id: "city-montreal", name: "Montreal", region: "QC, Canada", kind: "city", lat: 45.5017, lng: -73.5673 },
  { id: "city-ottawa", name: "Ottawa", region: "ON, Canada", kind: "city", lat: 45.4215, lng: -75.6972 },
  { id: "city-quebec", name: "Quebec City", region: "QC, Canada", kind: "city", lat: 46.8139, lng: -71.208 },
  { id: "city-halifax", name: "Halifax", region: "NS, Canada", kind: "city", lat: 44.6488, lng: -63.5752 },
  { id: "city-st-johns", name: "St. John's", region: "NL, Canada", kind: "city", lat: 47.5615, lng: -52.7126 },
  { id: "city-winnipeg", name: "Winnipeg", region: "MB, Canada", kind: "city", lat: 49.8951, lng: -97.1384 },
  { id: "city-calgary", name: "Calgary", region: "AB, Canada", kind: "city", lat: 51.0447, lng: -114.0719 },
  { id: "city-edmonton", name: "Edmonton", region: "AB, Canada", kind: "city", lat: 53.5461, lng: -113.4938 },
  { id: "city-vancouver", name: "Vancouver", region: "BC, Canada", kind: "city", lat: 49.2827, lng: -123.1207 },
  { id: "city-mexico-city", name: "Mexico City", region: "Mexico", kind: "city", lat: 19.4326, lng: -99.1332 },
  { id: "city-monterrey", name: "Monterrey", region: "Mexico", kind: "city", lat: 25.6866, lng: -100.3161 },
  { id: "city-guadalajara", name: "Guadalajara", region: "Mexico", kind: "city", lat: 20.6597, lng: -103.3496 },
  { id: "city-cancun", name: "Cancun", region: "Mexico", kind: "city", lat: 21.1619, lng: -86.8515 },

  // Europe
  { id: "city-london", name: "London", region: "United Kingdom", kind: "city", lat: 51.5072, lng: -0.1276 },
  { id: "city-manchester", name: "Manchester", region: "United Kingdom", kind: "city", lat: 53.4808, lng: -2.2426 },
  { id: "city-edinburgh", name: "Edinburgh", region: "United Kingdom", kind: "city", lat: 55.9533, lng: -3.1883 },
  { id: "city-dublin", name: "Dublin", region: "Ireland", kind: "city", lat: 53.3498, lng: -6.2603 },
  { id: "city-reykjavik", name: "Reykjavik", region: "Iceland", kind: "city", lat: 64.1466, lng: -21.9426 },
  { id: "city-paris", name: "Paris", region: "France", kind: "city", lat: 48.8566, lng: 2.3522 },
  { id: "city-lyon", name: "Lyon", region: "France", kind: "city", lat: 45.764, lng: 4.8357 },
  { id: "city-marseille", name: "Marseille", region: "France", kind: "city", lat: 43.2965, lng: 5.3698 },
  { id: "city-amsterdam", name: "Amsterdam", region: "Netherlands", kind: "city", lat: 52.3676, lng: 4.9041 },
  { id: "city-brussels", name: "Brussels", region: "Belgium", kind: "city", lat: 50.8503, lng: 4.3517 },
  { id: "city-frankfurt", name: "Frankfurt", region: "Germany", kind: "city", lat: 50.1109, lng: 8.6821 },
  { id: "city-munich", name: "Munich", region: "Germany", kind: "city", lat: 48.1351, lng: 11.582 },
  { id: "city-berlin", name: "Berlin", region: "Germany", kind: "city", lat: 52.52, lng: 13.405 },
  { id: "city-hamburg", name: "Hamburg", region: "Germany", kind: "city", lat: 53.5511, lng: 9.9937 },
  { id: "city-zurich", name: "Zurich", region: "Switzerland", kind: "city", lat: 47.3769, lng: 8.5417 },
  { id: "city-geneva", name: "Geneva", region: "Switzerland", kind: "city", lat: 46.2044, lng: 6.1432 },
  { id: "city-milan", name: "Milan", region: "Italy", kind: "city", lat: 45.4642, lng: 9.19 },
  { id: "city-venice", name: "Venice", region: "Italy", kind: "city", lat: 45.4408, lng: 12.3155 },
  { id: "city-rome", name: "Rome", region: "Italy", kind: "city", lat: 41.9028, lng: 12.4964 },
  { id: "city-madrid", name: "Madrid", region: "Spain", kind: "city", lat: 40.4168, lng: -3.7038 },
  { id: "city-barcelona", name: "Barcelona", region: "Spain", kind: "city", lat: 41.3874, lng: 2.1686 },
  { id: "city-lisbon", name: "Lisbon", region: "Portugal", kind: "city", lat: 38.7223, lng: -9.1393 },
  { id: "city-oslo", name: "Oslo", region: "Norway", kind: "city", lat: 59.9139, lng: 10.7522 },
  { id: "city-stockholm", name: "Stockholm", region: "Sweden", kind: "city", lat: 59.3293, lng: 18.0686 },
  { id: "city-copenhagen", name: "Copenhagen", region: "Denmark", kind: "city", lat: 55.6761, lng: 12.5683 },
  { id: "city-vienna", name: "Vienna", region: "Austria", kind: "city", lat: 48.2082, lng: 16.3738 },
  { id: "city-prague", name: "Prague", region: "Czechia", kind: "city", lat: 50.0755, lng: 14.4378 },
  { id: "city-warsaw", name: "Warsaw", region: "Poland", kind: "city", lat: 52.2297, lng: 21.0122 },
  { id: "city-athens", name: "Athens", region: "Greece", kind: "city", lat: 37.9838, lng: 23.7275 },
  { id: "city-istanbul", name: "Istanbul", region: "Turkey", kind: "city", lat: 41.0082, lng: 28.9784 },

  // Asia, Middle East, Oceania, Africa, South America
  { id: "city-dubai", name: "Dubai", region: "UAE", kind: "city", lat: 25.2048, lng: 55.2708 },
  { id: "city-doha", name: "Doha", region: "Qatar", kind: "city", lat: 25.2854, lng: 51.531 },
  { id: "city-cairo", name: "Cairo", region: "Egypt", kind: "city", lat: 30.0444, lng: 31.2357 },
  { id: "city-delhi", name: "New Delhi", region: "India", kind: "city", lat: 28.6139, lng: 77.209 },
  { id: "city-mumbai", name: "Mumbai", region: "India", kind: "city", lat: 19.076, lng: 72.8777 },
  { id: "city-kathmandu", name: "Kathmandu", region: "Nepal", kind: "city", lat: 27.7172, lng: 85.324 },
  { id: "city-bangkok", name: "Bangkok", region: "Thailand", kind: "city", lat: 13.7563, lng: 100.5018 },
  { id: "city-singapore", name: "Singapore", region: "Singapore", kind: "city", lat: 1.3521, lng: 103.8198 },
  { id: "city-hong-kong", name: "Hong Kong", region: "China", kind: "city", lat: 22.3193, lng: 114.1694 },
  { id: "city-shanghai", name: "Shanghai", region: "China", kind: "city", lat: 31.2304, lng: 121.4737 },
  { id: "city-beijing", name: "Beijing", region: "China", kind: "city", lat: 39.9042, lng: 116.4074 },
  { id: "city-seoul", name: "Seoul", region: "South Korea", kind: "city", lat: 37.5665, lng: 126.978 },
  { id: "city-tokyo", name: "Tokyo", region: "Japan", kind: "city", lat: 35.6762, lng: 139.6503 },
  { id: "city-osaka", name: "Osaka", region: "Japan", kind: "city", lat: 34.6937, lng: 135.5023 },
  { id: "city-sydney", name: "Sydney", region: "Australia", kind: "city", lat: -33.8688, lng: 151.2093 },
  { id: "city-melbourne", name: "Melbourne", region: "Australia", kind: "city", lat: -37.8136, lng: 144.9631 },
  { id: "city-auckland", name: "Auckland", region: "New Zealand", kind: "city", lat: -36.8485, lng: 174.7633 },
  { id: "city-sao-paulo", name: "Sao Paulo", region: "Brazil", kind: "city", lat: -23.5505, lng: -46.6333 },
  { id: "city-rio", name: "Rio de Janeiro", region: "Brazil", kind: "city", lat: -22.9068, lng: -43.1729 },
  { id: "city-buenos-aires", name: "Buenos Aires", region: "Argentina", kind: "city", lat: -34.6037, lng: -58.3816 },
  { id: "city-santiago", name: "Santiago", region: "Chile", kind: "city", lat: -33.4489, lng: -70.6693 },
  { id: "city-lima", name: "Lima", region: "Peru", kind: "city", lat: -12.0464, lng: -77.0428 },
  { id: "city-bogota", name: "Bogota", region: "Colombia", kind: "city", lat: 4.711, lng: -74.0721 },
];

export const ROUTE_WATER_BODIES: GeographicFeature[] = [
  // North America — Great Lakes & Major Lakes
  { id: "water-lake-superior", name: "Lake Superior", region: "Great Lakes", kind: "water", lat: 47.7, lng: -87.5, extentKm: 240 },
  { id: "water-lake-michigan", name: "Lake Michigan", region: "Great Lakes", kind: "water", lat: 43.8, lng: -87.0, extentKm: 220 },
  { id: "water-lake-huron", name: "Lake Huron", region: "Great Lakes", kind: "water", lat: 44.8, lng: -82.4, extentKm: 200 },
  { id: "water-lake-erie", name: "Lake Erie", region: "Great Lakes", kind: "water", lat: 42.2, lng: -81.2, extentKm: 170 },
  { id: "water-lake-ontario", name: "Lake Ontario", region: "Great Lakes", kind: "water", lat: 43.7, lng: -77.9, extentKm: 150 },
  { id: "water-great-salt-lake", name: "Great Salt Lake", region: "Utah, USA", kind: "water", lat: 41.12, lng: -112.58, extentKm: 90 },
  { id: "water-lake-tahoe", name: "Lake Tahoe", region: "CA / NV, USA", kind: "water", lat: 39.1, lng: -120.03, extentKm: 40 },
  { id: "water-lake-powell", name: "Lake Powell", region: "UT / AZ, USA", kind: "water", lat: 37.07, lng: -111.24, extentKm: 90 },
  { id: "water-lake-mead", name: "Lake Mead", region: "NV / AZ, USA", kind: "water", lat: 36.14, lng: -114.43, extentKm: 70 },
  { id: "water-lake-okeechobee", name: "Lake Okeechobee", region: "Florida, USA", kind: "water", lat: 26.94, lng: -80.8, extentKm: 60 },
  { id: "water-lake-pontchartrain", name: "Lake Pontchartrain", region: "Louisiana, USA", kind: "water", lat: 30.2, lng: -90.12, extentKm: 50 },
  { id: "water-lake-champlain", name: "Lake Champlain", region: "VT / NY, USA", kind: "water", lat: 44.53, lng: -73.32, extentKm: 60 },
  { id: "water-lake-ozarks", name: "Lake of the Ozarks", region: "Missouri, USA", kind: "water", lat: 38.15, lng: -92.78, extentKm: 60 },
  { id: "water-kentucky-lake", name: "Kentucky Lake", region: "KY / TN, USA", kind: "water", lat: 36.68, lng: -88.08, extentKm: 60 },
  { id: "water-lake-winnipeg", name: "Lake Winnipeg", region: "Manitoba, Canada", kind: "water", lat: 52.12, lng: -97.25, extentKm: 200 },
  { id: "water-great-slave-lake", name: "Great Slave Lake", region: "NWT, Canada", kind: "water", lat: 61.68, lng: -114.0, extentKm: 220 },
  { id: "water-great-bear-lake", name: "Great Bear Lake", region: "NWT, Canada", kind: "water", lat: 66.0, lng: -121.0, extentKm: 220 },

  // North America — Major Rivers
  { id: "water-mississippi-upper", name: "Mississippi River", region: "Upper Midwest, USA", kind: "water", lat: 40.8, lng: -91.1, extentKm: 90 },
  { id: "water-mississippi-lower", name: "Mississippi River", region: "Lower Valley, USA", kind: "water", lat: 33.4, lng: -91.1, extentKm: 90 },
  { id: "water-ohio-river", name: "Ohio River", region: "Midwest, USA", kind: "water", lat: 38.55, lng: -85.4, extentKm: 80 },
  { id: "water-missouri-river", name: "Missouri River", region: "Great Plains, USA", kind: "water", lat: 40.3, lng: -95.6, extentKm: 90 },
  { id: "water-colorado-river", name: "Colorado River", region: "Southwest, USA", kind: "water", lat: 36.05, lng: -113.2, extentKm: 80 },
  { id: "water-columbia-river", name: "Columbia River", region: "Pacific Northwest, USA", kind: "water", lat: 45.65, lng: -121.1, extentKm: 80 },
  { id: "water-rio-grande", name: "Rio Grande", region: "TX / Mexico", kind: "water", lat: 29.55, lng: -104.4, extentKm: 80 },
  { id: "water-st-lawrence", name: "St. Lawrence River", region: "Quebec, Canada", kind: "water", lat: 47.3, lng: -70.3, extentKm: 100 },

  // North America — Bays, Sounds, Gulfs & Seas
  { id: "water-chesapeake-bay", name: "Chesapeake Bay", region: "MD / VA, USA", kind: "water", lat: 38.3, lng: -76.3, extentKm: 100 },
  { id: "water-long-island-sound", name: "Long Island Sound", region: "NY / CT, USA", kind: "water", lat: 41.1, lng: -72.9, extentKm: 70 },
  { id: "water-sf-bay", name: "San Francisco Bay", region: "California, USA", kind: "water", lat: 37.7, lng: -122.28, extentKm: 55 },
  { id: "water-puget-sound", name: "Puget Sound", region: "Washington, USA", kind: "water", lat: 47.65, lng: -122.45, extentKm: 70 },
  { id: "water-gulf-of-mexico", name: "Gulf of Mexico", region: "North America", kind: "water", lat: 25.5, lng: -90.0, extentKm: 520 },
  { id: "water-gulf-of-california", name: "Gulf of California", region: "Mexico", kind: "water", lat: 27.5, lng: -111.5, extentKm: 200 },
  { id: "water-gulf-st-lawrence", name: "Gulf of St. Lawrence", region: "Eastern Canada", kind: "water", lat: 48.0, lng: -62.0, extentKm: 260 },
  { id: "water-hudson-bay", name: "Hudson Bay", region: "Northern Canada", kind: "water", lat: 60.0, lng: -85.0, extentKm: 480 },
  { id: "water-gulf-of-alaska", name: "Gulf of Alaska", region: "Alaska, USA", kind: "water", lat: 57.5, lng: -144.0, extentKm: 360 },
  { id: "water-caribbean-sea", name: "Caribbean Sea", region: "Americas", kind: "water", lat: 15.5, lng: -75.0, extentKm: 550 },

  // Major Oceans
  { id: "water-north-atlantic", name: "North Atlantic Ocean", region: "Atlantic", kind: "water", lat: 46.5, lng: -38.0, extentKm: 900 },
  { id: "water-west-atlantic", name: "Atlantic Ocean", region: "US East Coast", kind: "water", lat: 35.5, lng: -68.0, extentKm: 650 },
  { id: "water-north-pacific", name: "North Pacific Ocean", region: "Pacific", kind: "water", lat: 40.0, lng: -155.0, extentKm: 950 },
  { id: "water-east-pacific", name: "Pacific Ocean", region: "US West Coast", kind: "water", lat: 34.0, lng: -127.0, extentKm: 600 },
  { id: "water-labrador-sea", name: "Labrador Sea", region: "North Atlantic", kind: "water", lat: 58.0, lng: -54.0, extentKm: 380 },
  { id: "water-davis-strait", name: "Davis Strait", region: "Greenland / Canada", kind: "water", lat: 65.5, lng: -58.0, extentKm: 320 },

  // Europe — Seas, Channels & Lakes
  { id: "water-english-channel", name: "English Channel", region: "UK / France", kind: "water", lat: 50.15, lng: -1.6, extentKm: 130 },
  { id: "water-north-sea", name: "North Sea", region: "Northern Europe", kind: "water", lat: 56.0, lng: 3.5, extentKm: 340 },
  { id: "water-irish-sea", name: "Irish Sea", region: "UK / Ireland", kind: "water", lat: 53.6, lng: -4.8, extentKm: 130 },
  { id: "water-bay-of-biscay", name: "Bay of Biscay", region: "France / Spain", kind: "water", lat: 45.5, lng: -4.5, extentKm: 260 },
  { id: "water-baltic-sea", name: "Baltic Sea", region: "Northern Europe", kind: "water", lat: 58.0, lng: 19.5, extentKm: 320 },
  { id: "water-mediterranean-west", name: "Mediterranean Sea", region: "Southern Europe", kind: "water", lat: 39.5, lng: 6.0, extentKm: 460 },
  { id: "water-adriatic-sea", name: "Adriatic Sea", region: "Italy / Croatia", kind: "water", lat: 43.0, lng: 15.5, extentKm: 180 },
  { id: "water-aegean-sea", name: "Aegean Sea", region: "Greece / Turkey", kind: "water", lat: 38.5, lng: 25.0, extentKm: 200 },
  { id: "water-black-sea", name: "Black Sea", region: "Eastern Europe", kind: "water", lat: 43.4, lng: 34.0, extentKm: 340 },
  { id: "water-lake-geneva", name: "Lake Geneva", region: "Switzerland / France", kind: "water", lat: 46.45, lng: 6.55, extentKm: 50 },
  { id: "water-lake-constance", name: "Lake Constance", region: "Germany / Switzerland", kind: "water", lat: 47.63, lng: 9.38, extentKm: 50 },

  // Middle East, Asia & Oceania
  { id: "water-red-sea", name: "Red Sea", region: "Middle East / Africa", kind: "water", lat: 21.0, lng: 38.5, extentKm: 320 },
  { id: "water-persian-gulf", name: "Persian Gulf", region: "Middle East", kind: "water", lat: 26.8, lng: 51.5, extentKm: 240 },
  { id: "water-arabian-sea", name: "Arabian Sea", region: "Indian Ocean", kind: "water", lat: 16.0, lng: 65.0, extentKm: 550 },
  { id: "water-bay-of-bengal", name: "Bay of Bengal", region: "Indian Ocean", kind: "water", lat: 15.0, lng: 88.0, extentKm: 520 },
  { id: "water-south-china-sea", name: "South China Sea", region: "East Asia", kind: "water", lat: 13.0, lng: 114.0, extentKm: 550 },
  { id: "water-east-china-sea", name: "East China Sea", region: "East Asia", kind: "water", lat: 30.0, lng: 125.5, extentKm: 360 },
  { id: "water-sea-of-japan", name: "Sea of Japan", region: "East Asia", kind: "water", lat: 39.5, lng: 134.5, extentKm: 360 },
  { id: "water-bering-sea", name: "Bering Sea", region: "North Pacific", kind: "water", lat: 58.0, lng: -176.0, extentKm: 500 },
  { id: "water-tasman-sea", name: "Tasman Sea", region: "Australia / NZ", kind: "water", lat: -38.0, lng: 161.0, extentKm: 520 },
];

export const ALL_ROUTE_FEATURES: GeographicFeature[] = [
  ...ROUTE_CITIES,
  ...ROUTE_WATER_BODIES,
];

/**
 * Computes all cities and large bodies of water along the flight path corridor.
 */
export function computeRouteMapFeatures(
  points: FlightPathPoint[],
  maxCrossTrackKm = 185
): RouteMapFeature[] {
  const matches: RouteMapFeature[] = [];

  for (const feat of ALL_ROUTE_FEATURES) {
    let bestDist = Infinity;
    let bestPoint: FlightPathPoint | null = null;

    for (const pt of points) {
      const d = haversineDistanceKm(pt.lat, pt.lng, feat.lat, feat.lng);
      if (d < bestDist) {
        bestDist = d;
        bestPoint = pt;
      }
    }

    const effectiveMaxKm =
      feat.kind === "water"
        ? Math.max(maxCrossTrackKm, (feat.extentKm ?? 80) + 120)
        : maxCrossTrackKm;

    if (!bestPoint || bestDist > effectiveMaxKm) continue;

    const bearingToFeat = initialBearing(
      bestPoint.lat,
      bestPoint.lng,
      feat.lat,
      feat.lng
    );
    const relAngle = ((bearingToFeat - bestPoint.bearing + 540) % 360) - 180;
    const side: WindowSide | "below" =
      bestDist < 22 ? "below" : relAngle >= 0 ? "right" : "left";

    matches.push({
      feature: feat,
      progress: bestPoint.progress,
      etaMinutes: bestPoint.elapsedMin,
      crossTrackKm: Math.round(bestDist),
      side,
    });
  }

  return matches.sort((a, b) => a.progress - b.progress);
}
