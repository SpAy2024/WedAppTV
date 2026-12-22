import type { ExploreFilters } from '../types/content';

/** Filtros elegidos por pantalla: se conservan al abrir un título y volver. */
const saved = new Map<string, ExploreFilters>();

export const exploreFilters = {
  get: (key: string): ExploreFilters | undefined => saved.get(key),
  set: (key: string, value: ExploreFilters): void => {
    saved.set(key, value);
  },
  drop: (key: string): void => {
    saved.delete(key);
  },
};
