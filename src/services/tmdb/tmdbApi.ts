import type {
  ContentDetails, ContentItem, ContentType, Episode, Genre, Page, PersonDetails,
} from '../../types/content';
import type { ApiDetails, ApiGenre, ApiMedia, ApiPage, ApiPerson, ApiSeason } from './apiTypes';
import type { Params, RequestOptions, TmdbClient } from './client';
import { TmdbError } from './errors';
import type { ImageResolver } from './images';
import { mapDetails, mapEpisode, mapMedia, mapPage, type GenreNames } from './mappers';

const HOUR_MS = 60 * 60 * 1000;
const LIST: RequestOptions = { ttlMs: HOUR_MS / 2, persist: true };
const DETAILS: RequestOptions = { ttlMs: HOUR_MS * 6 };
const SEARCH: RequestOptions = { ttlMs: HOUR_MS / 6 };

export type MovieList = 'popular' | 'now_playing' | 'upcoming' | 'top_rated';
export type SeriesList = 'popular' | 'on_the_air' | 'top_rated';

const apiType = (type: ContentType) => (type === 'movie' ? 'movie' : 'tv');

export class TmdbApi {
  private genreCache: Partial<Record<ContentType, Promise<Genre[]>>> = {};

  constructor(
    private readonly client: TmdbClient,
    readonly images: ImageResolver,
    private readonly language: string,
    private readonly region: string,
  ) {}

  genres(type: ContentType): Promise<Genre[]> {
    let pending = this.genreCache[type];
    if (!pending) {
      pending = this.client
        .get<{ genres: ApiGenre[] }>(`/genre/${apiType(type)}/list`, {}, { ttlMs: HOUR_MS * 24, persist: true })
        .then((r) => r.genres);
      pending.catch(() => delete this.genreCache[type]);
      this.genreCache[type] = pending;
    }
    return pending;
  }

  private keywordCache = new Map<string, Promise<number | null>>();

  /** Resuelve el ID de una palabra clave por nombre exacto; no se fijan IDs en el código. */
  keywordId(name: string): Promise<number | null> {
    let pending = this.keywordCache.get(name);
    if (!pending) {
      pending = this.client
        .get<ApiPage<{ id: number; name: string }>>(
          '/search/keyword',
          { query: name },
          { ttlMs: HOUR_MS * 24, persist: true },
        )
        .then((r) => r.results.find((k) => k.name.toLowerCase() === name)?.id ?? null);
      pending.catch(() => this.keywordCache.delete(name));
      this.keywordCache.set(name, pending);
    }
    return pending;
  }

  movies(list: MovieList, page = 1): Promise<Page<ContentItem>> {
    return this.list(`/movie/${list}`, 'movie', { page });
  }

  series(list: SeriesList, page = 1): Promise<Page<ContentItem>> {
    return this.list(`/tv/${list}`, 'series', { page });
  }

  trending(window: 'day' | 'week', page = 1): Promise<Page<ContentItem>> {
    return this.list(`/trending/all/${window}`, null, { page });
  }

  /** Filtros de /discover: genero (coma = Y, barra | = O), idioma, país, orden. */
  discover(type: ContentType, filters: Params, page = 1): Promise<Page<ContentItem>> {
    return this.list(`/discover/${apiType(type)}`, type, {
      sort_by: 'popularity.desc',
      include_adult: false,
      ...filters,
      page,
    });
  }

  search(type: ContentType, query: string, page = 1): Promise<Page<ContentItem>> {
    const text = query.trim();
    if (!text) return Promise.resolve({ items: [], page: 1, totalPages: 0 });
    return this.list(`/search/${apiType(type)}`, type, { query: text, include_adult: false, page }, SEARCH);
  }

  recommendations(type: ContentType, id: number, page = 1): Promise<Page<ContentItem>> {
    return this.list(`/${apiType(type)}/${id}/recommendations`, type, { page });
  }

  /** Una sola solicitud trae ficha, reparto, videos, clasificación, imágenes y recomendaciones. */
  details(type: ContentType, id: number): Promise<ContentDetails> {
    const extra =
      type === 'movie' ? 'credits,release_dates' : 'aggregate_credits,content_ratings';
    const language = this.language.slice(0, 2);
    return this.prepare().then((names) =>
      this.client
        .get<ApiDetails>(
          `/${apiType(type)}/${id}`,
          {
            append_to_response: `${extra},videos,images,recommendations`,
            include_video_language: `${language},en,null`,
            include_image_language: `${language},en,null`,
          },
          DETAILS,
        )
        .then((raw) => {
          const details = mapDetails(raw, type, this.images, names, this.region, this.language);
          if (!details) throw new TmdbError('parse');
          return details;
        }),
    );
  }

  season(seriesId: number, seasonNumber: number): Promise<Episode[]> {
    return this.images.load().then(() =>
      this.client
        .get<ApiSeason>(`/tv/${seriesId}/season/${seasonNumber}`, {}, DETAILS)
        .then((s) => (s.episodes ?? []).map((e) => mapEpisode(e, this.images))),
    );
  }

  person(id: number): Promise<PersonDetails> {
    return this.prepare().then((names) =>
      this.client
        .get<ApiPerson>(`/person/${id}`, { append_to_response: 'combined_credits' }, DETAILS)
        .then((p) => {
          const knownFor: ContentItem[] = [];
          const seen = new Set<string>();
          (p.combined_credits?.cast ?? []).forEach((raw: ApiMedia) => {
            const item = mapMedia(raw, null, this.images, names);
            if (item && !seen.has(item.id) && knownFor.length < 40) {
              seen.add(item.id);
              knownFor.push(item);
            }
          });
          return {
            id: p.id,
            name: p.name,
            biography: p.biography ?? '',
            photoUrl: this.images.url(p.profile_path, 'profile'),
            knownFor,
          };
        }),
    );
  }

  private list(
    path: string,
    type: ContentType | null,
    params: Params,
    options: RequestOptions = LIST,
  ): Promise<Page<ContentItem>> {
    return this.prepare().then((names) =>
      this.client
        .get<ApiPage<ApiMedia>>(path, params, options)
        .then((raw) => mapPage(raw, type, this.images, names)),
    );
  }

  /** Configuración de imágenes y nombres de género. Un fallo aquí no bloquea los listados. */
  private prepare(): Promise<GenreNames> {
    const safe = (type: ContentType) => this.genres(type).catch((): Genre[] => []);
    return Promise.all([safe('movie'), safe('series'), this.images.load()]).then(([movie, series]) => {
      const names: GenreNames = new Map();
      movie.concat(series).forEach((g) => names.set(g.id, g.name));
      return names;
    });
  }
}
