"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import dynamic from "next/dynamic";
import {
  Plane,
  Search,
  Download,
  Wifi,
  WifiOff,
  Compass,
  Sparkles,
  Bookmark,
  Trash2,
  Play,
  Pause,
  Navigation,
  Clock,
  Eye,
  Mountain,
  Waves,
  MapPin,
  SlidersHorizontal,
  CheckCircle2,
  AlertTriangle,
  LogOut,
  LogIn,
  HardDrive,
  Cloud,
  Loader2,
  Crosshair,
  RefreshCw,
  Calendar,
  GitBranch,
  Radio,
  ArrowRight,
  X,
  Maximize2,
  Minimize2,
} from "lucide-react";
import { AIRPORTS } from "@/lib/flight/airports";
import {
  flightLookupEngine,
  type FlightDiscoveryResult,
  type FlightInstance,
  type InstanceRefreshResult,
} from "@/lib/flight/lookup";
import type { FlightStatus } from "@/lib/flight/cache";
import { AERIAL_LANDMARKS, type LandmarkCategory } from "@/lib/flight/landmarks";
import { computeRouteMapFeatures } from "@/lib/flight/routeFeatures";
import {
  computeCorridorTiles,
  computeRouteLandmarks,
  formatDuration,
  generateFlightPath,
  samplePointAtProgress,
  type WindowSide,
} from "@/lib/flight/geodesic";
import {
  deleteOfflinePack,
  downloadCorridorTiles,
  formatBytes,
  getOfflineCacheStats,
  listOfflinePacks,
  saveOfflinePack,
  type DownloadProgress,
  type OfflineFlightPack,
} from "@/lib/offline/tileCache";
import { authClient } from "@/lib/auth/client";
import type { AuthenticatedUser } from "@/lib/auth/server";
import type { SavedFlightRow } from "@/app/api/flights/route";
import { AuthModal } from "./AuthModal";

const OfflineSatelliteMap = dynamic(() => import("./OfflineSatelliteMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center rounded-2xl border border-slate-800 bg-[#060B14] text-slate-400">
      <div className="flex flex-col items-center gap-3">
        <Loader2 className="h-6 w-6 animate-spin text-sky-400" />
        <span className="text-xs font-mono tracking-wide uppercase">
          Initializing Satellite Viewport...
        </span>
      </div>
    </div>
  ),
});

interface WindowSeatAppProps {
  initialUser: AuthenticatedUser | null;
  initialAeroApiConfigured?: boolean;
}

type SidebarTab = "window" | "ai" | "saved";
type TrackingMode = "manual" | "live" | "sim" | "gps";

const QUICK_PICKS = [
  { query: "DL 405", label: "DL 405", sub: "JFK→LAX" },
  { query: "F9 2345", label: "F9 2345", sub: "DEN→SFO" },
  { query: "WN 1420", label: "WN 1420", sub: "Multi-leg" },
  { query: "UA 8812", label: "UA 8812", sub: "Codeshare" },
  { query: "UA 1", label: "UA 1", sub: "Overlap" },
  { query: "DL 888", label: "DL 888", sub: "Diverted" },
  { query: "FFT345P", label: "FFT345P", sub: "ICAO+Suffix" },
  { query: "BA 117", label: "BA 117", sub: "LHR→JFK" },
];

function categoryLabel(cat: LandmarkCategory): string {
  switch (cat) {
    case "peak":
      return "Peak";
    case "canyon":
      return "Canyon";
    case "water":
      return "Water";
    case "glacier":
      return "Glacier";
    case "city":
      return "City";
    case "island":
      return "Island";
    case "coast":
      return "Coast";
    case "desert":
      return "Desert";
  }
}

function CategoryIcon({ category }: { category: LandmarkCategory }) {
  switch (category) {
    case "peak":
    case "canyon":
    case "glacier":
      return <Mountain className="h-3.5 w-3.5" />;
    case "water":
    case "coast":
    case "island":
      return <Waves className="h-3.5 w-3.5" />;
    default:
      return <MapPin className="h-3.5 w-3.5" />;
  }
}

function statusBadgeClasses(status: FlightStatus): string {
  switch (status) {
    case "active":
      return "border-emerald-500/40 bg-emerald-500/15 text-emerald-300";
    case "delayed":
      return "border-amber-500/45 bg-amber-500/15 text-amber-300";
    case "diverted":
      return "border-rose-500/50 bg-rose-500/15 text-rose-300";
    case "arrived":
      return "border-sky-500/40 bg-sky-500/15 text-sky-300";
    case "cancelled":
      return "border-rose-500/40 bg-rose-950/60 text-rose-300";
    default:
      return "border-slate-600/60 bg-slate-800/80 text-slate-300";
  }
}

