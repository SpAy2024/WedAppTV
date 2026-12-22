/**
 * Caché en memoria (LRU) con copia opcional en localStorage. Una entrada vencida
 * no se borra: sirve de respaldo cuando no hay red.
 */
export interface CacheEntry {
  value: unknown;
  savedAt: number;
  expiresAt: number;
}

const PREFIX = 'spaytv.tmdb.';
const MAX_MEMORY_ENTRIES = 80;
const MAX_STORED_ENTRIES = 30;
const MAX_STORED_CHARS = 60000;
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export class ResponseCache {
  private memory = new Map<string, CacheEntry>();

  constructor(private readonly storage: Storage | null) {}

  get(key: string): CacheEntry | null {
    const entry = this.memory.get(key) ?? this.read(key);
    if (!entry) return null;
    if (Date.now() - entry.savedAt > MAX_AGE_MS) {
      this.memory.delete(key);
      return null;
    }
    this.remember(key, entry);
    return entry;
  }

  set(key: string, value: unknown, ttlMs: number, persist: boolean): void {
    const now = Date.now();
    const entry: CacheEntry = { value, savedAt: now, expiresAt: now + ttlMs };
    this.remember(key, entry);
    if (persist) this.write(key, entry);
  }

  private remember(key: string, entry: CacheEntry): void {
    this.memory.delete(key);
    this.memory.set(key, entry);
    if (this.memory.size > MAX_MEMORY_ENTRIES) {
      this.memory.delete(this.memory.keys().next().value as string);
    }
  }

  private read(key: string): CacheEntry | null {
    try {
      const raw = this.storage?.getItem(PREFIX + key);
      return raw ? (JSON.parse(raw) as CacheEntry) : null;
    } catch {
      return null;
    }
  }

  private write(key: string, entry: CacheEntry): void {
    if (!this.storage) return;
    try {
      const text = JSON.stringify(entry);
      if (text.length > MAX_STORED_CHARS) return;
      this.storage.setItem(PREFIX + key, text);
      this.trim();
    } catch {
      this.clearStored(); // Cuota llena: se empieza de nuevo.
    }
  }

  private storedKeys(): string[] {
    const keys: string[] = [];
    for (let i = 0; i < (this.storage?.length ?? 0); i++) {
      const key = this.storage!.key(i);
      if (key && key.indexOf(PREFIX) === 0) keys.push(key);
    }
    return keys;
  }

  private trim(): void {
    const keys = this.storedKeys();
    if (keys.length <= MAX_STORED_ENTRIES) return;
    const savedAt = (k: string): number => this.read(k.slice(PREFIX.length))?.savedAt ?? 0;
    keys
      .map((k) => ({ k, t: savedAt(k) }))
      .sort((a, b) => a.t - b.t)
      .slice(0, keys.length - MAX_STORED_ENTRIES)
      .forEach(({ k }) => this.storage!.removeItem(k));
  }

  private clearStored(): void {
    try {
      this.storedKeys().forEach((k) => this.storage!.removeItem(k));
    } catch {
      // Almacenamiento no disponible.
    }
  }
}
