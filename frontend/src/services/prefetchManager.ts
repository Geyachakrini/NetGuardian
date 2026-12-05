import { apiClient } from "./api";
import type { NetworkMode, PrefetchPlanResponse, ResourceItem } from "../types";

const CACHE_NAME = "netguardian-resources-v1";
const META_STORAGE_KEY = "netguardian_prefetched_meta_v1";

export interface CachedResourceRecord {
  id: string;
  size_kb: number;
  cached_at: number;
  expires_at: number;
}

function readMetaMap(): Record<string, CachedResourceRecord> {
  try {
    const raw = localStorage.getItem(META_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, CachedResourceRecord>;
    const now = Date.now();
    const valid: Record<string, CachedResourceRecord> = {};
    for (const [key, entry] of Object.entries(parsed)) {
      if (entry.expires_at > now) {
        valid[key] = entry;
      }
    }
    return valid;
  } catch {
    return {};
  }
}

function writeMetaMap(map: Record<string, CachedResourceRecord>): void {
  try {
    localStorage.setItem(META_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function getCachedResourceIds(): string[] {
  return Object.keys(readMetaMap());
}

export function getCachedUsageKb(): number {
  const map = readMetaMap();
  return Object.values(map).reduce((sum, item) => sum + item.size_kb, 0);
}

export async function clearPrefetchCache(): Promise<void> {
  try {
    localStorage.removeItem(META_STORAGE_KEY);
    if (typeof caches !== "undefined") {
      await caches.delete(CACHE_NAME);
    }
  } catch {
    // Ignore in restricted environments
  }
}

async function fetchAndStoreResource(resource: ResourceItem): Promise<boolean> {
  try {
    const res = await fetch(resource.url);
    if (!res.ok) return false;
    if (typeof caches !== "undefined") {
      const cache = await caches.open(CACHE_NAME);
      await cache.put(resource.url, res.clone());
    } else {
      await res.text();
    }
    const meta = readMetaMap();
    const now = Date.now();
    meta[resource.id] = {
      id: resource.id,
      size_kb: resource.size_kb,
      cached_at: now,
      expires_at: now + resource.ttl_seconds * 1000,
    };
    writeMetaMap(meta);
    return true;
  } catch {
    return false;
  }
}

export async function executeSmartPrefetch(
  mode: NetworkMode,
  maxBudgetKb = 3000
): Promise<{ plan: PrefetchPlanResponse; newlyCachedCount: number }> {
  const cachedIds = getCachedResourceIds();
  const plan = await apiClient.planPrefetch({
    mode,
    max_budget_kb: maxBudgetKb,
    already_cached_ids: cachedIds,
  });

  let newlyCachedCount = 0;
  for (const item of plan.items) {
    if (item.action === "prefetch") {
      const ok = await fetchAndStoreResource(item.resource);
      if (ok) {
        newlyCachedCount += 1;
      }
    }
  }

  return { plan, newlyCachedCount };
}
