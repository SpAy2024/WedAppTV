import type { ContentItem, RowSource } from '../types/content';

export interface RowState {
  status: 'idle' | 'loading' | 'ready' | 'error';
  items: ContentItem[];
  page: number;
  totalPages: number;
  error: unknown;
}

const IDLE: RowState = { status: 'idle', items: [], page: 0, totalPages: 1, error: null };
/** Tope por fila para no agotar la memoria del televisor. */
const MAX_ITEMS = 100;

/**
 * Conserva las páginas cargadas al cambiar de sección, de modo que el foco
 * vuelve al mismo título.
 */
export class RowStore {
  private rows = new Map<string, RowState>();
  private listeners = new Set<() => void>();
  /** Fuente de cada fila, para reintentar las que fallaron. */
  private sources = new Map<string, RowSource>();
  /** Invalida respuestas pendientes de filas descartadas. */
  private tokens = new Map<string, object>();

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  get(id: string): RowState {
    return this.rows.get(id) ?? IDLE;
  }

  /** Primera carga. No repite una fila ya cargada, en curso o con error. */
  ensure(source: RowSource): void {
    if (this.get(source.id).status === 'idle') this.fetch(source, 1);
  }

  loadMore(source: RowSource): void {
    const state = this.get(source.id);
    if (state.status !== 'ready' || state.error) return;
    if (state.page >= state.totalPages || state.items.length >= (source.maxItems ?? MAX_ITEMS)) return;
    this.fetch(source, state.page + 1);
  }

  retry(source: RowSource): void {
    this.fetch(source, this.get(source.id).page + 1);
  }

  retryFailed(): void {
    this.sources.forEach((source, id) => {
      if (this.get(id).status === 'error') this.retry(source);
    });
  }

  /** Permite volver a intentar una paginación fallida cuando el usuario se mueve. */
  clearPageError(id: string): void {
    const state = this.get(id);
    if (state.status === 'ready' && state.error) this.set(id, { ...state, error: null });
  }

  /** Libera las filas de pantallas cerradas o búsquedas anteriores. */
  drop(prefix: string, keep: string[] = []): void {
    const ids = Array.from(this.rows.keys()).filter((id) => id.indexOf(prefix) === 0 && keep.indexOf(id) < 0);
    ids.forEach((id) => {
      this.rows.delete(id);
      this.tokens.delete(id);
      this.sources.delete(id);
    });
    if (ids.length) this.listeners.forEach((l) => l());
  }

  private fetch(source: RowSource, page: number): void {
    const before = this.get(source.id);
    if (before.status === 'loading') return;
    this.sources.set(source.id, source);
    // Al paginar la fila sigue visible; solo la primera carga muestra skeleton.
    this.set(source.id, { ...before, status: 'loading', error: null });
    const token = {};
    this.tokens.set(source.id, token);
    source.load(page).then(
      (result) => {
        if (this.tokens.get(source.id) !== token) return;
        const previous = this.get(source.id).items;
        const seen = new Set(previous.map((i) => i.id));
        const fresh = result.items.filter((i) => {
          if (seen.has(i.id)) return false;
          seen.add(i.id);
          return true;
        });
        this.set(source.id, {
          status: 'ready',
          items: previous.concat(fresh).slice(0, source.maxItems ?? MAX_ITEMS),
          page: result.page,
          // Una página sin novedades detiene la paginación y evita un bucle.
          totalPages: fresh.length ? result.totalPages : result.page,
          error: null,
        });
      },
      (error: unknown) => {
        if (this.tokens.get(source.id) !== token) return;
        const current = this.get(source.id);
        this.set(source.id, { ...current, status: current.items.length ? 'ready' : 'error', error });
      },
    );
  }

  private set(id: string, state: RowState): void {
    this.rows.set(id, state);
    this.listeners.forEach((l) => l());
  }
}

export const rowStore = new RowStore();
