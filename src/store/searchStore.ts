import type { SearchKind } from '../types/content';

const BASE_KEY = 'spaytv.searches';
/** El invitado conserva la clave usada en la Fase 3. */
const keyFor = (namespace: string) => (namespace === 'guest' ? BASE_KEY : `${BASE_KEY}.${namespace}`);
const MAX_RECENT = 6;

function load(namespace: string): string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(keyFor(namespace)) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string').slice(0, MAX_RECENT) : [];
  } catch {
    return [];
  }
}

export interface SearchState {
  query: string;
  kind: SearchKind;
  recent: string[];
}

/** Texto y filtro actuales (se conservan al volver) e historial local. */
export class SearchStore {
  private namespace = 'guest';
  private state: SearchState = { query: '', kind: 'all', recent: load('guest') };
  private listeners = new Set<() => void>();

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  get = (): SearchState => this.state;

  /** El historial es de cada perfil. */
  open(namespace: string): void {
    this.namespace = namespace;
    this.update({ query: '', kind: 'all', recent: load(namespace) });
  }

  removeStored(namespace: string): void {
    try {
      localStorage.removeItem(keyFor(namespace));
    } catch {
      // Almacenamiento no disponible.
    }
  }

  setQuery(query: string): void {
    this.update({ query: query.slice(0, 40) });
  }

  setKind(kind: SearchKind): void {
    this.update({ kind });
  }

  remember(text = this.state.query): void {
    const value = text.trim();
    if (value.length < 2) return;
    const others = this.state.recent.filter((r) => r.toLowerCase() !== value.toLowerCase());
    this.saveRecent([value, ...others].slice(0, MAX_RECENT));
  }

  clearRecent(): void {
    this.saveRecent([]);
  }

  private saveRecent(recent: string[]): void {
    try {
      localStorage.setItem(keyFor(this.namespace), JSON.stringify(recent));
    } catch {
      // Sin almacenamiento: el historial vive solo en memoria.
    }
    this.update({ recent });
  }

  private update(change: Partial<SearchState>): void {
    this.state = { ...this.state, ...change };
    this.listeners.forEach((l) => l());
  }
}

export const searchStore = new SearchStore();
