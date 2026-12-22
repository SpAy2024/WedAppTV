import type { ContentDetails, ContentItem, RowSource, SearchKind } from '../../types/content';
import { tmdbApi } from '../tmdb';
import type { CatalogRepository } from './CatalogRepository';
import { discoverQuery, filteredPages, GENRE, isoDate, matchesKind, mergeLoaders } from './filters';
import { tmdbSection } from './tmdbSections';

/**
 * Anime, doramas y novelas no son categorías de TMDb: se aproximan con
 * filtros de género, idioma y país.
 */
function homeRows(favorites: ContentItem[]): RowSource[] {
  const movieGenre = (id: string, title: string, genre: number): RowSource => ({
    id,
    title,
    load: (page) => tmdbApi.discover('movie', { with_genres: genre }, page),
  });

  const rows: RowSource[] = [
    { id: 'trending', title: 'Tendencias', load: (p) => tmdbApi.trending('day', p) },
    { id: 'new-movies', title: 'Estrenos de películas', load: (p) => tmdbApi.movies('now_playing', p) },
    { id: 'popular-movies', title: 'Películas populares', load: (p) => tmdbApi.movies('popular', p) },
    { id: 'popular-series', title: 'Series populares', load: (p) => tmdbApi.series('popular', p) },
    { id: 'top-rated', title: 'Películas mejor calificadas', load: (p) => tmdbApi.movies('top_rated', p) },
    movieGenre('action', 'Acción', GENRE.action),
    movieGenre('scifi', 'Ciencia ficción', GENRE.scifi),
    movieGenre('horror', 'Terror', GENRE.horror),
    movieGenre('comedy', 'Comedia', GENRE.comedy),
    movieGenre('drama', 'Drama', GENRE.drama),
    {
      id: 'anime',
      title: 'Anime',
      load: (p) => tmdbApi.discover('series', { with_genres: GENRE.animation, with_original_language: 'ja' }, p),
    },
    {
      id: 'doramas',
      title: 'Doramas',
      load: (p) =>
        tmdbApi.discover(
          'series',
          { with_genres: GENRE.drama, without_genres: GENRE.animation, with_original_language: 'ko' },
          p,
        ),
    },
    {
      id: 'novelas',
      title: 'Novelas',
      load: (p) => tmdbApi.discover('series', { with_genres: GENRE.soap, with_original_language: 'es' }, p),
    },
  ];

  const seed = favorites.find((f) => f.tmdbId !== undefined);
  if (seed) {
    rows.push({
      id: `recommended-${seed.id}`,
      title: `Recomendados porque guardaste “${seed.title}”`,
      load: (p) => tmdbApi.recommendations(seed.type, seed.tmdbId!, p),
    });
  }
  // "Continuar viendo" no viene del catálogo: sale del progreso del perfil.
  return rows;
}

function getDetails(item: ContentItem): Promise<ContentDetails> {
  if (item.tmdbId === undefined) return Promise.reject(new Error('Sin ID de TMDb'));
  return tmdbApi.details(item.type, item.tmdbId);
}

function search(kind: SearchKind, query: string): RowSource[] {
  const id = (name: string) => `search:${kind}:${name}:${query}`;
  const movies = (page: number) => tmdbApi.search('movie', query, page);
  const series = (page: number) => tmdbApi.search('series', query, page);
  const movieRow: RowSource = { id: id('movie'), title: 'Películas', load: movies };
  const seriesRow: RowSource = { id: id('series'), title: 'Series', load: series };

  if (kind === 'movie') return [movieRow];
  if (kind === 'series') return [seriesRow];
  if (kind === 'dorama') {
    return [{ id: id('dorama'), title: 'Doramas', load: filteredPages(series, (i) => matchesKind(i, 'dorama')) }];
  }
  if (kind === 'anime') {
    const keep = (i: ContentItem) => matchesKind(i, 'anime');
    return [{
      id: id('anime'),
      title: 'Anime',
      load: mergeLoaders([filteredPages(series, keep), filteredPages(movies, keep)]),
    }];
  }
  return [movieRow, seriesRow];
}

export const tmdbCatalog: CatalogRepository = {
  isDemo: false,
  getHome(favorites) {
    return tmdbApi.trending('week').then(({ items }) => ({
      featured: items.filter((i) => !!i.backdropUrl).slice(0, 5),
      rows: homeRows(favorites),
    }));
  },
  getSection: tmdbSection,
  getDetails,
  getSeason: (item, season) => tmdbApi.season(item.tmdbId!, season),
  getPerson: (personId) => tmdbApi.person(personId),
  getGenres: (type) => tmdbApi.genres(type),
  explore: (spec, filters, rowId) => ({
    id: rowId,
    title: 'Resultados',
    maxItems: 200,
    load: (page) => tmdbApi.discover(spec.type, discoverQuery(spec, filters, isoDate()), page),
  }),
  search,
};
