import type { ContentItem } from '../../types/content';
import { readJson, writeJson } from '../../utils/storage';
import { FirebaseError } from '../firebase/errors';
import {
  cleanItem, COMPLETED_RATIO, emptyData, historyKey, MAX_HISTORY, MIN_POSITION, normalizeData,
  type PlaybackSettings, type ProgressEntry, type UserData,
} from './models';

/** Nube de un perfil. Las rutas son relativas a ese perfil. */
export interface RemoteData {
  load(): Promise<unknown>;
  write(path: string, value: unknown): Promise<void>;
}

export type SyncStatus = 'local' | 'syncing' | 'synced' | 'offline' | 'error';

/** Cambio pendiente. value null significa borrar. */
interface Operation {
  path: string;
  value: unknown;
}

export interface UserSnapshot {
  namespace: string;
  data: UserData;
  /** Derivados con referencia estable. */
  favorites: ContentItem[];
  continueWatching: ProgressEntry[];
  status: SyncStatus;
  error: unknown;
  pending: number;
}

export const GUEST = 'guest';
const PREFIX = 'spaytv.user.';
const FLUSH_DELAY_MS = 1500;

export interface ProgressInput {
  item: ContentItem;
  season?: number;
  episode?: number;
  position: number;
  duration: number;
}

/**
 * Datos del perfil activo. Primero se guarda en el televisor y después se envía
 * a la nube con una cola persistente (último cambio por ruta).
 */
export class UserDataStore {
  private namespace = GUEST;
  private remote: RemoteData | null = null;
  private data: UserData = emptyData();
  private queue: Operation[] = [];
  private status: SyncStatus = 'local';
  private error: unknown = null;
  private snapshot!: UserSnapshot;
  private listeners = new Set<() => void>();
  private running: Promise<void> | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private generation = 0;

