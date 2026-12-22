export type ContentType = 'movie' | 'series';
export type VideoApiContentType = 'tv' | 'anime' | 'novel';

export interface ContentItem {
  /** Único entre tipos: TMDb repite IDs entre películas y series. */
  id: string;
  /** Ausente en el catálogo de demostración. */
  tmdbId?: number;
  type: ContentType;
  /** Familia específica del endpoint VideoAPI para contenido episódico. */
  videoApiType?: VideoApiContentType;
  title: string;
  originalTitle?: string;
  description: string;
  /** 0 si se desconoce. */
  year: number;
  /** Vacía si se desconoce. */
  certification: string;
  genres: string[];
  genreIds?: number[];
  originalLanguage?: string;
  /** 0..10 */
  rating?: number;
  posterUrl?: string;
  backdropUrl?: string;
  /** Tono (0-360) para el arte generado cuando no hay imagen. */
  hue: number;
  /** 0..1, solo en "Continuar viendo". */
  progress?: number;
}

export interface Page<T> {
  items: T[];
  page: number;
  totalPages: number;
}

export interface CastMember {
  id: number;
  name: string;
  character: string;
  photoUrl?: string;
}

export interface Trailer {
  youtubeKey: string;
  name: string;
}

export interface SeasonSummary {
  number: number;
  name: string;
  episodeCount: number;
  posterUrl?: string;
}

export interface Episode {
  id: number;
  season: number;
  number: number;
  name: string;
  description: string;
  imageUrl?: string;
  durationMinutes?: number;
  airDate?: string;
}

export interface ContentDetails extends ContentItem {
  durationMinutes?: number;
  cast: CastMember[];
  /** Director (películas) o creadores (series). */
  directors: string[];
  trailer?: Trailer;
  recommendations: ContentItem[];
  seasons: SeasonSummary[];
  gallery: string[];
}

export interface PersonDetails {
  id: number;
  name: string;
  biography: string;
  photoUrl?: string;
  knownFor: ContentItem[];
}

export interface Genre {
  id: number;
  name: string;
}

export interface RowSource {
  /** Identificador estable: también guarda la posición del foco. */
  id: string;
  title: string;
  load: (page: number) => Promise<Page<ContentItem>>;
  maxItems?: number;
}

export interface HomeData {
  featured: ContentItem[];
  rows: RowSource[];
}

export type SectionId = 'movies' | 'series' | 'anime' | 'doramas' | 'novelas' | 'releases';

/** Categoría dentro de la cual se aplican los filtros. */
export type Preset = 'anime' | 'dorama' | 'novela';

export interface ExploreSpec {
  type: ContentType;
  preset?: Preset;
}

export type SortKey = 'popularity' | 'date' | 'rating';

export interface ExploreFilters {
  sort: SortKey;
  genreId?: number;
  year?: number;
  /** Código de país (doramas) o de idioma (novelas). */
  origin?: string;
}

export interface SectionData {
  title: string;
  /** La primera fila alimenta también el banner. */
  rows: RowSource[];
  explore: ExploreSpec;
}

export type SearchKind = 'all' | 'movie' | 'series' | 'anime' | 'dorama';
