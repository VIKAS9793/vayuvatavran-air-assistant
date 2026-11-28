interface CacheEntry<V> {
  readonly data: V;
  readonly expiresAt: number;
}

/**
 * Memory-bounded in-process key-value cache with time-to-live (TTL) eviction.
 * Prevents unbounded Map growth across long-lived serverless warm instances.
 */
export class TtlBoundedCache<K, V> {
  private readonly store = new Map<K, CacheEntry<V>>();
  private readonly maxEntries: number;
  private readonly defaultTtlMs: number;

  constructor(maxEntries: number, defaultTtlMs: number) {
    this.maxEntries = Math.max(1, maxEntries);
    this.defaultTtlMs = Math.max(1, defaultTtlMs);
  }

  /**
   * Returns cached value only if present and unexpired, or null when missing/stale.
   */
  getFresh(key: K, nowMs = Date.now()): V | null {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (entry.expiresAt <= nowMs) {
      return null;
    }
    return entry.data;
  }

  /**
   * Returns any previously stored value even if its TTL expired (for offline/upstream fallback).
   */
  getStaleFallback(key: K): V | null {
    return this.store.get(key)?.data ?? null;
  }

  /**
   * Stores a value with bounded capacity, evicting the oldest inserted entry when full.
   */
  set(key: K, data: V, ttlMs = this.defaultTtlMs, nowMs = Date.now()): void {
    if (this.store.has(key)) {
      this.store.delete(key);
    } else if (this.store.size >= this.maxEntries) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) {
        this.store.delete(oldestKey);
      }
    }
    this.store.set(key, { data, expiresAt: nowMs + ttlMs });
  }

  /** Clears all cached entries. */
  clear(): void {
    this.store.clear();
  }

  /** Current count of entries held in memory. */
  get size(): number {
    return this.store.size;
  }
}