  constructor(private readonly storage: Storage | null, private readonly now: () => number = Date.now) {
    this.open(GUEST, null);
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = (): UserSnapshot => this.snapshot;

  /** Cambia de perfil. Con remote, además descarga lo guardado en la nube. */
  open(namespace: string, remote: RemoteData | null): Promise<void> {
    this.generation++;
    this.cancelTimer();
    this.running = null;
    this.namespace = namespace;
    this.remote = remote;
    this.data = normalizeData(readJson(this.storage, `${PREFIX}${namespace}.data`, null));
    this.queue = readJson<Operation[]>(this.storage, `${PREFIX}${namespace}.queue`, []);
    if (namespace === GUEST) this.migrateLegacyFavorites();
    this.status = remote ? 'syncing' : 'local';
    this.error = null;
    this.emit();
    return this.sync();
  }

  /** Envía lo pendiente y luego descarga. Nunca rechaza: el estado indica el fallo. */
  sync(): Promise<void> {
    const remote = this.remote;
    if (!remote) return Promise.resolve();
    if (this.running) return this.running;
    const generation = this.generation;
    const alive = () => generation === this.generation;
    this.cancelTimer();
    this.setStatus('syncing', null);

    const job: Promise<void> = this.flush(remote, alive)
      .then(() => remote.load())
      .then((value) => {
        if (!alive()) return;
        // La nube manda, salvo los cambios locales todavía no enviados.
        const merged = normalizeData(value);
        this.queue.forEach((op) => applyOperation(merged, op));
        this.data = merged;
        this.persist();
        this.status = 'synced';
      })
      .catch((error: unknown) => {
        if (!alive()) return;
        this.status = error instanceof FirebaseError && error.kind === 'network' ? 'offline' : 'error';
        this.error = error;
      })
      .then(() => {
        if (!alive()) return;
        this.running = null;
        this.emit();
        // Lo escrito durante la descarga se envía a continuación.
        if (this.queue.length && this.status === 'synced') this.schedule();
      });
    this.running = job;
    return job;
  }

  has(id: string): boolean {
    return !!this.data.favorites[id];
  }

  toggleFavorite(item: ContentItem): void {
    const value = this.has(item.id) ? null : { item: cleanItem(item), addedAt: this.now() };
    this.commit([{ path: `favorites/${item.id}`, value }]);
  }

  progressFor(id: string): ProgressEntry | undefined {
    return this.data.progress[id];
  }

  /** Lo llama el reproductor cada pocos segundos, al pausar y al salir. */
  recordProgress(input: ProgressInput): void {
    const { item, duration } = input;
    if (!(duration > 0)) return;
    const position = Math.max(0, Math.min(input.position, duration));
    if (position < MIN_POSITION) return;
    const entry: ProgressEntry = {
      contentId: item.id,
      type: item.type,
      season: input.season ?? 0,
      episode: input.episode ?? 0,
      position: Math.round(position),
      duration: Math.round(duration),
      updatedAt: this.now(),
      item: cleanItem(item),
    };
    const key = historyKey(entry);
    const finished = position / duration >= COMPLETED_RATIO;
    const operations: Operation[] = [
      { path: `history/${key}`, value: entry },
      { path: `progress/${item.id}`, value: finished ? null : entry },
    ];
    if (!this.data.history[key]) {
      const keys = Object.keys(this.data.history);
      keys
        .sort((a, b) => this.data.history[a].updatedAt - this.data.history[b].updatedAt)
        .slice(0, Math.max(0, keys.length + 1 - MAX_HISTORY))
        .forEach((old) => operations.push({ path: `history/${old}`, value: null }));
    }
    this.commit(operations);
  }

  removeProgress(id: string): void {
    if (this.data.progress[id]) this.commit([{ path: `progress/${id}`, value: null }]);
  }

  clearHistory(): void {
    const operations: Operation[] = [];
    Object.keys(this.data.history).forEach((k) => operations.push({ path: `history/${k}`, value: null }));
    Object.keys(this.data.progress).forEach((k) => operations.push({ path: `progress/${k}`, value: null }));
    this.commit(operations);
  }

  updateSettings(change: Partial<PlaybackSettings>): void {
    this.commit([{ path: 'settings', value: { ...this.data.settings, ...change } }]);
  }

  /** Datos guardados sin cuenta, disponibles para importar. */
  guestCount(): number {
    const guest = normalizeData(readJson(this.storage, `${PREFIX}${GUEST}.data`, null));
    return Object.keys(guest.favorites).length + Object.keys(guest.progress).length;
  }

  /** Copia lo de invitado al perfil activo sin pisar lo que ya existe. */
  importGuest(): void {
    if (this.namespace === GUEST) return;
    const guest = normalizeData(readJson(this.storage, `${PREFIX}${GUEST}.data`, null));
    const operations: Operation[] = [];
    (['favorites', 'progress', 'history'] as const).forEach((group) => {
      Object.keys(guest[group]).forEach((key) => {
        if (!this.data[group][key]) operations.push({ path: `${group}/${key}`, value: guest[group][key] });
      });
    });
    this.commit(operations);
    this.removeStored(GUEST);
  }

  /** Borra la copia local (al cerrar sesión en un televisor compartido). */
  removeStored(namespace: string): void {
    try {
      this.storage?.removeItem(`${PREFIX}${namespace}.data`);
      this.storage?.removeItem(`${PREFIX}${namespace}.queue`);
    } catch {
      // Almacenamiento no disponible.
    }
  }

  private commit(operations: Operation[]): void {
    if (!operations.length) return;
    // Copia superficial para que las referencias cambien.
    const next: UserData = {
      favorites: { ...this.data.favorites },
      progress: { ...this.data.progress },
      history: { ...this.data.history },
      settings: this.data.settings,
    };
    operations.forEach((op) => applyOperation(next, op));
    this.data = next;
    if (this.remote) {
      operations.forEach((op) => {
        this.queue = this.queue.filter((q) => q.path !== op.path);
        this.queue.push(op);
      });
    }
    this.persist();
    this.emit();
    if (this.remote) this.schedule();
  }

  private flush(remote: RemoteData, alive: () => boolean): Promise<void> {
    const operation = this.queue[0];
    if (!operation || !alive()) return Promise.resolve();
    const done = () => {
      if (!alive()) return;
      // Si la ruta cambió mientras se enviaba, el cambio nuevo sigue en la cola.
      this.queue = this.queue.filter((q) => q !== operation);
      this.persist();
    };
    return remote.write(operation.path, operation.value).then(
      () => {
        done();
        return this.flush(remote, alive);
      },
      (error: unknown) => {
        // Un dato rechazado por inválido no debe bloquear a los demás.
        if (error instanceof FirebaseError && error.kind === 'invalid') {
          done();
          return this.flush(remote, alive);
        }
        throw error;
      },
    );
  }

  private schedule(): void {
    if (this.timer !== null) return;
    this.timer = setTimeout(() => {
      this.timer = null;
      this.sync();
    }, FLUSH_DELAY_MS);
  }

  private cancelTimer(): void {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
  }

  private migrateLegacyFavorites(): void {
    const legacy = readJson<ContentItem[] | null>(this.storage, 'spaytv.favorites', null);
    if (!Array.isArray(legacy)) return;
    const base = this.now();
    legacy.forEach((item, i) => {
      if (!this.data.favorites[item.id]) this.data.favorites[item.id] = { item, addedAt: base - i };
    });
    this.data = normalizeData(this.data);
    this.persist();
    try {
      this.storage?.removeItem('spaytv.favorites');
    } catch {
      // Se volverá a intentar.
    }
  }

  private persist(): void {
    writeJson(this.storage, `${PREFIX}${this.namespace}.data`, this.data);
    writeJson(this.storage, `${PREFIX}${this.namespace}.queue`, this.queue);
  }

  private setStatus(status: SyncStatus, error: unknown): void {
    this.status = status;
    this.error = error;
    this.emit();
  }

  private emit(): void {
    const previous = this.snapshot as UserSnapshot | undefined;
    const same = previous && previous.data === this.data;
    this.snapshot = {
      namespace: this.namespace,
      data: this.data,
      status: this.status,
      error: this.error,
      pending: this.queue.length,
      favorites: same
        ? previous.favorites
        : values(this.data.favorites)
            .sort((a, b) => b.addedAt - a.addedAt)
            .map((f) => f.item),
      continueWatching: same
        ? previous.continueWatching
        : values(this.data.progress).sort((a, b) => b.updatedAt - a.updatedAt),
    };
    this.listeners.forEach((l) => l());
  }
}

function values<T>(record: Record<string, T>): T[] {
  return Object.keys(record).map((k) => record[k]);
}

function applyOperation(data: UserData, { path, value }: Operation): void {
  const [group, key] = path.split('/');
  if (group === 'settings') {
    if (value) data.settings = value as PlaybackSettings;
    return;
  }
  const target = data[group as 'favorites' | 'progress' | 'history'] as Record<string, unknown>;
  if (value === null) delete target[key];
  else target[key] = value;
}
