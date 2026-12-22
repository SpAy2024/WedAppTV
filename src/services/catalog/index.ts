import { isTmdbEnabled } from '../tmdb/config';
import type { CatalogRepository } from './CatalogRepository';
import { demoCatalog } from './demoCatalog';
import { tmdbCatalog } from './tmdbCatalog';

/** Sin clave ni proxy configurados, la app funciona en modo demostración. */
export const catalog: CatalogRepository = isTmdbEnabled ? tmdbCatalog : demoCatalog;
