import type { ContentItem, ContentType, ExploreFilters, ExploreSpec, Page, Preset } from '../../types/content';

export const GENRE = {
  action: 28, adventure: 12, scifi: 878, horror: 27, comedy: 35, drama: 18, romance: 10749,
  animation: 16, soap: 10766, tvActionAdventure: 10759, tvSciFiFantasy: 10765,
};

export interface Option {
  value: string;
  label: string;
}

export const DORAMA_COUNTRIES: Option[] = [
  { value: 'KR', label: 'Corea del Sur' },
  { value: 'JP', label: 'Japón' },
  { value: 'CN', label: 'China' },
];

export const NOVELA_LANGUAGES: Option[] = [
  { value: 'es', label: 'Español' },
  { value: 'pt', label: 'Portugués' },
  { value: 'tr', label: 'Turco' },
];

export function originOptions(preset?: Preset): { title: string; options: Option[] } | null {
  if (preset === 'dorama') return { title: 'País', options: DORAMA_COUNTRIES };
  if (preset === 'novela') return { title: 'Idioma', options: NOVELA_LANGUAGES };
  return null;
}

type Query = Record<string, string | number | undefined>;

/** Traduce los filtros de la pantalla a parámetros de /discover. */
export function discoverQuery(spec: ExploreSpec, filters: ExploreFilters, today: string): Query {
  const query: Query = {};
  const genres: number[] = [];

  if (spec.preset === 'anime') {
    genres.push(GENRE.animation);
    query.with_original_language = 'ja';
  } else if (spec.preset === 'dorama') {
    genres.push(GENRE.drama);
    query.without_genres = GENRE.animation;
    query.with_origin_country = filters.origin ?? 'KR';
  } else if (spec.preset === 'novela') {
    genres.push(GENRE.soap);
    query.with_original_language = filters.origin ?? 'es';
  }
  if (filters.genreId && genres.indexOf(filters.genreId) < 0) genres.push(filters.genreId);
  if (genres.length) query.with_genres = genres.join(','); // coma = deben cumplirse todos

  const dateField = spec.type === 'movie' ? 'primary_release_date' : 'first_air_date';
  if (filters.year) query[spec.type === 'movie' ? 'primary_release_year' : 'first_air_date_year'] = filters.year;

  if (filters.sort === 'date') {
    query.sort_by = `${dateField}.desc`;
    query[`${dateField}.lte`] = today; // sin títulos todavía no estrenados
  } else if (filters.sort === 'rating') {
    query.sort_by = 'vote_average.desc';
    // Evita que un título con muy pocos votos encabece la lista.
    query['vote_count.gte'] = spec.preset === 'dorama' || spec.preset === 'novela' ? 20 : 200;
  } else {
    query.sort_by = 'popularity.desc';
  }
  return query;
}

export function isoDate(offsetDays = 0, now = new Date()): string {
  return new Date(now.getTime() + offsetDays * 86400000).toISOString().slice(0, 10);
}

/** Combina varias consultas (por ejemplo, países) alternando sus resultados. */
export function mergeLoaders(
  loaders: Array<(page: number) => Promise<Page<ContentItem>>>,
): (page: number) => Promise<Page<ContentItem>> {
  return (page) =>
    Promise.all(loaders.map((load) => load(page))).then((pages) => {
      const items: ContentItem[] = [];
      const longest = Math.max(0, ...pages.map((p) => p.items.length));
      for (let i = 0; i < longest; i++) {
        pages.forEach((p) => p.items[i] && items.push(p.items[i]));
      }
      return { items, page, totalPages: Math.max(0, ...pages.map((p) => p.totalPages)) };
    });
}

export function matchesKind(item: ContentItem, kind: 'anime' | 'dorama'): boolean {
  const genres = item.genreIds ?? [];
  const animation = genres.indexOf(GENRE.animation) >= 0;
  if (kind === 'anime') return animation && item.originalLanguage === 'ja';
  const asian = ['ko', 'ja', 'zh', 'cn'].indexOf(item.originalLanguage ?? '') >= 0;
  return item.type === 'series' && asian && !animation && genres.indexOf(GENRE.drama) >= 0;
}

/**
 * La búsqueda de TMDb no filtra por categoría: se filtra aquí y cada página
 * de la app agrupa varias de TMDb para no quedar vacía.
 */
export function filteredPages(
  load: (page: number) => Promise<Page<ContentItem>>,
  keep: (item: ContentItem) => boolean,
  group = 3,
): (page: number) => Promise<Page<ContentItem>> {
  return (page) => {
    const first = (page - 1) * group + 1;
    return load(first).then((head) => {
      const rest: number[] = [];
      for (let n = first + 1; n < first + group && n <= head.totalPages; n++) rest.push(n);
      return Promise.all(rest.map(load)).then((tail) => {
        const items = [head, ...tail].reduce<ContentItem[]>((all, p) => all.concat(p.items.filter(keep)), []);
        return { items, page, totalPages: Math.ceil(head.totalPages / group) };
      });
    });
  };
}

export const exploreTitle = (type: ContentType, preset?: Preset): string => {
  if (preset === 'anime') return 'Explorar anime';
  if (preset === 'dorama') return 'Explorar doramas';
  if (preset === 'novela') return 'Explorar novelas';
  return type === 'movie' ? 'Explorar películas' : 'Explorar series';
};
