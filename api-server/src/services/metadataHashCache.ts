type CacheEntry = {
  metadata_hash: string;
  cachedAt: number;
};

export class MetadataHashCache {
  private cache: Map<string, CacheEntry>;
  private ttlMs: number;

  constructor(ttlMs = 300000) {
    this.cache = new Map();
    this.ttlMs = ttlMs;
  }

  get(credentialId: string): CacheEntry | undefined {
    const entry = this.cache.get(credentialId);
    if (!entry) return undefined;
    if (Date.now() - entry.cachedAt > this.ttlMs) {
      this.cache.delete(credentialId);
      return undefined;
    }
    return entry;
  }

  set(credentialId: string, metadata_hash: string): void {
    this.cache.set(credentialId, { metadata_hash, cachedAt: Date.now() });
  }

  invalidateAll(): void {
    this.cache.clear();
  }

  get size(): number {
    return this.cache.size;
  }

}
