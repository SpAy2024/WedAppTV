import type { ContentItem, ContentType, RowSource, SectionData, SectionId } from '../../types/content';
import { tmdbApi } from '../tmdb';
import { discoverQuery, DORAMA_COUNTRIES, GENRE, isoDate, mergeLoaders, NOVELA_LANGUAGES } from './filters';

type Query = Record<string, string | number | undefined>;
type Loader = RowSource['load'];

const EMPTY = { items: [], page: 1, totalPages: 0 };

const row = (id: string, title: string, load: Loader): RowSource => ({ id, title, load });

const discover = (type: ContentType, query: Query): Loader => (page) => tmdbApi.discover(type, query, page);

/** Si la palabra clave no existe, la fila queda vacía en vez de mostrar resultados sin filtrar. */
const byKeyword = (type: ContentType, keyword: string, query: Query): Loader => (page) =>
  tmdbApi
    .keywordId(keyword)
    .then((id) => (id === null ? EMPTY : tmdbApi.discover(type, { ...query, with_keywords: id }, page)));

const doramas = (query: Query, keyword?: string): Loader =>
  mergeLoaders(
    DORAMA_COUNTRIES.map(({ value }) => {
      const full: Query = {
        with_genres: GENRE.drama,
        without_genres: GENRE.animation,
        with_origin_country: value,
        ...query,
      };
      return keyword ? byKeyword('series', keyword, full) : discover('series', full);
    }),
  );

const novelas = (extraGenre?: number, keyword?: string): Loader =>
  mergeLoaders(
    NOVELA_LANGUAGES.map(({ value }) => {
      const query: Query = {
        with_genres: extraGenre ? `${GENRE.soap},${extraGenre}` : GENRE.soap,
        with_original_language: value,
      };
      return keyword ? byKeyword('series', keyword, query) : discover('series', query);
    }),
  );

function movieSection(): SectionData {
  const genre = (id: string, title: string, genreId: number) =>
    row(`movies:${id}`, title, discover('movie', { with_genres: genreId }));
  return {
    title: 'Películas',
    explore: { type: 'movie' },
    rows: [
      row('movies:popular', 'Películas populares', (p) => tmdbApi.movies('popular', p)),
      row('movies:now', 'Estrenos en cartelera', (p) => tmdbApi.movies('now_playing', p)),
      row('movies:upcoming', 'Próximamente', discover('movie', { 'primary_release_date.gte': isoDate(1) })),
      row('movies:top', 'Mejor calificadas', (p) => tmdbApi.movies('top_rated', p)),
      genre('action', 'Acción', GENRE.action),
      genre('comedy', 'Comedia', GENRE.comedy),
      genre('drama', 'Drama', GENRE.drama),
      genre('horror', 'Terror', GENRE.horror),
      genre('scifi', 'Ciencia ficción', GENRE.scifi),
    ],
  };
}

function seriesSection(favorites: ContentItem[]): SectionData {
  const seed = favorites.find((f) => f.type === 'series' && f.tmdbId !== undefined);
  const recommended = seed
    ? row(`series:recommended-${seed.id}`, `Recomendadas porque guardaste “${seed.title}”`, (p) =>
        tmdbApi.recommendations('series', seed.tmdbId!, p),
      )
    : row('series:recommended', 'Recomendadas: en tendencia', (p) =>
        tmdbApi.trending('week', p).then((r) => ({ ...r, items: r.items.filter((i) => i.type === 'series') })),
      );
  const genre = (id: string, title: string, genreId: number) =>
    row(`series:${id}`, title, discover('series', { with_genres: genreId }));
  return {
    title: 'Series',
    explore: { type: 'series' },
    rows: [
      row('series:popular', 'Series populares', (p) => tmdbApi.series('popular', p)),
      row('series:on-air', 'En emisión', (p) => tmdbApi.series('on_the_air', p)),
      row('series:top', 'Mejor calificadas', (p) => tmdbApi.series('top_rated', p)),
      recommended,
      genre('action', 'Acción y aventura', GENRE.tvActionAdventure),
      genre('scifi', 'Ciencia ficción y fantasía', GENRE.tvSciFiFantasy),
      genre('comedy', 'Comedia', GENRE.comedy),
      genre('drama', 'Drama', GENRE.drama),
    ],
  };
}

