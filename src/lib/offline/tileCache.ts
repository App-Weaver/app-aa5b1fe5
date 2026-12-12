"use client";

import type { Airport } from "@/lib/flight/airports";
import type { TileCoord, WindowSide } from "@/lib/flight/geodesic";

const DB_NAME = "windowseat-offline-v1";
const DB_VERSION = 1;
const TILE_STORE = "tiles";
const PACK_STORE = "packs";

export interface OfflineFlightPack {
  id: string;
  instanceId?: string;
  flightNumber: string;
  airlineName: string;
  aircraft: string;
  origin: Airport;
  destination: Airport;
  durationMinutes: number;
  distanceKm: number;
  seatSide: WindowSide;
  departureIso: string | null;
  aiBrief: string | null;
  tileCount: number;
  totalBytes: number;
  downloadedAt: string;
  zoomLevels: number[];
}

interface StoredTileRecord {
  key: string;
  blob: Blob;
  size: number;
  cachedAt: number;
}

function openOfflineDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !("indexedDB" in window)) {
      reject(new Error("IndexedDB is not available in this browser."));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(TILE_STORE)) {
        db.createObjectStore(TILE_STORE, { keyPath: "key" });
      }
      if (!db.objectStoreNames.contains(PACK_STORE)) {
        db.createObjectStore(PACK_STORE, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Failed to open IndexedDB"));
  });
}

export async function getCachedTileBlob(
  z: number,
  x: number,
  y: number
): Promise<Blob | null> {
  try {
    const db = await openOfflineDb();
    return await new Promise<Blob | null>((resolve) => {
      const tx = db.transaction(TILE_STORE, "readonly");
      const store = tx.objectStore(TILE_STORE);
      const req = store.get(`${z}/${x}/${y}`);
      req.onsuccess = () => {
        const record = req.result as StoredTileRecord | undefined;
        resolve(record?.blob ?? null);
      };
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function putCachedTileBlob(
  z: number,
  x: number,
  y: number,
  blob: Blob
): Promise<void> {
  const db = await openOfflineDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(TILE_STORE, "readwrite");
    const store = tx.objectStore(TILE_STORE);
    const record: StoredTileRecord = {
      key: `${z}/${x}/${y}`,
      blob,
      size: blob.size,
      cachedAt: Date.now(),
    };
    const req = store.put(record);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export async function saveOfflinePack(pack: OfflineFlightPack): Promise<void> {
  const db = await openOfflineDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(PACK_STORE, "readwrite");
    const store = tx.objectStore(PACK_STORE);
    const req = store.put(pack);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export async function listOfflinePacks(): Promise<OfflineFlightPack[]> {
  try {
    const db = await openOfflineDb();
    return await new Promise<OfflineFlightPack[]>((resolve) => {
      const tx = db.transaction(PACK_STORE, "readonly");
      const store = tx.objectStore(PACK_STORE);
      const req = store.getAll();
      req.onsuccess = () => {
        const packs = (req.result as OfflineFlightPack[]) ?? [];
        packs.sort((a, b) => b.downloadedAt.localeCompare(a.downloadedAt));
        resolve(packs);
      };
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

export async function deleteOfflinePack(id: string): Promise<void> {
  const db = await openOfflineDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(PACK_STORE, "readwrite");
    const store = tx.objectStore(PACK_STORE);
    const req = store.delete(id);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export async function getOfflineCacheStats(): Promise<{
  tileCount: number;
  totalBytes: number;
}> {
  try {
    const db = await openOfflineDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(TILE_STORE, "readonly");
      const store = tx.objectStore(TILE_STORE);
      const req = store.openCursor();
      let tileCount = 0;
      let totalBytes = 0;

      req.onsuccess = () => {
        const cursor = req.result;
        if (cursor) {
          const val = cursor.value as StoredTileRecord;
          tileCount += 1;
          totalBytes += val.size || 0;
          cursor.continue();
        } else {
          resolve({ tileCount, totalBytes });
        }
      };
      req.onerror = () => resolve({ tileCount: 0, totalBytes: 0 });
    });
  } catch {
    return { tileCount: 0, totalBytes: 0 };
  }
}

export interface DownloadProgress {
  completed: number;
  total: number;
  bytesDownloaded: number;
  cachedHits: number;
}

export async function downloadCorridorTiles(
  tiles: TileCoord[],
  onProgress?: (progress: DownloadProgress) => void,
  signal?: AbortSignal
): Promise<DownloadProgress> {
  const total = tiles.length;
  let completed = 0;
  let bytesDownloaded = 0;
  let cachedHits = 0;

  const concurrency = 10;
  let cursor = 0;

  async function worker() {
    while (cursor < tiles.length) {
      if (signal?.aborted) {
        throw new DOMException("Download cancelled", "AbortError");
      }
      const index = cursor++;
      const tile = tiles[index];

      try {
        const existing = await getCachedTileBlob(tile.z, tile.x, tile.y);
        if (existing) {
          cachedHits += 1;
          bytesDownloaded += existing.size;
        } else {
          const res = await fetch(`/api/tiles/${tile.z}/${tile.x}/${tile.y}`, {
            signal,
          });
          if (res.ok) {
            const blob = await res.blob();
            await putCachedTileBlob(tile.z, tile.x, tile.y, blob);
            bytesDownloaded += blob.size;
          }
        }
      } catch (err) {
        if ((err as Error)?.name === "AbortError") throw err;
        // Skip individual failed tile gracefully
      }

      completed += 1;
      onProgress?.({ completed, total, bytesDownloaded, cachedHits });
    }
  }

  const workers = Array.from({ length: Math.min(concurrency, total) }, () =>
    worker()
  );
  await Promise.all(workers);

  return { completed, total, bytesDownloaded, cachedHits };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
