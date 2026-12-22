export function safeStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function readJson<T>(storage: Storage | null, key: string, fallback: T): T {
  try {
    const raw = storage?.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

/** La caché de TMDb se puede volver a descargar; los datos del usuario no. */
const DISPOSABLE_PREFIX = 'spaytv.tmdb.';

function freeSpace(storage: Storage): void {
  const keys: string[] = [];
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (key && key.indexOf(DISPOSABLE_PREFIX) === 0) keys.push(key);
  }
  keys.forEach((key) => storage.removeItem(key));
}

/** Devuelve false si no se pudo guardar. */
export function writeJson(storage: Storage | null, key: string, value: unknown): boolean {
  if (!storage) return false;
  const text = JSON.stringify(value);
  try {
    storage.setItem(key, text);
    return true;
  } catch {
    // Cuota llena: se libera la caché y se intenta otra vez.
    try {
      freeSpace(storage);
      storage.setItem(key, text);
      return true;
    } catch {
      return false;
    }
  }
}