function animeSection(): SectionData {
  const base: Query = { with_genres: GENRE.animation, with_original_language: 'ja' };
  const filtered = (sort: 'date' | 'rating') =>
    discover('series', discoverQuery({ type: 'series', preset: 'anime' }, { sort }, isoDate()));
  return {
    title: 'Anime',
    explore: { type: 'series', preset: 'anime' },
    rows: [
      row('anime:popular', 'Anime popular', discover('series', base)),
      row('anime:recent', 'Anime reciente', filtered('date')),
      row('anime:top', 'Anime mejor calificado', filtered('rating')),
      row('anime:action', 'Acción', discover('series', {
        ...base, with_genres: `${GENRE.animation},${GENRE.tvActionAdventure}`,
      })),
      row('anime:adventure', 'Aventura', byKeyword('series', 'adventure', base)),
      row('anime:fantasy', 'Fantasía', byKeyword('series', 'fantasy', base)),
      row('anime:romance', 'Romance', byKeyword('series', 'romance', base)),
    ],
  };
}

function doramaSection(): SectionData {
  const country = (code: string, title: string) =>
    row(`doramas:${code}`, title, discover('series', {
      with_genres: GENRE.drama, without_genres: GENRE.animation, with_origin_country: code,
    }));
  return {
    title: 'Doramas',
    explore: { type: 'series', preset: 'dorama' },
    rows: [
      country('KR', 'Doramas coreanos'),
      country('JP', 'Doramas japoneses'),
      country('CN', 'Doramas chinos'),
      row('doramas:romance', 'Romance', doramas({}, 'romance')),
      row('doramas:drama', 'Drama familiar', doramas({ with_genres: `${GENRE.drama},10751` })),
      row('doramas:action', 'Acción', doramas({ with_genres: `${GENRE.drama},${GENRE.tvActionAdventure}` })),
      row('doramas:history', 'Histórico', doramas({}, 'historical drama')),
    ],
  };
}

function novelaSection(): SectionData {
  return {
    title: 'Novelas',
    explore: { type: 'series', preset: 'novela' },
    rows: [
      row('novelas:all', 'Novelas populares', novelas()),
      row('novelas:romance', 'Romance', novelas(undefined, 'romance')),
      row('novelas:drama', 'Drama', novelas(GENRE.drama)),
      row('novelas:action', 'Acción', novelas(GENRE.tvActionAdventure)),
      row('novelas:history', 'Histórico', novelas(undefined, 'historical drama')),
    ],
  };
}

function releaseSection(): SectionData {
  return {
    title: 'Estrenos',
    explore: { type: 'movie' },
    rows: [
      row('releases:movies', 'Películas en cartelera', (p) => tmdbApi.movies('now_playing', p)),
      row('releases:upcoming', 'Próximos estrenos', discover('movie', { 'primary_release_date.gte': isoDate(1) })),
      row('releases:series', 'Series nuevas (últimos 90 días)', discover('series', {
        'first_air_date.gte': isoDate(-90), 'first_air_date.lte': isoDate(),
      })),
      row('releases:on-air', 'Series en emisión', (p) => tmdbApi.series('on_the_air', p)),
    ],
  };
}

export function tmdbSection(id: SectionId, favorites: ContentItem[]): SectionData {
  switch (id) {
    case 'movies': return movieSection();
    case 'series': return seriesSection(favorites);
    case 'anime': return animeSection();
    case 'doramas': return doramaSection();
    case 'novelas': return novelaSection();
    case 'releases': return releaseSection();
  }
}
