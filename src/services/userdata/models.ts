import type { ContentItem } from '../../types/content';

export interface FavoriteEntry {
  item: ContentItem;
  addedAt: number;
}

export interface ProgressEntry {
  contentId: string;
  type: ContentItem['type'];
  /** 0 en películas. */
  season: number;
  episode: number;
  /** Segundos. */
  position: number;
  duration: number;
  updatedAt: number;
  /** Datos para dibujar la tarjeta sin consultar el catálogo. */
  item: ContentItem;
}

export interface PlaybackSettings {
  autoplayNext: boolean;
}

export interface UserData {
  favorites: Record<string, FavoriteEntry>;
  /** Un registro por título: el punto donde continuar. */
  progress: Record<string, ProgressEntry>;
  /** Un registro por película o episodio reproducido. */
  history: Record<string, ProgressEntry>;
  settings: PlaybackSettings;
}

export const DEFAULT_SETTINGS: PlaybackSettings = { autoplayNext: true };

export const emptyData = (): UserData => ({
  favorites: {},
  progress: {},
  history: {},
  settings: { ...DEFAULT_SETTINGS },
});

/** A partir de aquí un título se considera visto y sale de "Continuar viendo". */
export const COMPLETED_RATIO = 0.95;
/** Menos segundos que esto no se guardan. */
export const MIN_POSITION = 10;
export const MAX_HISTORY = 100;

export const historyKey = (e: { contentId: string; season: number; episode: number }): string =>
  `${e.contentId}_${e.season}_${e.episode}`;

type Raw = Record<string, unknown>;
const asObject = (value: unknown): Raw => (value && typeof value === 'object' ? (value as Raw) : {});
const num = (value: unknown): number => (typeof value === 'number' && isFinite(value) ? value : 0);
const text = (value: unknown): string => (typeof value === 'string' ? value : '');

/** Realtime Database elimina listas vacías y nulos: todo lo leído se reconstruye. */
export function normalizeItem(value: unknown): ContentItem | null {
  const raw = asObject(value);
  if (!text(raw.id) || !text(raw.title) || (raw.type !== 'movie' && raw.type !== 'series')) return null;
  return {
    ...(raw as unknown as ContentItem),
    description: text(raw.description),
    certification: text(raw.certification),
    year: num(raw.year),
    hue: num(raw.hue),
    genres: Array.isArray(raw.genres) ? (raw.genres as string[]) : [],
  };
}

function normalizeProgress(value: unknown): ProgressEntry | null {
  const raw = asObject(value);
  const item = normalizeItem(raw.item);
  if (!item || num(raw.duration) <= 0) return null;
  return {
    contentId: item.id,
    type: item.type,
    season: num(raw.season),
    episode: num(raw.episode),
    position: num(raw.position),
    duration: num(raw.duration),
    updatedAt: num(raw.updatedAt),
    item,
  };
}

function mapRecord<T>(value: unknown, convert: (entry: unknown) => T | null): Record<string, T> {
  const source = asObject(value);
  const result: Record<string, T> = {};
  Object.keys(source).forEach((key) => {
    const converted = convert(source[key]);
    if (converted) result[key] = converted;
  });
  return result;
}

export function normalizeData(value: unknown): UserData {
  const raw = asObject(value);
  return {
    favorites: mapRecord(raw.favorites, (entry) => {
      const item = normalizeItem(asObject(entry).item);
      return item ? { item, addedAt: num(asObject(entry).addedAt) } : null;
    }),
    progress: mapRecord(raw.progress, normalizeProgress),
    history: mapRecord(raw.history, normalizeProgress),
    settings: { autoplayNext: asObject(raw.settings).autoplayNext !== false },
  };
}

/** Quita campos propios de la pantalla y valores undefined antes de guardar. */
export function cleanItem(item: ContentItem): ContentItem {
  const { progress: _progress, genreIds: _genreIds, ...rest } = item;
  return JSON.parse(JSON.stringify(rest)) as ContentItem;
}