function formatLocalTime(isoUtc: string | null, ianaTimezone: string): string {
  if (!isoUtc) return "—";
  try {
    return new Intl.DateTimeFormat("en-US", {
      timeZone: ianaTimezone,
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(new Date(isoUtc));
  } catch {
    return isoUtc.slice(11, 16) + "Z";
  }
}

function getDefaultInitialInstance(): FlightInstance {
  const res = flightLookupEngine.discover({ flightNumber: "DL 405" });
  if (res.status === "resolved") return res.flight;
  return flightLookupEngine.createCustomRouteInstance("DL 405", "JFK", "LAX")!;
}

export function WindowSeatApp({
  initialUser,
  initialAeroApiConfigured = false,
}: WindowSeatAppProps) {
  // Auth state
  const sessionHook = authClient.useSession();
  const [serverUser, setServerUser] = useState<AuthenticatedUser | null>(initialUser);
  const user: AuthenticatedUser | null = useMemo(() => {
    if (sessionHook.data?.user?.id) {
      return {
        id: sessionHook.data.user.id,
        email: sessionHook.data.user.email ?? "",
        name:
          sessionHook.data.user.name ??
          sessionHook.data.user.email?.split("@")[0] ??
          "Traveler",
        image: sessionHook.data.user.image ?? null,
      };
    }
    if (sessionHook.isPending) return serverUser;
    return null;
  }, [sessionHook.data, sessionHook.isPending, serverUser]);

  const [authModalOpen, setAuthModalOpen] = useState(false);

  // Flight discovery & immutable instanceId state
  const [flightInput, setFlightInput] = useState("DL 405");
  const [dateInput, setDateInput] = useState("");
  const [showCustomRoute, setShowCustomRoute] = useState(false);
  const [customOrigin, setCustomOrigin] = useState("JFK");
  const [customDest, setCustomDest] = useState("LAX");
  const [activeInstance, setActiveInstance] = useState<FlightInstance>(() =>
    getDefaultInitialInstance()
  );
  const [searching, setSearching] = useState(false);
  const [ambiguousCandidates, setAmbiguousCandidates] = useState<FlightInstance[] | null>(
    null
  );
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [aeroApiConfigured, setAeroApiConfigured] = useState<boolean>(
    initialAeroApiConfigured
  );
  const [dismissedSetupBanner, setDismissedSetupBanner] = useState(false);
  const [lookupMeta, setLookupMeta] = useState<{
    retriedAdjacentDates?: boolean;
    ttlSeconds?: number;
    lastRefreshedUtc?: string;
  }>({});
  const [refreshingInstance, setRefreshingInstance] = useState(false);

  const [seatSide, setSeatSide] = useState<WindowSide>("left");
  const [filterWindowOnly, setFilterWindowOnly] = useState(false);

  // Progress & tracking state
  const [progress, setProgress] = useState(0.58);
  const [trackingMode, setTrackingMode] = useState<TrackingMode>("manual");
  const [departureTimeMs, setDepartureTimeMs] = useState<number>(
    () => Date.now() - 190 * 60 * 1000
  );
  const [gpsOverride, setGpsOverride] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);
  const [followAircraft, setFollowAircraft] = useState(false);
  const [showRouteCities, setShowRouteCities] = useState(true);
  const [showRouteWater, setShowRouteWater] = useState(true);
  const [isMapFullscreen, setIsMapFullscreen] = useState(false);
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const isMapFullscreenRef = useRef(false);
  const userExitedFullscreenRef = useRef(false);

  // Offline & connectivity state
  const [isBrowserOnline, setIsBrowserOnline] = useState(true);
  const [airplaneModePreview, setAirplaneModePreview] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState<DownloadProgress | null>(null);
  const [offlinePacks, setOfflinePacks] = useState<OfflineFlightPack[]>([]);
  const [cacheStats, setCacheStats] = useState<{ tileCount: number; totalBytes: number }>({
    tileCount: 0,
    totalBytes: 0,
  });
  const [cacheVersion, setCacheVersion] = useState(0);
  const downloadAbortRef = useRef<AbortController | null>(null);

  // Cloud saved flights (Neon Postgres)
  const [cloudFlights, setCloudFlights] = useState<SavedFlightRow[]>([]);
  const [savingCloud, setSavingCloud] = useState(false);
  const [cloudStatus, setCloudStatus] = useState<string | null>(null);

  // Sidebar & selection state
  const [activeTab, setActiveTab] = useState<SidebarTab>("window");
  const [selectedLandmarkId, setSelectedLandmarkId] = useState<string | null>(null);

  // AI Window-Seat Guide state
  const [aiBrief, setAiBrief] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<{ message: string; code?: string } | null>(null);

  const effectiveOffline = !isBrowserOnline || airplaneModePreview;

  // Map plots to diverted airport if diverted, while always preserving destinationIata in flight metadata
  const mapDestination = activeInstance.divertedTo ?? activeInstance.destination;

  // Derived flight path & landmarks
  const { points: pathPoints, distanceKm } = useMemo(
    () =>
      generateFlightPath(
        activeInstance.origin,
        mapDestination,
        activeInstance.durationMinutes,
        120
      ),
    [activeInstance.origin, mapDestination, activeInstance.durationMinutes]
  );

  const currentPoint = useMemo(
    () => samplePointAtProgress(pathPoints, progress),
    [pathPoints, progress]
  );

  const routeLandmarks = useMemo(
    () => computeRouteLandmarks(pathPoints, AERIAL_LANDMARKS, distanceKm, 260),
    [pathPoints, distanceKm]
  );

  const visibleNowLandmarks = useMemo(
    () =>
      routeLandmarks.filter(
        (item) =>
          (item.side === seatSide || item.side === "below") &&
          progress >= item.windowStartProgress &&
          progress <= item.windowEndProgress
      ),
    [routeLandmarks, seatSide, progress]
  );

  const routeFeatures = useMemo(
    () => computeRouteMapFeatures(pathPoints),
    [pathPoints]
  );

  const visibleRouteFeatures = useMemo(
    () =>
      routeFeatures.filter((f) =>
        f.feature.kind === "city" ? showRouteCities : showRouteWater
      ),
    [routeFeatures, showRouteCities, showRouteWater]
  );

  const routeCityCount = useMemo(
    () => routeFeatures.filter((f) => f.feature.kind === "city").length,
    [routeFeatures]
  );

  const routeWaterCount = useMemo(
    () => routeFeatures.filter((f) => f.feature.kind === "water").length,
    [routeFeatures]
  );

  const filteredLandmarks = useMemo(
    () =>
      filterWindowOnly
        ? routeLandmarks.filter((l) => l.side === seatSide || l.side === "below")
        : routeLandmarks,
    [routeLandmarks, filterWindowOnly, seatSide]
  );

  const currentPackId = activeInstance.instanceId;
  const activeOfflinePack = useMemo(
    () =>
      offlinePacks.find(
        (p) => p.id === currentPackId || p.instanceId === activeInstance.instanceId
      ) ?? null,
    [offlinePacks, currentPackId, activeInstance.instanceId]
  );

  // Register Service Worker & online/offline listeners
  useEffect(() => {
    setIsBrowserOnline(typeof navigator !== "undefined" ? navigator.onLine : true);
    const onOnline = () => setIsBrowserOnline(true);
    const onOffline = () => setIsBrowserOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }

    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  const persistFullscreenPreference = useCallback((enabled: boolean) => {
    try {
      window.localStorage.setItem("windowseat_map_fullscreen", enabled ? "1" : "0");
    } catch {
      // Ignore storage restrictions
    }
  }, []);

  // Restore persisted full-screen map mode when returning to the app
  useEffect(() => {
    try {
      if (window.localStorage.getItem("windowseat_map_fullscreen") === "1") {
        isMapFullscreenRef.current = true;
        setIsMapFullscreen(true);
      }
    } catch {
      // Ignore storage restrictions
    }
  }, []);

  // Keep map full screen across tab switches, app switches & returns
  useEffect(() => {
    isMapFullscreenRef.current = isMapFullscreen;

    const onFullscreenChange = () => {
      if (!document.fullscreenElement && isMapFullscreenRef.current) {
        // Only exit full-screen if the user explicitly requested exit.
        // If the browser dropped native fullscreen because the user left the tab/app
        // or locked their screen, keep the viewport-fixed full-screen map active!
        if (userExitedFullscreenRef.current) {
          userExitedFullscreenRef.current = false;
          persistFullscreenPreference(false);
          setIsMapFullscreen(false);
        }
      }
    };

    const onReturnToApp = () => {
      if (document.visibilityState === "hidden") return;
      try {
        const persisted = window.localStorage.getItem("windowseat_map_fullscreen") === "1";
        if (persisted || isMapFullscreenRef.current) {
          setIsMapFullscreen(true);
          document.body.style.overflow = "hidden";
        }
      } catch {
        if (isMapFullscreenRef.current) {
          document.body.style.overflow = "hidden";
        }
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isMapFullscreen) {
        userExitedFullscreenRef.current = true;
        persistFullscreenPreference(false);
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => undefined);
        }
        setIsMapFullscreen(false);
      }
    };

    document.addEventListener("fullscreenchange", onFullscreenChange);
    document.addEventListener("visibilitychange", onReturnToApp);
    window.addEventListener("pageshow", onReturnToApp);
    window.addEventListener("focus", onReturnToApp);
    window.addEventListener("keydown", onKeyDown);

    if (isMapFullscreen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }

    return () => {
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      document.removeEventListener("visibilitychange", onReturnToApp);
      window.removeEventListener("pageshow", onReturnToApp);
      window.removeEventListener("focus", onReturnToApp);
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [isMapFullscreen, persistFullscreenPreference]);

  const toggleMapFullscreen = useCallback(async () => {
    if (isMapFullscreen) {
      userExitedFullscreenRef.current = true;
      persistFullscreenPreference(false);
      if (document.fullscreenElement) {
        await document.exitFullscreen().catch(() => undefined);
      }
      setIsMapFullscreen(false);
      return;
    }

    userExitedFullscreenRef.current = false;
    persistFullscreenPreference(true);
    setIsMapFullscreen(true);
    const el = mapContainerRef.current;
    if (el && typeof el.requestFullscreen === "function") {
      try {
        await el.requestFullscreen();
      } catch {
        // Fallback to viewport-fixed fullscreen overlay
      }
    }
  }, [isMapFullscreen, persistFullscreenPreference]);

  // Load IndexedDB offline packs & cache stats
  const refreshOfflineStorage = useCallback(async () => {
    const [packs, stats] = await Promise.all([
      listOfflinePacks(),
      getOfflineCacheStats(),
    ]);
    setOfflinePacks(packs);
    setCacheStats(stats);
  }, []);

  useEffect(() => {
    refreshOfflineStorage();
  }, [refreshOfflineStorage]);

  // Load cloud-saved flights from Neon Postgres when signed in
  const refreshCloudFlights = useCallback(async () => {
    if (!user) {
      setCloudFlights([]);
      return;
    }
    try {
      const res = await fetch("/api/flights");
      if (res.ok) {
        const data = await res.json();
        setCloudFlights(Array.isArray(data.flights) ? data.flights : []);
      }
    } catch {
      // Offline or unreachable
    }
  }, [user]);

  useEffect(() => {
    refreshCloudFlights();
  }, [refreshCloudFlights]);

  // Simulation / Live Clock / GPS tracking loops
  useEffect(() => {
    if (trackingMode === "sim") {
      const interval = window.setInterval(() => {
        setProgress((prev) => (prev >= 1 ? 0 : Math.min(1, prev + 0.0028)));
      }, 100);
      return () => window.clearInterval(interval);
    }

    if (trackingMode === "live") {
      const updateFromClock = () => {
        const elapsedMin = (Date.now() - departureTimeMs) / 60000;
        const p = Math.max(0, Math.min(1, elapsedMin / activeInstance.durationMinutes));
        setProgress(p);
      };
      updateFromClock();
      const interval = window.setInterval(updateFromClock, 2000);
      return () => window.clearInterval(interval);
    }

    if (trackingMode === "gps") {
      if (!("geolocation" in navigator)) {
        setGpsStatus("Device GPS unavailable");
        setTrackingMode("manual");
        return;
      }
      setGpsStatus("Acquiring GPS signal (works near window in Airplane Mode)...");
      const watchId = navigator.geolocation.watchPosition(
        (pos) => {
          setGpsOverride({ lat: pos.coords.latitude, lng: pos.coords.longitude });
          setGpsStatus(`GPS Lock ±${Math.round(pos.coords.accuracy)}m`);
        },
        () => {
          setGpsStatus("GPS unavailable — using planned flight path");
          setGpsOverride(null);
        },
        { enableHighAccuracy: true, maximumAge: 10000, timeout: 15000 }
      );
      return () => {
        navigator.geolocation.clearWatch(watchId);
        setGpsOverride(null);
      };
    }

    setGpsOverride(null);
    setGpsStatus(null);
  }, [trackingMode, departureTimeMs, activeInstance.durationMinutes]);

  function lockOntoFlightInstance(
    inst: FlightInstance,
    savedBrief?: string | null,
    meta?: { retriedAdjacentDates?: boolean; ttlSeconds?: number }
  ) {
    flightLookupEngine.upsertInstance(inst);
    setActiveInstance(inst);
    setFlightInput(inst.marketing.display);
    setCustomOrigin(inst.originIata);
    setCustomDest(inst.destinationIata);
    setAmbiguousCandidates(null);
    setLookupError(null);
    setLookupMeta({
      retriedAdjacentDates: meta?.retriedAdjacentDates,
      ttlSeconds: meta?.ttlSeconds,
      lastRefreshedUtc: new Date().toISOString(),
    });
    setSelectedLandmarkId(null);
    if (typeof inst.progressPercent === "number" && Number.isFinite(inst.progressPercent)) {
      setProgress(Math.max(0, Math.min(1, inst.progressPercent / 100)));
    } else {
      setProgress(0.38);
    }

    const matchingPack = offlinePacks.find(
      (p) => p.id === inst.instanceId || p.instanceId === inst.instanceId
    );
    setAiBrief(savedBrief ?? matchingPack?.aiBrief ?? null);
    setAiError(null);
    setCloudStatus(null);
  }

  async function runDiscovery(
    rawQuery: string,
    opts?: { date?: string; origin?: string; destination?: string }
  ) {
    setSearching(true);
    setLookupError(null);
    setAmbiguousCandidates(null);

    try {
      let result: FlightDiscoveryResult;

      if (effectiveOffline) {
        result = flightLookupEngine.discover({
          flightNumber: rawQuery,
          date: opts?.date || undefined,
          originIata: opts?.origin || undefined,
          destinationIata: opts?.destination || undefined,
        });
      } else {
        const params = new URLSearchParams({ q: rawQuery });
        if (opts?.date) params.set("date", opts.date);
        if (opts?.origin) params.set("origin", opts.origin);
        if (opts?.destination) params.set("destination", opts.destination);
        const res = await fetch(`/api/flights/discover?${params.toString()}`);
        result = (await res.json()) as FlightDiscoveryResult;
        if (typeof result.aeroApiConfigured === "boolean") {
          setAeroApiConfigured(result.aeroApiConfigured);
        }
      }

      if (result.status === "not_found") {
        setLookupError(result.reason);
        return;
      }

      if (result.status === "ambiguous") {
        setAmbiguousCandidates(result.candidates);
        return;
      }

      lockOntoFlightInstance(result.flight, null, {
        retriedAdjacentDates: result.retriedAdjacentDates,
        ttlSeconds: result.cacheTtlSeconds,
      });
    } catch {
      const localRes = flightLookupEngine.discover({
        flightNumber: rawQuery,
        date: opts?.date || undefined,
        originIata: opts?.origin || undefined,
        destinationIata: opts?.destination || undefined,
      });
      if (localRes.status === "resolved") {
        lockOntoFlightInstance(localRes.flight);
      } else if (localRes.status === "ambiguous") {
        setAmbiguousCandidates(localRes.candidates);
      } else {
        setLookupError(localRes.reason);
      }
    } finally {
      setSearching(false);
    }
  }

  function handleFlightSearch(e: FormEvent) {
    e.preventDefault();
    runDiscovery(flightInput, {
      date: dateInput || undefined,
    });
  }

  /**
   * Refreshes live status strictly by immutable instanceId (never re-queries by flight number).
   */
  async function handleRefreshByInstanceId() {
    setRefreshingInstance(true);
    try {
      if (effectiveOffline) {
        const local = flightLookupEngine.getInstance(activeInstance.instanceId);
        if (local.flight) {
          setActiveInstance(local.flight);
          setLookupMeta({
            ttlSeconds: local.policy?.ttlSeconds,
            lastRefreshedUtc: local.fetchedAtUtc,
          });
        }
        return;
      }

      const res = await fetch(
        `/api/flights/instance/${encodeURIComponent(activeInstance.instanceId)}`
      );
      const data = (await res.json().catch(() => ({}))) as InstanceRefreshResult & {
        error?: string;
      };
      if (typeof data.aeroApiConfigured === "boolean") {
        setAeroApiConfigured(data.aeroApiConfigured);
      }
      if (res.ok && data.flight) {
        setActiveInstance(data.flight);
        if (
          typeof data.flight.progressPercent === "number" &&
          Number.isFinite(data.flight.progressPercent)
        ) {
          setProgress(Math.max(0, Math.min(1, data.flight.progressPercent / 100)));
        }
        setLookupMeta({
          ttlSeconds: data.policy?.ttlSeconds,
          lastRefreshedUtc: data.fetchedAtUtc,
        });
        setLookupError(null);
      } else if (data.providerError?.message) {
        setLookupError(data.providerError.message);
      }
    } finally {
      setRefreshingInstance(false);
    }
  }

  async function handleDownloadOfflinePack() {
    if (downloading) {
      downloadAbortRef.current?.abort();
      setDownloading(false);
      return;
    }

    if (effectiveOffline) return;

    const controller = new AbortController();
    downloadAbortRef.current = controller;
    setDownloading(true);

    try {
      // Download overview through zoomed-in satellite tiles (z3-z10) along the flight path
      const zoomLevels = [3, 4, 5, 6, 7, 8, 9, 10];
      const corridorTiles = computeCorridorTiles(pathPoints, zoomLevels);
      setDownloadProgress({
        completed: 0,
        total: corridorTiles.length,
        bytesDownloaded: 0,
        cachedHits: 0,
      });

      const result = await downloadCorridorTiles(
        corridorTiles,
        (prog) => setDownloadProgress(prog),
        controller.signal
      );

      const pack: OfflineFlightPack = {
        id: activeInstance.instanceId,
        instanceId: activeInstance.instanceId,
        flightNumber: activeInstance.marketing.display,
        airlineName: activeInstance.operating.airlineName,
        aircraft: activeInstance.aircraft,
        origin: activeInstance.origin,
        destination: activeInstance.destination,
        durationMinutes: activeInstance.durationMinutes,
        distanceKm,
        seatSide,
        departureIso: activeInstance.times.gateOut.scheduled,
        aiBrief,
        tileCount: result.completed,
        totalBytes: result.bytesDownloaded,
        downloadedAt: new Date().toISOString(),
        zoomLevels,
      };

      await saveOfflinePack(pack);
      await refreshOfflineStorage();
      setCacheVersion((v) => v + 1);
    } catch (err) {
      if ((err as Error)?.name !== "AbortError") {
        console.error("Offline download failed:", err);
      }
    } finally {
      setDownloading(false);
      downloadAbortRef.current = null;
    }
  }

  async function handleSaveToCloud() {
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    setSavingCloud(true);
    setCloudStatus(null);
    try {
      const res = await fetch("/api/flights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          flightNumber: activeInstance.marketing.display,
          airlineName: activeInstance.operating.airlineName,
          originCode: activeInstance.originIata,
          originName: activeInstance.origin.name,
          originLat: activeInstance.origin.lat,
          originLng: activeInstance.origin.lng,
          destinationCode: activeInstance.destinationIata,
          destinationName: activeInstance.destination.name,
          destinationLat: activeInstance.destination.lat,
          destinationLng: activeInstance.destination.lng,
          durationMinutes: activeInstance.durationMinutes,
          distanceKm,
          seatSide,
          departureIso: activeInstance.times.gateOut.scheduled,
          aiBrief,
          instanceId: activeInstance.instanceId,
        }),
      });
      if (res.ok) {
        setCloudStatus("Saved to your Flight Deck");
        await refreshCloudFlights();
      } else {
        const data = await res.json().catch(() => ({}));
        setCloudStatus(data.error || "Could not save flight.");
      }
    } catch {
      setCloudStatus("Offline — use Download Offline Map for local storage.");
    } finally {
      setSavingCloud(false);
    }
  }

  async function handleDeleteCloudFlight(id: string) {
    try {
      const res = await fetch(`/api/flights/${id}`, { method: "DELETE" });
      if (res.ok) {
        setCloudFlights((prev) => prev.filter((f) => f.id !== id));
      }
    } catch {
      // ignore
    }
  }

  async function handleGenerateAiGuide(mode: "summarize" | "extract") {
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    setAiLoading(true);
    setAiError(null);

    try {
      const res = await fetch("/api/ai/guide", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          flightNumber: activeInstance.operating.display,
          originCode: activeInstance.originIata,
          originCity: activeInstance.origin.city,
          destinationCode: mapDestination.code,
          destinationCity: mapDestination.city,
          seatSide,
          durationMinutes: activeInstance.durationMinutes,
          distanceKm,
          landmarks: routeLandmarks.slice(0, 10).map((l) => ({
            name: l.landmark.name,
            region: l.landmark.region,
            side: l.side,
            etaMinutes: l.etaMinutes,
            crossTrackKm: l.crossTrackKm,
            spotterTip: l.landmark.spotterTip,
          })),
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAiError({
          message:
            data.error || "Could not generate AI Window-Seat Guide right now.",
          code: data.code,
        });
        return;
      }

      if (typeof data.output === "string") {
        setAiBrief(data.output);
        if (activeOfflinePack) {
          await saveOfflinePack({
            ...activeOfflinePack,
            aiBrief: data.output,
            seatSide,
          });
          await refreshOfflineStorage();
        }
      }
    } catch {
      setAiError({
        message:
          "You appear to be offline. Generate your AI guide before boarding to cache it for your flight.",
        code: "offline",
      });
    } finally {
      setAiLoading(false);
    }
  }

  async function handleSignOut() {
    await authClient.signOut();
    setServerUser(null);
    setCloudFlights([]);
  }

  const remainingMin = Math.max(
    0,
    activeInstance.durationMinutes - currentPoint.elapsedMin
  );

  return (
    <div className="min-h-screen bg-[#070D19] text-slate-100 flex flex-col">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#070D19]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/15 border border-sky-400/35 text-sky-400 shadow-inner">
              <Plane className="h-4.5 w-4.5 -rotate-45" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold tracking-tight text-slate-100">
                  WindowSeat
                </h1>
                <span className="hidden sm:inline-flex items-center rounded-full border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-sky-300">
                  Offline Satellite
                </span>
                {aeroApiConfigured ? (
                  <span
                    title="Connected to live FlightAware AeroAPI v4"
                    className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-300"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    FlightAware Live
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setDismissedSetupBanner(false)}
                    title="Add FLIGHTAWARE_API_KEY in Variables to enable live global flight data"
                    className="hidden md:inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-300 hover:bg-amber-500/20 btn-interactive"
                  >
                    AeroAPI Key Needed
                  </button>
                )}
              </div>
              <p className="hidden md:block text-[11px] text-slate-400">
                Identify what&apos;s outside your airplane window with zero internet
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Connectivity / Airplane Mode Preview Toggle */}
            <button
              type="button"
              onClick={() => setAirplaneModePreview((v) => !v)}
              title="Simulate Airplane Mode to test your cached offline satellite tiles"
              className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium btn-interactive ${
                effectiveOffline
                  ? "border-amber-500/50 bg-amber-500/15 text-amber-300"
                  : "border-emerald-500/35 bg-emerald-500/10 text-emerald-300 hover:border-emerald-400/50"
              }`}
            >
              {effectiveOffline ? (
                <>
                  <WifiOff className="h-3.5 w-3.5" />
                  <span>{!isBrowserOnline ? "Offline" : "Airplane Preview"}</span>
                </>
              ) : (
                <>
                  <Wifi className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Online · Test Offline</span>
                  <span className="sm:hidden">Online</span>
                </>
              )}
            </button>

            {/* Offline Storage Pill */}
            <button
              type="button"
              onClick={() => setActiveTab("saved")}
              className="hidden sm:flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-[#0E1729] px-3 py-1.5 text-xs text-slate-300 hover:border-sky-500/40 btn-interactive"
            >
              <HardDrive className="h-3.5 w-3.5 text-sky-400" />
              <span className="font-mono">
                {offlinePacks.length} {offlinePacks.length === 1 ? "pack" : "packs"}
              </span>
              {cacheStats.totalBytes > 0 && (
                <span className="text-slate-500">
                  ({formatBytes(cacheStats.totalBytes)})
                </span>
              )}
            </button>

            {/* Account Button */}
            {user ? (
              <div className="flex items-center gap-2 rounded-xl border border-slate-700/80 bg-[#0E1729] pl-2.5 pr-1.5 py-1">
                <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-sky-500/20 text-xs font-bold text-sky-300">
                  {user.name.slice(0, 1).toUpperCase()}
                </div>
                <span className="hidden md:inline max-w-[120px] truncate text-xs font-medium text-slate-200">
                  {user.name}
                </span>
                <button
                  type="button"
                  onClick={handleSignOut}
                  title="Sign out"
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100 btn-interactive"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="flex items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 shadow-md shadow-sky-500/20 hover:bg-sky-400 btn-interactive"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Sign In</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Flight Discovery & Seat Configuration Bar */}
      <section className="border-b border-slate-800/70 bg-[#0A1222]">
        <div className="mx-auto max-w-[1600px] px-4 py-3 space-y-2.5">
          <div className="flex flex-wrap items-center gap-3 justify-between">
            <form
              onSubmit={handleFlightSearch}
              className="flex flex-wrap items-center gap-2 flex-1 min-w-[280px]"
            >
              <div className="relative flex-1 min-w-[200px] max-w-xs">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={flightInput}
                  onChange={(e) => setFlightInput(e.target.value)}
                  placeholder="Flight # (e.g. F9 2345, FFT345P, WN 1420)"
                  aria-label="Flight number search query"
                  className="w-full rounded-xl border border-slate-700/80 bg-[#070D19] py-2 pl-9 pr-3 font-mono text-sm font-semibold uppercase tracking-wide text-slate-100 placeholder:font-sans placeholder:font-normal placeholder:normal-case placeholder:text-slate-500 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                />
              </div>

              {/* Optional Origin Local Departure Date */}
              <div className="relative">
                <Calendar className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="date"
                  value={dateInput}
                  onChange={(e) => setDateInput(e.target.value)}
                  aria-label="Origin local departure date (optional)"
                  title="Departure date (anchored to origin airport local timezone)"
                  className="rounded-xl border border-slate-700/80 bg-[#070D19] py-2 pl-8 pr-2.5 font-mono text-xs text-slate-200 focus:border-sky-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={searching}
                className="flex items-center gap-1.5 rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 shadow-sm hover:bg-sky-400 disabled:opacity-60 btn-interactive"
              >
                {searching && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Find Flight
              </button>

              <button
                type="button"
                onClick={() => setShowCustomRoute((v) => !v)}
                className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium btn-interactive ${
                  showCustomRoute
                    ? "border-sky-500/50 bg-sky-500/15 text-sky-300"
                    : "border-slate-700/80 bg-[#0E1729] text-slate-300 hover:border-slate-600"
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>Custom Route</span>
              </button>
            </form>

            {/* Left / Right Window Seat Toggle */}
            <div className="flex items-center gap-2">
              <span className="hidden lg:inline text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Your Window:
              </span>
              <div className="inline-flex rounded-xl border border-slate-700/80 bg-[#070D19] p-1">
                <button
                  type="button"
                  onClick={() => setSeatSide("left")}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                    seatSide === "left"
                      ? "bg-sky-500 text-slate-950 shadow-sm"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" />
                  Left Window (A)
                </button>
                <button
                  type="button"
                  onClick={() => setSeatSide("right")}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                    seatSide === "right"
                      ? "bg-amber-400 text-slate-950 shadow-sm"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" />
                  Right Window (F)
                </button>
              </div>
            </div>
          </div>

          {/* FlightAware AeroAPI Setup Banner (shown when FLIGHTAWARE_API_KEY is unset) */}
          {!aeroApiConfigured && !dismissedSetupBanner && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-100 animate-fade-up">
              <div className="flex items-center gap-2">
                <Radio className="h-4 w-4 shrink-0 text-amber-400" />
                <span>
                  <strong className="font-semibold text-amber-200">
                    Live FlightAware AeroAPI not configured:
                  </strong>{" "}
                  Add <code className="rounded bg-amber-950/70 px-1.5 py-0.5 font-mono text-[11px] text-amber-200">FLIGHTAWARE_API_KEY</code> in your app Variables to search live global flights. Built-in demo flights and custom routes remain available now.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setDismissedSetupBanner(true)}
                aria-label="Dismiss FlightAware setup notice"
                className="rounded-lg p-1 text-amber-300 hover:bg-amber-500/20"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Discovery Error / Not Found Banner */}
          {lookupError && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200 animate-fade-up">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
                <span>{lookupError}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowCustomRoute(true);
                    setLookupError(null);
                  }}
                  className="rounded-lg border border-rose-400/40 bg-rose-500/20 px-2.5 py-1 text-[11px] font-semibold text-rose-100 hover:bg-rose-500/30 btn-interactive"
                >
                  Build Custom Route
                </button>
                <button
                  type="button"
                  onClick={() => setLookupError(null)}
                  aria-label="Dismiss error"
                  className="rounded-lg p-1 text-rose-300 hover:bg-rose-500/20"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Disambiguation Picker (Multi-leg / Overnight Delay Overlap) */}
          {ambiguousCandidates && ambiguousCandidates.length > 1 && (
            <div className="rounded-2xl border border-amber-400/45 bg-[#0E1729] p-3.5 shadow-xl space-y-2.5 animate-fade-up">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <GitBranch className="h-4 w-4 text-amber-400" />
                  <div>
                    <h2 className="text-xs font-semibold text-amber-200">
                      Multiple Flight Instances Found ({ambiguousCandidates.length})
                    </h2>
                    <p className="text-[11px] text-slate-400">
                      Select the exact leg or departure date to lock onto its immutable{" "}
                      <span className="font-mono text-slate-300">instanceId</span>.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setAmbiguousCandidates(null)}
                  aria-label="Close disambiguation"
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {ambiguousCandidates.map((cand) => (
                  <button
                    key={cand.instanceId}
                    type="button"
                    onClick={() => lockOntoFlightInstance(cand)}
                    className="flex flex-col gap-1.5 rounded-xl border border-slate-700/80 bg-[#070D19] p-3 text-left hover:border-sky-400/60 hover:bg-sky-500/5 card-interactive"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 font-mono text-xs font-bold text-slate-100">
                        <span className="text-sky-400">{cand.marketing.display}</span>
                        <span>
                          {cand.originIata} → {cand.destinationIata}
                        </span>
                      </div>
                      <span
                        className={`rounded-md border px-1.5 py-0.5 text-[10px] font-semibold uppercase ${statusBadgeClasses(
                          cand.flightStatus
                        )}`}
                      >
                        {cand.flightStatus}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400 font-mono">
                      <span>Origin date: {cand.originLocalDate}</span>
                      <span>·</span>
                      <span>
                        Sched OUT{" "}
                        {formatLocalTime(cand.times.gateOut.scheduled, cand.originTimezone)}{" "}
                        ({cand.originIata})
                      </span>
                    </div>
                    {cand.statusNote && (
                      <div className="text-[11px] text-amber-300/90">
                        {cand.statusNote}
                      </div>
                    )}
                    <div className="flex items-center justify-between text-[10px] font-mono text-slate-500">
                      <span className="truncate">{cand.instanceId}</span>
                      <span className="text-sky-400 font-sans font-semibold shrink-0 ml-2 inline-flex items-center gap-0.5">
                        Track <ArrowRight className="h-3 w-3" />
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Expandable Custom Origin/Destination Selector */}
          {showCustomRoute && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-800 bg-[#070D19] p-2.5 animate-fade-in">
              <span className="text-xs text-slate-400 px-1">Custom flight route:</span>
              <select
                value={customOrigin}
                onChange={(e) => setCustomOrigin(e.target.value)}
                aria-label="Origin airport"
                className="rounded-lg border border-slate-700 bg-[#0E1729] px-2.5 py-1.5 text-xs text-slate-100 focus:border-sky-500 focus:outline-none"
              >
                {AIRPORTS.map((a) => (
                  <option key={a.code} value={a.code}>
                    {a.code} — {a.city} ({a.country})
                  </option>
                ))}
              </select>
              <span className="text-slate-500 text-xs">→</span>
              <select
                value={customDest}
                onChange={(e) => setCustomDest(e.target.value)}
                aria-label="Destination airport"
                className="rounded-lg border border-slate-700 bg-[#0E1729] px-2.5 py-1.5 text-xs text-slate-100 focus:border-sky-500 focus:outline-none"
              >
                {AIRPORTS.map((a) => (
                  <option key={a.code} value={a.code}>
                    {a.code} — {a.city} ({a.country})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  const custom = flightLookupEngine.createCustomRouteInstance(
                    flightInput || "WS 101",
                    customOrigin,
                    customDest,
                    dateInput || undefined
                  );
                  if (custom) lockOntoFlightInstance(custom);
                }}
                className="rounded-lg bg-sky-500/20 border border-sky-500/40 px-3 py-1.5 text-xs font-semibold text-sky-300 hover:bg-sky-500/30 btn-interactive"
              >
                Apply Custom Route
              </button>
            </div>
          )}

          {/* Quick-Pick Demo Flights */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <span className="shrink-0 text-[11px] font-medium text-slate-500 mr-1">
              Try flights:
            </span>
            {QUICK_PICKS.map((qp) => {
              const isSelected =
                activeInstance.marketing.display.replace(/\s+/g, "") ===
                qp.query.replace(/\s+/g, "");
              return (
                <button
                  key={qp.query}
                  type="button"
                  onClick={() => {
                    setFlightInput(qp.query);
                    setShowCustomRoute(false);
                    runDiscovery(qp.query, { date: dateInput || undefined });
                  }}
                  className={`shrink-0 rounded-lg border px-2.5 py-1 text-[11px] font-mono transition-all btn-interactive ${
                    isSelected
                      ? "border-sky-400/60 bg-sky-500/20 text-sky-200 font-semibold"
                      : "border-slate-800 bg-[#0E1729] text-slate-400 hover:border-slate-700 hover:text-slate-200"
                  }`}
                >
                  {qp.label} <span className="text-slate-500">{qp.sub}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Main Split Workspace */}
      <main className="mx-auto grid w-full max-w-[1600px] flex-1 grid-cols-1 gap-4 p-4 lg:grid-cols-12">
        {/* Left/Center: Interactive Satellite Map + Telemetry + Offline Downloader */}
        <div className="flex flex-col gap-3 lg:col-span-8">
          {/* Active Flight Identity, Codeshare, Diversion & Instance Lock Strip */}
          <div className="rounded-2xl border border-slate-800/80 bg-[#0E1729] px-4 py-3 space-y-2.5 animate-fade-in">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-sm font-bold text-sky-400">
                  {activeInstance.marketing.display}
                </span>
                <span
                  className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold uppercase ${statusBadgeClasses(
                    activeInstance.flightStatus
                  )}`}
                >
                  {activeInstance.flightStatus}
                </span>
                {activeInstance.dataSource === "aeroapi" && (
                  <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/35 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase text-emerald-300">
                    FlightAware
                  </span>
                )}
                <span className="font-mono text-xs text-slate-200 font-semibold">
                  {activeInstance.originIata} → {activeInstance.destinationIata}
                  {activeInstance.divertedToIata && (
                    <span className="ml-1.5 text-rose-300">
                      (Diverted → {activeInstance.divertedToIata})
                    </span>
                  )}
                </span>
                {activeInstance.isCodeshare && (
                  <span className="inline-flex items-center gap-1 rounded-md border border-indigo-400/40 bg-indigo-500/15 px-2 py-0.5 text-[11px] font-medium text-indigo-200">
                    <Radio className="h-3 w-3" />
                    Operated by {activeInstance.operating.airlineName}{" "}
                    <span className="font-mono font-semibold">
                      {activeInstance.operating.display}
                    </span>
                  </span>
                )}
              </div>

              {/* Immutable instanceId & Refresh Button */}
              <div className="flex items-center gap-2">
                <span
                  title={`Locked to immutable instanceId: ${activeInstance.instanceId} | ATC ${activeInstance.atcCallsign}`}
                  className="hidden xl:inline-block rounded-lg border border-slate-800 bg-[#070D19] px-2 py-1 font-mono text-[10px] text-slate-400"
                >
                  {activeInstance.atcCallsign} · {activeInstance.instanceId}
                </span>
                <button
                  type="button"
                  onClick={handleRefreshByInstanceId}
                  disabled={refreshingInstance}
                  title="Refresh live operational status by immutable instanceId"
                  className="flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-[#070D19] px-2.5 py-1 text-[11px] font-medium text-slate-300 hover:border-sky-500/50 hover:text-sky-200 btn-interactive"
                >
                  <RefreshCw
                    className={`h-3 w-3 ${refreshingInstance ? "animate-spin text-sky-400" : ""}`}
                  />
                  <span>
                    Refresh{lookupMeta.ttlSeconds ? ` (TTL ${lookupMeta.ttlSeconds}s)` : ""}
                  </span>
                </button>
              </div>
            </div>

            {/* Diversion Preservation Alert */}
            {activeInstance.divertedToIata && (
              <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs text-rose-200">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-rose-400" />
                <span>
                  Diverted to{" "}
                  <strong className="font-mono">{activeInstance.divertedToIata}</strong>{" "}
                  ({activeInstance.divertedTo?.city}). Original scheduled destination{" "}
                  <strong className="font-mono">{activeInstance.destinationIata}</strong>{" "}
                  is preserved.
                </span>
              </div>
            )}

            {/* Gate (OUT/IN) & Runway (OFF/ON) Times with Scheduled / Est / Actual */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-0.5 font-mono text-[11px]">
              <div className="rounded-lg border border-slate-800/80 bg-[#070D19] px-2.5 py-1.5">
                <div className="text-[9px] uppercase text-slate-500">
                  Gate OUT ({activeInstance.originIata})
                </div>
                <div className="text-slate-100 font-semibold">
                  {formatLocalTime(
                    activeInstance.times.gateOut.actual ??
                      activeInstance.times.gateOut.estimated ??
                      activeInstance.times.gateOut.scheduled,
                    activeInstance.originTimezone
                  )}
                  <span className="ml-1.5 text-[10px] font-normal text-slate-400">
                    {activeInstance.times.gateOut.actual
                      ? "ACT"
                      : activeInstance.times.gateOut.estimated !==
                        activeInstance.times.gateOut.scheduled
                      ? "EST"
                      : "SCHED"}
                  </span>
                </div>
              </div>

              <div className="rounded-lg border border-slate-800/80 bg-[#070D19] px-2.5 py-1.5">
                <div className="text-[9px] uppercase text-slate-500">
                  Runway OFF ({activeInstance.originIata})
                </div>
                <div className="text-slate-100 font-semibold">
                  {formatLocalTime(
                    activeInstance.times.runwayOff.actual ??
                      activeInstance.times.runwayOff.estimated ??
                      activeInstance.times.runwayOff.scheduled,
                    activeInstance.originTimezone
                  )}
                  <span className="ml-1.5 text-[10px] font-normal text-slate-400">
                    {activeInstance.times.runwayOff.actual ? "ACT" : "EST"}
                  </span>
                </div>
              </div>

              <div className="rounded-lg border border-slate-800/80 bg-[#070D19] px-2.5 py-1.5">
                <div className="text-[9px] uppercase text-slate-500">
                  Runway ON ({mapDestination.code})
                </div>
                <div className="text-slate-100 font-semibold">
                  {formatLocalTime(
                    activeInstance.times.runwayOn.actual ??
                      activeInstance.times.runwayOn.estimated ??
                      activeInstance.times.runwayOn.scheduled,
                    mapDestination.ianaTimezone
                  )}
                  <span className="ml-1.5 text-[10px] font-normal text-slate-400">
                    {activeInstance.times.runwayOn.actual ? "ACT" : "EST"}
                  </span>
                </div>
              </div>

              <div className="rounded-lg border border-slate-800/80 bg-[#070D19] px-2.5 py-1.5">
                <div className="text-[9px] uppercase text-slate-500">
                  Gate IN ({mapDestination.code})
                </div>
                <div className="text-slate-100 font-semibold">
                  {formatLocalTime(
                    activeInstance.times.gateIn.actual ??
                      activeInstance.times.gateIn.estimated ??
                      activeInstance.times.gateIn.scheduled,
                    mapDestination.ianaTimezone
                  )}
                  <span className="ml-1.5 text-[10px] font-normal text-slate-400">
                    {activeInstance.times.gateIn.actual ? "ACT" : "EST"}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Map Container with Floating Telemetry HUD */}
          <div
            ref={mapContainerRef}
            className={
              isMapFullscreen
                ? "fixed inset-0 z-[1000] h-screen w-screen bg-[#060B14] animate-fade-in"
                : "relative h-[440px] sm:h-[510px] lg:h-[540px] w-full animate-fade-in"
            }
          >
            <OfflineSatelliteMap
              origin={activeInstance.origin}
              destination={mapDestination}
              pathPoints={pathPoints}
              currentPoint={currentPoint}
              gpsOverride={gpsOverride}
              seatSide={seatSide}
              landmarks={routeLandmarks}
              routeFeatures={visibleRouteFeatures}
              selectedLandmarkId={selectedLandmarkId}
              onSelectLandmark={(id) => {
                setSelectedLandmarkId(id);
                setActiveTab("window");
              }}
              airplaneMode={effectiveOffline}
              followAircraft={followAircraft}
              cacheVersion={cacheVersion}
              isFullscreen={isMapFullscreen}
            />

            {/* Top-Left Telemetry Overlay */}
            <div className="pointer-events-none absolute left-14 top-3 z-[500] flex flex-wrap items-center gap-2">
              <div className="pointer-events-auto flex items-center gap-3 rounded-xl border border-slate-700/70 bg-[#070D19]/88 px-3.5 py-2 backdrop-blur-md shadow-xl font-mono text-[11px]">
                <div>
                  <div className="text-[9px] uppercase text-slate-500">Alt</div>
                  <div className="text-slate-100">
                    {currentPoint.altitudeFt.toLocaleString()} ft
                  </div>
                </div>
                <div>
                  <div className="text-[9px] uppercase text-slate-500">GS</div>
                  <div className="text-slate-100">
                    {currentPoint.groundspeedKts} kts
                  </div>
                </div>
                <div>
                  <div className="text-[9px] uppercase text-slate-500">HDG</div>
                  <div className="text-slate-100">
                    {Math.round(currentPoint.bearing).toString().padStart(3, "0")}°
                  </div>
                </div>
                <div>
                  <div className="text-[9px] uppercase text-slate-500">Dist</div>
                  <div className="text-slate-100">
                    {distanceKm.toLocaleString()} km
                  </div>
                </div>
              </div>

              {activeOfflinePack && (
                <div className="pointer-events-auto flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-950/85 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-300 backdrop-blur-md shadow-lg">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>
                    Offline Ready ({formatBytes(activeOfflinePack.totalBytes)})
                  </span>
                </div>
              )}
            </div>

            {/* Top-Right Map Controls (Cities, Water, Follow Plane & Full Screen) */}
            <div className="absolute right-3 top-3 z-[500] flex flex-wrap items-center justify-end gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => setShowRouteCities((v) => !v)}
                title="Toggle city markers along the flight path"
                className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-medium backdrop-blur-md shadow-lg btn-interactive ${
                  showRouteCities
                    ? "border-amber-400/50 bg-amber-500/20 text-amber-100"
                    : "border-slate-700/70 bg-[#070D19]/88 text-slate-400 hover:border-slate-600"
                }`}
              >
                <span className="h-2 w-2 rounded-full bg-amber-400" />
                <span className="hidden md:inline">Cities</span>
                <span className="font-mono text-[10px] opacity-80">{routeCityCount}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowRouteWater((v) => !v)}
                title="Toggle large bodies of water along the flight path"
                className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-medium backdrop-blur-md shadow-lg btn-interactive ${
                  showRouteWater
                    ? "border-sky-400/50 bg-sky-500/20 text-sky-100"
                    : "border-slate-700/70 bg-[#070D19]/88 text-slate-400 hover:border-slate-600"
                }`}
              >
                <Waves className="h-3.5 w-3.5 text-sky-400" />
                <span className="hidden md:inline">Water</span>
                <span className="font-mono text-[10px] opacity-80">{routeWaterCount}</span>
              </button>

              <button
                type="button"
                onClick={() => setFollowAircraft((v) => !v)}
                className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium backdrop-blur-md shadow-lg btn-interactive ${
                  followAircraft
                    ? "border-sky-400/60 bg-sky-500/25 text-sky-100"
                    : "border-slate-700/70 bg-[#070D19]/88 text-slate-300 hover:border-slate-600"
                }`}
              >
                <Crosshair className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">
                  {followAircraft ? "Following Plane" : "Follow Plane"}
                </span>
              </button>

              <button
                type="button"
                onClick={toggleMapFullscreen}
                aria-label={isMapFullscreen ? "Exit full screen map" : "View map full screen"}
                title={isMapFullscreen ? "Exit Full Screen (Esc)" : "Full Screen Map"}
                className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium backdrop-blur-md shadow-lg btn-interactive ${
                  isMapFullscreen
                    ? "border-sky-400/60 bg-sky-500/25 text-sky-100"
                    : "border-slate-700/70 bg-[#070D19]/88 text-slate-300 hover:border-slate-600"
                }`}
              >
                {isMapFullscreen ? (
                  <>
                    <Minimize2 className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Exit Full Screen</span>
                  </>
                ) : (
                  <>
                    <Maximize2 className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Full Screen</span>
                  </>
                )}
              </button>
            </div>

            {/* Full-Screen Floating Progress & Window Controls */}
            {isMapFullscreen && (
              <div className="absolute bottom-4 right-3 z-[500] hidden sm:flex items-center gap-3 rounded-xl border border-slate-700/70 bg-[#070D19]/90 px-3.5 py-2.5 backdrop-blur-md shadow-2xl animate-fade-up">
                <div className="flex items-center gap-1 rounded-lg border border-slate-700/80 bg-[#0A1222] p-0.5">
                  <button
                    type="button"
                    onClick={() => setSeatSide("left")}
                    className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-all ${
                      seatSide === "left"
                        ? "bg-sky-500 text-slate-950"
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    Left (A)
                  </button>
                  <button
                    type="button"
                    onClick={() => setSeatSide("right")}
                    className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-all ${
                      seatSide === "right"
                        ? "bg-amber-400 text-slate-950"
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    Right (F)
                  </button>
                </div>
                <div className="flex items-center gap-2 font-mono text-[11px] text-slate-200">
                  <span className="text-sky-400 font-bold">{activeInstance.originIata}</span>
                  <input
                    type="range"
                    min={0}
                    max={1000}
                    value={Math.round(progress * 1000)}
                    onChange={(e) => {
                      setTrackingMode("manual");
                      setProgress(Number(e.target.value) / 1000);
                    }}
                    aria-label="Flight progress scrubber"
                    className="w-36 accent-sky-400"
                  />
                  <span className="text-emerald-400 font-bold">{mapDestination.code}</span>
                  <span className="text-slate-400">{Math.round(progress * 100)}%</span>
                </div>
              </div>
            )}

            {/* Floating Live Window Spotlight Banner */}
            {visibleNowLandmarks.length > 0 && (
              <div className="absolute bottom-4 left-3 right-3 sm:right-auto sm:max-w-sm z-[500] animate-fade-up">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedLandmarkId(visibleNowLandmarks[0].landmark.id);
                    setActiveTab("window");
                  }}
                  className="w-full text-left rounded-xl border border-sky-400/45 bg-[#070D19]/92 p-3 backdrop-blur-md shadow-2xl hover:border-sky-300/70 btn-interactive"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-sky-400">
                      <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
                      Out your {seatSide} window now
                    </span>
                    <span className="font-mono text-[10px] text-slate-400">
                      {visibleNowLandmarks[0].clockPosition} ·{" "}
                      {visibleNowLandmarks[0].crossTrackKm} km
                    </span>
                  </div>
                  <div className="text-sm font-semibold text-slate-100">
                    {visibleNowLandmarks[0].landmark.name}
                  </div>
                  <p className="mt-0.5 text-xs text-slate-300 line-clamp-2">
                    {visibleNowLandmarks[0].landmark.spotterTip}
                  </p>
                </button>
              </div>
            )}
          </div>

          {/* Flight Progress Controls & Offline Pack Action Bar */}
          <div className="rounded-2xl border border-slate-800/80 bg-[#0E1729] p-4 space-y-4 animate-fade-up">
            {/* Timeline Scrubber */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 font-mono">
                  <span className="font-semibold text-sky-400">
                    {activeInstance.originIata}
                  </span>
                  <span className="text-slate-400">
                    T+{formatDuration(currentPoint.elapsedMin)}
                  </span>
                </div>

                {/* Tracking Mode Switcher */}
                <div className="flex items-center gap-1 rounded-xl border border-slate-800 bg-[#070D19] p-1">
                  <button
                    type="button"
                    onClick={() =>
                      setTrackingMode((m) => (m === "sim" ? "manual" : "sim"))
                    }
                    className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-all ${
                      trackingMode === "sim"
                        ? "bg-sky-500 text-slate-950"
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    {trackingMode === "sim" ? (
                      <Pause className="h-3 w-3" />
                    ) : (
                      <Play className="h-3 w-3" />
                    )}
                    Preview
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (trackingMode !== "live") {
                        setDepartureTimeMs(
                          Date.now() - currentPoint.elapsedMin * 60 * 1000
                        );
                        setTrackingMode("live");
                      } else {
                        setTrackingMode("manual");
                      }
                    }}
                    className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-all ${
                      trackingMode === "live"
                        ? "bg-emerald-500 text-slate-950"
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    <Clock className="h-3 w-3" />
                    Live Clock
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setTrackingMode((m) => (m === "gps" ? "manual" : "gps"))
                    }
                    className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-all ${
                      trackingMode === "gps"
                        ? "bg-amber-400 text-slate-950"
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    <Navigation className="h-3 w-3" />
                    GPS
                  </button>
                </div>

                <div className="flex items-center gap-2 font-mono">
                  <span className="text-slate-400">
                    -{formatDuration(remainingMin)}
                  </span>
                  <span className="font-semibold text-emerald-400">
                    {mapDestination.code}
                  </span>
                </div>
              </div>

              {/* Scrubber with Landmark Ticks */}
              <div className="relative pt-1 pb-2">
                <input
                  type="range"
                  min={0}
                  max={1000}
                  value={Math.round(progress * 1000)}
                  onChange={(e) => {
                    if (trackingMode === "sim" || trackingMode === "live") {
                      setTrackingMode("manual");
                    }
                    setProgress(Number(e.target.value) / 1000);
                  }}
                  aria-label="Flight progress timeline"
                  className="flight-scrubber w-full"
                />
                <div className="pointer-events-none relative h-2 mt-0.5">
                  {routeLandmarks.map((item) => {
                    const isMine =
                      item.side === seatSide || item.side === "below";
                    return (
                      <div
                        key={item.landmark.id}
                        style={{ left: `${item.progress * 100}%` }}
                        className={`absolute top-0 h-1.5 w-1.5 -translate-x-1/2 rounded-full ${
                          isMine ? "bg-sky-400" : "bg-slate-600"
                        }`}
                      />
                    );
                  })}
                </div>
              </div>

              {gpsStatus && (
                <div className="text-[11px] font-mono text-amber-300">
                  {gpsStatus}
                </div>
              )}
            </div>

            {/* Offline Download & Cloud Save Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadOfflinePack}
                  disabled={effectiveOffline && !downloading}
                  className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold shadow-lg btn-interactive disabled:opacity-50 ${
                    downloading
                      ? "bg-amber-500 text-slate-950"
                      : activeOfflinePack
                      ? "bg-emerald-500/20 border border-emerald-500/45 text-emerald-300 hover:bg-emerald-500/30"
                      : "bg-sky-500 text-slate-950 shadow-sky-500/20 hover:bg-sky-400"
                  }`}
                >
                  {downloading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>
                        Caching Satellite Corridor (
                        {downloadProgress?.completed ?? 0}/
                        {downloadProgress?.total ?? 0}) · Cancel
                      </span>
                    </>
                  ) : activeOfflinePack ? (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      <span>
                        Refresh Offline Satellite Map (
                        {formatBytes(activeOfflinePack.totalBytes)})
                      </span>
                    </>
                  ) : (
                    <>
                      <Download className="h-4 w-4" />
                      <span>Download Offline Satellite Map</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleSaveToCloud}
                  disabled={savingCloud || effectiveOffline}
                  className="flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-[#070D19] px-3.5 py-2.5 text-xs font-medium text-slate-200 hover:border-sky-500/50 disabled:opacity-50 btn-interactive"
                >
                  {savingCloud ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-sky-400" />
                  ) : (
                    <Bookmark className="h-3.5 w-3.5 text-sky-400" />
                  )}
                  <span>{user ? "Save to Flight Deck" : "Sign In to Sync"}</span>
                </button>
              </div>

              {cloudStatus && (
                <span className="text-xs text-sky-300 animate-fade-in">
                  {cloudStatus}
                </span>
              )}
            </div>

            {/* Download Progress Bar */}
            {downloading && downloadProgress && downloadProgress.total > 0 && (
              <div className="space-y-1.5 animate-fade-in">
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-sky-500 to-cyan-300 transition-all duration-150"
                    style={{
                      width: `${Math.round(
                        (downloadProgress.completed / downloadProgress.total) * 100
                      )}%`,
                    }}
                  />
                </div>
                <div className="flex justify-between font-mono text-[11px] text-slate-400">
                  <span>
                    {downloadProgress.completed} / {downloadProgress.total} satellite
                    tiles
                  </span>
                  <span>{formatBytes(downloadProgress.bytesDownloaded)} stored</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Out Your Window HUD / AI Guide / Saved Packs */}
        <aside className="flex flex-col rounded-2xl border border-slate-800/80 bg-[#0E1729] overflow-hidden lg:col-span-4 lg:max-h-[850px]">
          {/* Sidebar Tabs */}
          <div className="grid grid-cols-3 border-b border-slate-800 bg-[#0A1222] p-1.5 gap-1">
            <button
              type="button"
              onClick={() => setActiveTab("window")}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition-all ${
                activeTab === "window"
                  ? "bg-sky-500/20 text-sky-300 border border-sky-500/35"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Compass className="h-3.5 w-3.5" />
              <span>Window ({routeLandmarks.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("ai")}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition-all ${
                activeTab === "ai"
                  ? "bg-sky-500/20 text-sky-300 border border-sky-500/35"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>AI Guide</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("saved")}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition-all ${
                activeTab === "saved"
                  ? "bg-sky-500/20 text-sky-300 border border-sky-500/35"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <HardDrive className="h-3.5 w-3.5" />
              <span>Packs ({offlinePacks.length})</span>
            </button>
          </div>

          {/* Tab 1: Out Your Window */}
          {activeTab === "window" && (
            <div className="flex flex-1 flex-col overflow-y-auto p-4 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-slate-100">
                    Corridor Landmarks
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    Showing sights within 260 km of {activeInstance.originIata}→
                    {mapDestination.code}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setFilterWindowOnly((v) => !v)}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium btn-interactive ${
                    filterWindowOnly
                      ? "border-sky-400/50 bg-sky-500/15 text-sky-300"
                      : "border-slate-700 bg-[#070D19] text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {filterWindowOnly
                    ? `${seatSide === "left" ? "Left" : "Right"} Only`
                    : "All Sides"}
                </button>
              </div>

              {filteredLandmarks.length === 0 ? (
                <div className="rounded-xl border border-slate-800 bg-[#070D19] p-5 text-center space-y-2">
                  <Compass className="mx-auto h-6 w-6 text-slate-500" />
                  <p className="text-xs text-slate-300 font-medium">
                    No cataloged landmarks on this side of the corridor.
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Switch to &ldquo;All Sides&rdquo; or use the satellite map directly to explore terrain and coastlines below.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredLandmarks.map((item) => {
                    const isSelected = selectedLandmarkId === item.landmark.id;
                    const isMyWindow =
                      item.side === seatSide || item.side === "below";
                    const isNow =
                      isMyWindow &&
                      progress >= item.windowStartProgress &&
                      progress <= item.windowEndProgress;

                    return (
                      <div
                        key={item.landmark.id}
                        onClick={() => setSelectedLandmarkId(item.landmark.id)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            setSelectedLandmarkId(item.landmark.id);
                          }
                        }}
                        className={`cursor-pointer rounded-xl border p-3.5 card-interactive ${
                          isSelected
                            ? "border-amber-400/60 bg-amber-500/10"
                            : isNow
                            ? "border-sky-400/60 bg-sky-500/10"
                            : "border-slate-800/90 bg-[#070D19]/80 hover:border-slate-700"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span
                              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${
                                isNow
                                  ? "bg-sky-500/25 text-sky-300"
                                  : "bg-slate-800 text-slate-400"
                              }`}
                            >
                              <CategoryIcon category={item.landmark.category} />
                            </span>
                            <div>
                              <h3 className="text-xs font-semibold text-slate-100">
                                {item.landmark.name}
                              </h3>
                              <p className="text-[11px] text-slate-400">
                                {item.landmark.region} ·{" "}
                                {categoryLabel(item.landmark.category)}
                                {item.landmark.elevationM
                                  ? ` · ${item.landmark.elevationM.toLocaleString()}m`
                                  : ""}
                              </p>
                            </div>
                          </div>

                          <span
                            className={`shrink-0 rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                              item.side === "below"
                                ? "bg-emerald-500/20 text-emerald-300"
                                : item.side === seatSide
                                ? "bg-sky-500/20 text-sky-300"
                                : "bg-slate-800 text-slate-400"
                            }`}
                          >
                            {item.side === "below"
                              ? "Below"
                              : `${item.side} · ${item.clockPosition}`}
                          </span>
                        </div>

                        <p className="mt-2 text-xs text-slate-300 leading-relaxed">
                          {item.landmark.spotterTip}
                        </p>

                        <div className="mt-2.5 flex items-center justify-between text-[11px] font-mono text-slate-400">
                          <span>
                            T+{formatDuration(item.etaMinutes)} ·{" "}
                            {item.crossTrackKm} km off-track
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setTrackingMode("manual");
                              setProgress(item.progress);
                              setSelectedLandmarkId(item.landmark.id);
                            }}
                            className="text-sky-400 hover:text-sky-300 font-sans font-semibold"
                          >
                            Jump to sight →
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Tab 2: AI Window-Seat Guide */}
          {activeTab === "ai" && (
            <div className="flex flex-1 flex-col overflow-y-auto p-4 space-y-4">
              <div>
                <h2 className="text-sm font-semibold text-slate-100">
                  AI Window-Seat Field Guide
                </h2>
                <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                  Generate a concise spotting guide tailored to your{" "}
                  <span className="text-slate-200 font-medium">
                    {seatSide === "left" ? "Left (A)" : "Right (F)"} window
                  </span>{" "}
                  on {activeInstance.operating.display}. Once generated, it caches
                  inside your offline flight pack for zero-internet reading.
                </p>
              </div>

              {!user && (
                <div className="rounded-xl border border-sky-500/35 bg-sky-500/10 p-3.5 space-y-2.5">
                  <p className="text-xs text-sky-100">
                    Sign in to generate personalized AI Window-Seat Guides and
                    sync them to your Flight Deck.
                  </p>
                  <button
                    type="button"
                    onClick={() => setAuthModalOpen(true)}
                    className="rounded-lg bg-sky-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-400 btn-interactive"
                  >
                    Sign In or Create Account
                  </button>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleGenerateAiGuide("summarize")}
                  disabled={aiLoading || effectiveOffline}
                  className="flex items-center justify-center gap-1.5 rounded-xl bg-sky-500 px-3 py-2.5 text-xs font-semibold text-slate-950 hover:bg-sky-400 disabled:opacity-50 btn-interactive"
                >
                  {aiLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  Full Window Brief
                </button>
                <button
                  type="button"
                  onClick={() => handleGenerateAiGuide("extract")}
                  disabled={aiLoading || effectiveOffline}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-[#070D19] px-3 py-2.5 text-xs font-semibold text-slate-200 hover:border-sky-500/50 disabled:opacity-50 btn-interactive"
                >
                  <Clock className="h-3.5 w-3.5 text-sky-400" />
                  Quick Timeline
                </button>
              </div>

              {aiError && (
                <div className="rounded-xl border border-amber-500/45 bg-amber-500/10 p-3.5 flex items-start gap-2.5 animate-fade-in">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400 mt-0.5" />
                  <div className="space-y-1">
                    <div className="text-xs font-semibold text-amber-200">
                      {aiError.code === "ai_disabled"
                        ? "AI Guide Disabled"
                        : aiError.code === "quota_exceeded" ||
                          aiError.code === "platform_quota_exceeded"
                        ? "AI Quota Reached"
                        : aiError.code === "rate_limited" ||
                          aiError.code === "concurrency_limited"
                        ? "Temporarily Rate Limited"
                        : "AI Guide Unavailable"}
                    </div>
                    <p className="text-xs text-amber-100/80 leading-relaxed">
                      {aiError.message}
                    </p>
                  </div>
                </div>
              )}

              {aiBrief ? (
                <div className="rounded-xl border border-slate-700/70 bg-[#070D19] p-4 space-y-2 animate-fade-up">
                  <div className="flex items-center justify-between text-[11px] font-mono text-sky-400">
                    <span>
                      {activeInstance.operating.display} · {seatSide.toUpperCase()} WINDOW
                    </span>
                    {activeOfflinePack && (
                      <span className="text-emerald-400">Cached Offline</span>
                    )}
                  </div>
                  <div className="whitespace-pre-wrap text-xs text-slate-200 leading-relaxed">
                    {aiBrief}
                  </div>
                </div>
              ) : (
                !aiError && (
                  <div className="rounded-xl border border-dashed border-slate-800 bg-[#070D19]/50 p-5 text-center text-xs text-slate-500">
                    No AI guide generated yet for this flight. Generate one
                    before takeoff so it stays cached for offline reading.
                  </div>
                )
              )}
            </div>
          )}

          {/* Tab 3: Offline Packs & Cloud-Synced Flights */}
          {activeTab === "saved" && (
            <div className="flex flex-1 flex-col overflow-y-auto p-4 space-y-5">
              {/* Local IndexedDB Offline Packs */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-400">
                    <HardDrive className="h-3.5 w-3.5" />
                    On-Device Offline Packs
                  </h2>
                  <span className="font-mono text-[11px] text-slate-400">
                    {formatBytes(cacheStats.totalBytes)}
                  </span>
                </div>

                {offlinePacks.length === 0 ? (
                  <div className="rounded-xl border border-slate-800 bg-[#070D19] p-4 text-xs text-slate-400">
                    No offline satellite packs downloaded yet. Click{" "}
                    <span className="text-sky-300 font-medium">
                      Download Offline Satellite Map
                    </span>{" "}
                    below the map before boarding.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {offlinePacks.map((pack) => (
                      <div
                        key={pack.id}
                        className="rounded-xl border border-slate-800 bg-[#070D19] p-3 flex items-center justify-between gap-2 card-interactive"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            const custom =
                              flightLookupEngine.createCustomRouteInstance(
                                pack.flightNumber,
                                pack.origin.code,
                                pack.destination.code
                              );
                            if (custom) {
                              lockOntoFlightInstance(
                                {
                                  ...custom,
                                  instanceId: pack.instanceId ?? pack.id,
                                  durationMinutes: pack.durationMinutes,
                                },
                                pack.aiBrief
                              );
                            }
                            setSeatSide(pack.seatSide);
                            setActiveTab("window");
                          }}
                          className="text-left flex-1 min-w-0"
                        >
                          <div className="flex items-center gap-2 font-mono text-xs font-semibold text-slate-100">
                            <span className="text-sky-400">
                              {pack.flightNumber}
                            </span>
                            <span>
                              {pack.origin.code}→{pack.destination.code}
                            </span>
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-400">
                            {pack.tileCount} tiles · {formatBytes(pack.totalBytes)} ·{" "}
                            {pack.seatSide} window
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteOfflinePack(pack.id);
                            await refreshOfflineStorage();
                          }}
                          aria-label={`Remove offline pack ${pack.flightNumber}`}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-500/15 hover:text-rose-300 btn-interactive"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Cloud-Synced Flights (Neon Postgres) */}
              <div className="space-y-2.5 border-t border-slate-800 pt-4">
                <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-400">
                  <Cloud className="h-3.5 w-3.5" />
                  Cloud-Synced Flight Deck
                </h2>

                {!user ? (
                  <div className="rounded-xl border border-slate-800 bg-[#070D19] p-4 space-y-2">
                    <p className="text-xs text-slate-400">
                      Sign in to sync your upcoming flights and AI window briefs
                      across devices.
                    </p>
                    <button
                      type="button"
                      onClick={() => setAuthModalOpen(true)}
                      className="rounded-lg bg-sky-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-400 btn-interactive"
                    >
                      Sign In
                    </button>
                  </div>
                ) : cloudFlights.length === 0 ? (
                  <div className="rounded-xl border border-slate-800 bg-[#070D19] p-4 text-xs text-slate-400">
                    No cloud-saved flights yet. Use &ldquo;Save to Flight Deck&rdquo;
                    to store routes in your account.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {cloudFlights.map((cf) => (
                      <div
                        key={cf.id}
                        className="rounded-xl border border-slate-800 bg-[#070D19] p-3 flex items-center justify-between gap-2 card-interactive"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            const custom =
                              flightLookupEngine.createCustomRouteInstance(
                                cf.flight_number,
                                cf.origin_code,
                                cf.destination_code
                              );
                            if (custom) {
                              lockOntoFlightInstance(
                                {
                                  ...custom,
                                  instanceId: cf.instance_id ?? custom.instanceId,
                                  durationMinutes: cf.duration_minutes,
                                },
                                cf.ai_brief
                              );
                            }
                            setSeatSide(cf.seat_side === "right" ? "right" : "left");
                            setActiveTab("window");
                          }}
                          className="text-left flex-1 min-w-0"
                        >
                          <div className="flex items-center gap-2 font-mono text-xs font-semibold text-slate-100">
                            <span className="text-sky-400">
                              {cf.flight_number}
                            </span>
                            <span>
                              {cf.origin_code}→{cf.destination_code}
                            </span>
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-400">
                            {cf.distance_km.toLocaleString()} km ·{" "}
                            {formatDuration(cf.duration_minutes)} · {cf.seat_side}{" "}
                            window
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCloudFlight(cf.id)}
                          aria-label={`Delete saved flight ${cf.flight_number}`}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-500/15 hover:text-rose-300 btn-interactive"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </aside>
      </main>

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={() => {
          sessionHook.refetch();
          refreshCloudFlights();
        }}
      />
    </div>
  );
}
