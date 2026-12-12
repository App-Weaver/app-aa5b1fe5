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
  /** "major" cities show at all zoom levels; "small" regional cities appear as you zoom in. */
  tier?: "major" | "small";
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

  // Smaller Regional Cities — US Midwest & Great Plains
  { id: "city-bloomington-in", name: "Bloomington", region: "IN, USA", kind: "city", tier: "small", lat: 39.1653, lng: -86.5264 },
  { id: "city-terre-haute", name: "Terre Haute", region: "IN, USA", kind: "city", tier: "small", lat: 39.4667, lng: -87.4139 },
  { id: "city-lafayette-in", name: "Lafayette", region: "IN, USA", kind: "city", tier: "small", lat: 40.4167, lng: -86.8753 },
  { id: "city-south-bend", name: "South Bend", region: "IN, USA", kind: "city", tier: "small", lat: 41.6764, lng: -86.252 },
  { id: "city-evansville", name: "Evansville", region: "IN, USA", kind: "city", tier: "small", lat: 37.9716, lng: -87.5711 },
  { id: "city-muncie", name: "Muncie", region: "IN, USA", kind: "city", tier: "small", lat: 40.1934, lng: -85.3864 },
  { id: "city-champaign", name: "Champaign", region: "IL, USA", kind: "city", tier: "small", lat: 40.1164, lng: -88.2434 },
  { id: "city-peoria", name: "Peoria", region: "IL, USA", kind: "city", tier: "small", lat: 40.6936, lng: -89.589 },
  { id: "city-springfield-il", name: "Springfield", region: "IL, USA", kind: "city", tier: "small", lat: 39.7817, lng: -89.6501 },
  { id: "city-rockford", name: "Rockford", region: "IL, USA", kind: "city", tier: "small", lat: 42.2711, lng: -89.094 },
  { id: "city-bloomington-il", name: "Bloomington-Normal", region: "IL, USA", kind: "city", tier: "small", lat: 40.4842, lng: -88.9937 },
  { id: "city-decatur", name: "Decatur", region: "IL, USA", kind: "city", tier: "small", lat: 39.8403, lng: -88.9548 },
  { id: "city-quincy", name: "Quincy", region: "IL, USA", kind: "city", tier: "small", lat: 39.9356, lng: -91.4099 },
  { id: "city-columbia-mo", name: "Columbia", region: "MO, USA", kind: "city", tier: "small", lat: 38.9517, lng: -92.3341 },
  { id: "city-jefferson-city", name: "Jefferson City", region: "MO, USA", kind: "city", tier: "small", lat: 38.5767, lng: -92.1735 },
  { id: "city-springfield-mo", name: "Springfield", region: "MO, USA", kind: "city", tier: "small", lat: 37.209, lng: -93.2923 },
  { id: "city-joplin", name: "Joplin", region: "MO, USA", kind: "city", tier: "small", lat: 37.0842, lng: -94.5133 },
  { id: "city-st-joseph", name: "St. Joseph", region: "MO, USA", kind: "city", tier: "small", lat: 39.7675, lng: -94.8467 },
  { id: "city-topeka", name: "Topeka", region: "KS, USA", kind: "city", tier: "small", lat: 39.0473, lng: -95.6752 },
  { id: "city-manhattan-ks", name: "Manhattan", region: "KS, USA", kind: "city", tier: "small", lat: 39.1836, lng: -96.5717 },
  { id: "city-salina", name: "Salina", region: "KS, USA", kind: "city", tier: "small", lat: 38.8403, lng: -97.6114 },
  { id: "city-hays", name: "Hays", region: "KS, USA", kind: "city", tier: "small", lat: 38.8792, lng: -99.3268 },
  { id: "city-dodge-city", name: "Dodge City", region: "KS, USA", kind: "city", tier: "small", lat: 37.7528, lng: -100.0171 },
  { id: "city-garden-city", name: "Garden City", region: "KS, USA", kind: "city", tier: "small", lat: 37.9717, lng: -100.8727 },
  { id: "city-goodland", name: "Goodland", region: "KS, USA", kind: "city", tier: "small", lat: 39.3508, lng: -101.7102 },
  { id: "city-lincoln", name: "Lincoln", region: "NE, USA", kind: "city", tier: "small", lat: 40.8136, lng: -96.7026 },
  { id: "city-grand-island", name: "Grand Island", region: "NE, USA", kind: "city", tier: "small", lat: 40.9264, lng: -98.342 },
  { id: "city-north-platte", name: "North Platte", region: "NE, USA", kind: "city", tier: "small", lat: 41.1239, lng: -100.7654 },
  { id: "city-scottsbluff", name: "Scottsbluff", region: "NE, USA", kind: "city", tier: "small", lat: 41.8666, lng: -103.6672 },
  { id: "city-cedar-rapids", name: "Cedar Rapids", region: "IA, USA", kind: "city", tier: "small", lat: 41.9779, lng: -91.6656 },
  { id: "city-davenport", name: "Davenport", region: "IA, USA", kind: "city", tier: "small", lat: 41.5236, lng: -90.5776 },
  { id: "city-iowa-city", name: "Iowa City", region: "IA, USA", kind: "city", tier: "small", lat: 41.6611, lng: -91.5302 },
  { id: "city-sioux-city", name: "Sioux City", region: "IA, USA", kind: "city", tier: "small", lat: 42.4963, lng: -96.4049 },
  { id: "city-dubuque", name: "Dubuque", region: "IA, USA", kind: "city", tier: "small", lat: 42.5006, lng: -90.6646 },
  { id: "city-green-bay", name: "Green Bay", region: "WI, USA", kind: "city", tier: "small", lat: 44.5133, lng: -88.0133 },
  { id: "city-appleton", name: "Appleton", region: "WI, USA", kind: "city", tier: "small", lat: 44.2619, lng: -88.4154 },
  { id: "city-eau-claire", name: "Eau Claire", region: "WI, USA", kind: "city", tier: "small", lat: 44.8113, lng: -91.4985 },
  { id: "city-la-crosse", name: "La Crosse", region: "WI, USA", kind: "city", tier: "small", lat: 43.8014, lng: -91.2396 },
  { id: "city-rochester-mn", name: "Rochester", region: "MN, USA", kind: "city", tier: "small", lat: 44.0121, lng: -92.4802 },
  { id: "city-st-cloud", name: "St. Cloud", region: "MN, USA", kind: "city", tier: "small", lat: 45.5579, lng: -94.1632 },
  { id: "city-rapid-city", name: "Rapid City", region: "SD, USA", kind: "city", tier: "small", lat: 44.0805, lng: -103.231 },
  { id: "city-bismarck", name: "Bismarck", region: "ND, USA", kind: "city", tier: "small", lat: 46.8083, lng: -100.7837 },
  { id: "city-lansing", name: "Lansing", region: "MI, USA", kind: "city", tier: "small", lat: 42.7325, lng: -84.5555 },
  { id: "city-kalamazoo", name: "Kalamazoo", region: "MI, USA", kind: "city", tier: "small", lat: 42.2917, lng: -85.5872 },
  { id: "city-ann-arbor", name: "Ann Arbor", region: "MI, USA", kind: "city", tier: "small", lat: 42.2808, lng: -83.743 },
  { id: "city-traverse-city", name: "Traverse City", region: "MI, USA", kind: "city", tier: "small", lat: 44.7631, lng: -85.6206 },
  { id: "city-toledo", name: "Toledo", region: "OH, USA", kind: "city", tier: "small", lat: 41.6528, lng: -83.5379 },
  { id: "city-dayton", name: "Dayton", region: "OH, USA", kind: "city", tier: "small", lat: 39.7589, lng: -84.1916 },
  { id: "city-akron", name: "Akron", region: "OH, USA", kind: "city", tier: "small", lat: 41.0814, lng: -81.519 },
  { id: "city-youngstown", name: "Youngstown", region: "OH, USA", kind: "city", tier: "small", lat: 41.0998, lng: -80.6495 },

  // Smaller Regional Cities — US Northeast & Mid-Atlantic
  { id: "city-erie", name: "Erie", region: "PA, USA", kind: "city", tier: "small", lat: 42.1292, lng: -80.0851 },
  { id: "city-harrisburg", name: "Harrisburg", region: "PA, USA", kind: "city", tier: "small", lat: 40.2732, lng: -76.8867 },
  { id: "city-allentown", name: "Allentown", region: "PA, USA", kind: "city", tier: "small", lat: 40.6084, lng: -75.4902 },
  { id: "city-scranton", name: "Scranton", region: "PA, USA", kind: "city", tier: "small", lat: 41.409, lng: -75.6624 },
  { id: "city-state-college", name: "State College", region: "PA, USA", kind: "city", tier: "small", lat: 40.7934, lng: -77.86 },
  { id: "city-syracuse", name: "Syracuse", region: "NY, USA", kind: "city", tier: "small", lat: 43.0481, lng: -76.1474 },
  { id: "city-binghamton", name: "Binghamton", region: "NY, USA", kind: "city", tier: "small", lat: 42.0987, lng: -75.918 },
  { id: "city-burlington", name: "Burlington", region: "VT, USA", kind: "city", tier: "small", lat: 44.4759, lng: -73.2121 },
  { id: "city-manchester-nh", name: "Manchester", region: "NH, USA", kind: "city", tier: "small", lat: 42.9956, lng: -71.4548 },
  { id: "city-bangor", name: "Bangor", region: "ME, USA", kind: "city", tier: "small", lat: 44.8016, lng: -68.7712 },
  { id: "city-new-haven", name: "New Haven", region: "CT, USA", kind: "city", tier: "small", lat: 41.3083, lng: -72.9279 },
  { id: "city-atlantic-city", name: "Atlantic City", region: "NJ, USA", kind: "city", tier: "small", lat: 39.3643, lng: -74.4229 },
  { id: "city-wilmington-de", name: "Wilmington", region: "DE, USA", kind: "city", tier: "small", lat: 39.7447, lng: -75.5484 },
  { id: "city-roanoke", name: "Roanoke", region: "VA, USA", kind: "city", tier: "small", lat: 37.271, lng: -79.9414 },
  { id: "city-charlottesville", name: "Charlottesville", region: "VA, USA", kind: "city", tier: "small", lat: 38.0293, lng: -78.4767 },
  { id: "city-charleston-wv", name: "Charleston", region: "WV, USA", kind: "city", tier: "small", lat: 38.3498, lng: -81.6326 },
  { id: "city-morgantown", name: "Morgantown", region: "WV, USA", kind: "city", tier: "small", lat: 39.6295, lng: -79.9559 },

  // Smaller Regional Cities — US South & Southwest
  { id: "city-greensboro", name: "Greensboro", region: "NC, USA", kind: "city", tier: "small", lat: 36.0726, lng: -79.792 },
  { id: "city-asheville", name: "Asheville", region: "NC, USA", kind: "city", tier: "small", lat: 35.5951, lng: -82.5515 },
  { id: "city-wilmington-nc", name: "Wilmington", region: "NC, USA", kind: "city", tier: "small", lat: 34.2257, lng: -77.9447 },
  { id: "city-greenville", name: "Greenville", region: "SC, USA", kind: "city", tier: "small", lat: 34.8526, lng: -82.394 },
  { id: "city-columbia-sc", name: "Columbia", region: "SC, USA", kind: "city", tier: "small", lat: 34.0007, lng: -81.0348 },
  { id: "city-myrtle-beach", name: "Myrtle Beach", region: "SC, USA", kind: "city", tier: "small", lat: 33.6891, lng: -78.8867 },
  { id: "city-augusta", name: "Augusta", region: "GA, USA", kind: "city", tier: "small", lat: 33.4735, lng: -82.0105 },
  { id: "city-macon", name: "Macon", region: "GA, USA", kind: "city", tier: "small", lat: 32.8407, lng: -83.6324 },
  { id: "city-tallahassee", name: "Tallahassee", region: "FL, USA", kind: "city", tier: "small", lat: 30.4383, lng: -84.2807 },
  { id: "city-pensacola", name: "Pensacola", region: "FL, USA", kind: "city", tier: "small", lat: 30.4213, lng: -87.2169 },
  { id: "city-gainesville", name: "Gainesville", region: "FL, USA", kind: "city", tier: "small", lat: 29.6516, lng: -82.3248 },
  { id: "city-sarasota", name: "Sarasota", region: "FL, USA", kind: "city", tier: "small", lat: 27.3364, lng: -82.5307 },
  { id: "city-chattanooga", name: "Chattanooga", region: "TN, USA", kind: "city", tier: "small", lat: 35.0456, lng: -85.3097 },
  { id: "city-bowling-green", name: "Bowling Green", region: "KY, USA", kind: "city", tier: "small", lat: 36.9685, lng: -86.4808 },
  { id: "city-huntsville", name: "Huntsville", region: "AL, USA", kind: "city", tier: "small", lat: 34.7304, lng: -86.5861 },
  { id: "city-montgomery", name: "Montgomery", region: "AL, USA", kind: "city", tier: "small", lat: 32.3792, lng: -86.3077 },
  { id: "city-mobile", name: "Mobile", region: "AL, USA", kind: "city", tier: "small", lat: 30.6954, lng: -88.0399 },
  { id: "city-jackson-ms", name: "Jackson", region: "MS, USA", kind: "city", tier: "small", lat: 32.2988, lng: -90.1848 },
  { id: "city-baton-rouge", name: "Baton Rouge", region: "LA, USA", kind: "city", tier: "small", lat: 30.4515, lng: -91.1871 },
  { id: "city-shreveport", name: "Shreveport", region: "LA, USA", kind: "city", tier: "small", lat: 32.5252, lng: -93.7502 },
  { id: "city-fayetteville-ar", name: "Fayetteville", region: "AR, USA", kind: "city", tier: "small", lat: 36.0822, lng: -94.1719 },
  { id: "city-amarillo", name: "Amarillo", region: "TX, USA", kind: "city", tier: "small", lat: 35.222, lng: -101.8313 },
  { id: "city-lubbock", name: "Lubbock", region: "TX, USA", kind: "city", tier: "small", lat: 33.5779, lng: -101.8552 },
  { id: "city-midland", name: "Midland", region: "TX, USA", kind: "city", tier: "small", lat: 31.9973, lng: -102.0779 },
  { id: "city-abilene", name: "Abilene", region: "TX, USA", kind: "city", tier: "small", lat: 32.4487, lng: -99.7331 },
  { id: "city-waco", name: "Waco", region: "TX, USA", kind: "city", tier: "small", lat: 31.5493, lng: -97.1467 },
  { id: "city-corpus-christi", name: "Corpus Christi", region: "TX, USA", kind: "city", tier: "small", lat: 27.8006, lng: -97.3964 },
  { id: "city-santa-fe", name: "Santa Fe", region: "NM, USA", kind: "city", tier: "small", lat: 35.687, lng: -105.9378 },
  { id: "city-las-cruces", name: "Las Cruces", region: "NM, USA", kind: "city", tier: "small", lat: 32.3199, lng: -106.7637 },
  { id: "city-flagstaff", name: "Flagstaff", region: "AZ, USA", kind: "city", tier: "small", lat: 35.1983, lng: -111.6513 },
  { id: "city-yuma", name: "Yuma", region: "AZ, USA", kind: "city", tier: "small", lat: 32.6927, lng: -114.6277 },

  // Smaller Regional Cities — US Mountain & West Coast
  { id: "city-boulder", name: "Boulder", region: "CO, USA", kind: "city", tier: "small", lat: 40.015, lng: -105.2705 },
  { id: "city-fort-collins", name: "Fort Collins", region: "CO, USA", kind: "city", tier: "small", lat: 40.5853, lng: -105.0844 },
  { id: "city-pueblo", name: "Pueblo", region: "CO, USA", kind: "city", tier: "small", lat: 38.2544, lng: -104.6091 },
  { id: "city-grand-junction", name: "Grand Junction", region: "CO, USA", kind: "city", tier: "small", lat: 39.0639, lng: -108.5506 },
  { id: "city-aspen", name: "Aspen", region: "CO, USA", kind: "city", tier: "small", lat: 39.1911, lng: -106.8175 },
  { id: "city-durango", name: "Durango", region: "CO, USA", kind: "city", tier: "small", lat: 37.2753, lng: -107.8801 },
  { id: "city-cheyenne", name: "Cheyenne", region: "WY, USA", kind: "city", tier: "small", lat: 41.14, lng: -104.8202 },
  { id: "city-casper", name: "Casper", region: "WY, USA", kind: "city", tier: "small", lat: 42.8501, lng: -106.3252 },
  { id: "city-jackson-wy", name: "Jackson", region: "WY, USA", kind: "city", tier: "small", lat: 43.4799, lng: -110.7624 },
  { id: "city-provo", name: "Provo", region: "UT, USA", kind: "city", tier: "small", lat: 40.2338, lng: -111.6585 },
  { id: "city-st-george", name: "St. George", region: "UT, USA", kind: "city", tier: "small", lat: 37.0965, lng: -113.5684 },
  { id: "city-moab", name: "Moab", region: "UT, USA", kind: "city", tier: "small", lat: 38.5733, lng: -109.5498 },
  { id: "city-elko", name: "Elko", region: "NV, USA", kind: "city", tier: "small", lat: 40.8324, lng: -115.7631 },
  { id: "city-idaho-falls", name: "Idaho Falls", region: "ID, USA", kind: "city", tier: "small", lat: 43.4917, lng: -112.0339 },
  { id: "city-pocatello", name: "Pocatello", region: "ID, USA", kind: "city", tier: "small", lat: 42.8713, lng: -112.4455 },
  { id: "city-twin-falls", name: "Twin Falls", region: "ID, USA", kind: "city", tier: "small", lat: 42.5558, lng: -114.4701 },
  { id: "city-bozeman", name: "Bozeman", region: "MT, USA", kind: "city", tier: "small", lat: 45.677, lng: -111.0429 },
  { id: "city-missoula", name: "Missoula", region: "MT, USA", kind: "city", tier: "small", lat: 46.8721, lng: -113.994 },
  { id: "city-helena", name: "Helena", region: "MT, USA", kind: "city", tier: "small", lat: 46.5891, lng: -112.0391 },
  { id: "city-yakima", name: "Yakima", region: "WA, USA", kind: "city", tier: "small", lat: 46.6021, lng: -120.5059 },
  { id: "city-bellingham", name: "Bellingham", region: "WA, USA", kind: "city", tier: "small", lat: 48.7519, lng: -122.4787 },
  { id: "city-eugene", name: "Eugene", region: "OR, USA", kind: "city", tier: "small", lat: 44.0521, lng: -123.0868 },
  { id: "city-salem", name: "Salem", region: "OR, USA", kind: "city", tier: "small", lat: 44.9429, lng: -123.0351 },
  { id: "city-bend", name: "Bend", region: "OR, USA", kind: "city", tier: "small", lat: 44.0582, lng: -121.3153 },
  { id: "city-medford", name: "Medford", region: "OR, USA", kind: "city", tier: "small", lat: 42.3265, lng: -122.8756 },
  { id: "city-redding", name: "Redding", region: "CA, USA", kind: "city", tier: "small", lat: 40.5865, lng: -122.3917 },
  { id: "city-bakersfield", name: "Bakersfield", region: "CA, USA", kind: "city", tier: "small", lat: 35.3733, lng: -119.0187 },
  { id: "city-santa-barbara", name: "Santa Barbara", region: "CA, USA", kind: "city", tier: "small", lat: 34.4208, lng: -119.6982 },
  { id: "city-monterey", name: "Monterey", region: "CA, USA", kind: "city", tier: "small", lat: 36.6002, lng: -121.8947 },
  { id: "city-palm-springs", name: "Palm Springs", region: "CA, USA", kind: "city", tier: "small", lat: 33.8303, lng: -116.5453 },

  // Smaller Regional Cities — Canada & Europe
  { id: "city-london-on", name: "London", region: "ON, Canada", kind: "city", tier: "small", lat: 42.9849, lng: -81.2453 },
  { id: "city-kingston-on", name: "Kingston", region: "ON, Canada", kind: "city", tier: "small", lat: 44.2312, lng: -76.486 },
  { id: "city-thunder-bay", name: "Thunder Bay", region: "ON, Canada", kind: "city", tier: "small", lat: 48.3809, lng: -89.2477 },
  { id: "city-saskatoon", name: "Saskatoon", region: "SK, Canada", kind: "city", tier: "small", lat: 52.1579, lng: -106.6702 },
  { id: "city-regina", name: "Regina", region: "SK, Canada", kind: "city", tier: "small", lat: 50.4452, lng: -104.6189 },
  { id: "city-kelowna", name: "Kelowna", region: "BC, Canada", kind: "city", tier: "small", lat: 49.888, lng: -119.496 },
  { id: "city-victoria-bc", name: "Victoria", region: "BC, Canada", kind: "city", tier: "small", lat: 48.4284, lng: -123.3656 },
  { id: "city-moncton", name: "Moncton", region: "NB, Canada", kind: "city", tier: "small", lat: 46.0878, lng: -64.7782 },
  { id: "city-bristol", name: "Bristol", region: "United Kingdom", kind: "city", tier: "small", lat: 51.4545, lng: -2.5879 },
  { id: "city-birmingham-uk", name: "Birmingham", region: "United Kingdom", kind: "city", tier: "small", lat: 52.4862, lng: -1.8904 },
  { id: "city-glasgow", name: "Glasgow", region: "United Kingdom", kind: "city", tier: "small", lat: 55.8642, lng: -4.2518 },
  { id: "city-cork", name: "Cork", region: "Ireland", kind: "city", tier: "small", lat: 51.8985, lng: -8.4756 },
  { id: "city-galway", name: "Galway", region: "Ireland", kind: "city", tier: "small", lat: 53.2707, lng: -9.0568 },
  { id: "city-bordeaux", name: "Bordeaux", region: "France", kind: "city", tier: "small", lat: 44.8378, lng: -0.5792 },
  { id: "city-toulouse", name: "Toulouse", region: "France", kind: "city", tier: "small", lat: 43.6047, lng: 1.4442 },
  { id: "city-nice", name: "Nice", region: "France", kind: "city", tier: "small", lat: 43.7102, lng: 7.262 },
  { id: "city-cologne", name: "Cologne", region: "Germany", kind: "city", tier: "small", lat: 50.9375, lng: 6.9603 },
  { id: "city-stuttgart", name: "Stuttgart", region: "Germany", kind: "city", tier: "small", lat: 48.7758, lng: 9.1829 },
  { id: "city-innsbruck", name: "Innsbruck", region: "Austria", kind: "city", tier: "small", lat: 47.2692, lng: 11.4041 },
  { id: "city-salzburg", name: "Salzburg", region: "Austria", kind: "city", tier: "small", lat: 47.8095, lng: 13.055 },
  { id: "city-florence", name: "Florence", region: "Italy", kind: "city", tier: "small", lat: 43.7696, lng: 11.2558 },
  { id: "city-bergen", name: "Bergen", region: "Norway", kind: "city", tier: "small", lat: 60.3913, lng: 5.3221 },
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
