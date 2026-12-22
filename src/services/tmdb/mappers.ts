import type {
  CastMember, ContentDetails, ContentItem, ContentType, Episode, Page, SeasonSummary, Trailer,
} from '../../types/content';
import type { ApiCast, ApiDetails, ApiEpisode, ApiMedia, ApiPage, ApiSeasonSummary, ApiVideo } from './apiTypes';
import type { ImageResolver } from './images';

/** TMDb no entrega más allá de la página 500. */
const MAX_PAGE = 500;
const NO_OVERVIEW = 'Sin sinopsis disponible en este idioma.';

export type GenreNames = Map<number, string>;

export function mapMedia(
  raw: ApiMedia,
  fallbackType: ContentType | null,
  images: ImageResolver,
  genres: GenreNames,
): ContentItem | null {
  let type = fallbackType;
  if (raw.media_type === 'movie') type = 'movie';
  else if (raw.media_type === 'tv') type = 'series';
  else if (raw.media_type) return null; // personas y otros
  const title = raw.title || raw.name;
  if (!type || !title) return null;

  const date = raw.release_date || raw.first_air_date || '';
  return {
    id: `${type}-${raw.id}`,
    tmdbId: raw.id,
    type,
    videoApiType: type === 'series'
      ? (raw.genre_ids?.includes(16) && raw.original_language === 'ja'
          ? 'anime'
          : raw.genre_ids?.includes(10766) ? 'novel' : 'tv')
      : undefined,
    title,
    originalTitle: raw.original_title || raw.original_name,
    description: raw.overview || NO_OVERVIEW,
    year: Number(date.slice(0, 4)) || 0,
    certification: '',
    genres: (raw.genre_ids ?? []).map((id) => genres.get(id) ?? '').filter(Boolean).slice(0, 3),
    genreIds: raw.genre_ids,
    originalLanguage: raw.original_language,
    rating: raw.vote_average || undefined,
    posterUrl: images.url(raw.poster_path, 'poster'),
    backdropUrl: images.url(raw.backdrop_path, 'backdrop'),
    hue: (raw.id * 47) % 360,
  };
}

export function mapPage(
  raw: ApiPage<ApiMedia>,
  type: ContentType | null,
  images: ImageResolver,
  genres: GenreNames,
): Page<ContentItem> {
  const items: ContentItem[] = [];
  (raw.results ?? []).forEach((r) => {
    const item = mapMedia(r, type, images, genres);
    if (item) items.push(item);
  });
  return { items, page: raw.page, totalPages: Math.min(raw.total_pages, MAX_PAGE) };
}

export function pickCertification(raw: ApiDetails, region: string): string {
  const countries = [region, 'MX', 'ES', 'US'];
  for (const country of countries) {
    const movie = raw.release_dates?.results.find((r) => r.iso_3166_1 === country);
    const fromMovie = movie?.release_dates.find((d) => d.certification)?.certification;
    const fromSeries = raw.content_ratings?.results.find((r) => r.iso_3166_1 === country)?.rating;
    const value = fromMovie || fromSeries;
    if (value) return value;
  }
  return '';
}

/** Prefiere tráiler oficial en el idioma de la app, luego en inglés. */
export function pickTrailer(videos: ApiVideo[], language: string): Trailer | undefined {
  const preferred = language.slice(0, 2);
  const score = (v: ApiVideo) =>
    (v.type === 'Trailer' ? 8 : 0) +
    (v.iso_639_1 === preferred ? 4 : v.iso_639_1 === 'en' ? 2 : 0) +
    (v.official ? 1 : 0);
  const best = videos
    .filter((v) => v.site === 'YouTube' && (v.type === 'Trailer' || v.type === 'Teaser'))
    .sort((a, b) => score(b) - score(a))[0];
  return best ? { youtubeKey: best.key, name: best.name } : undefined;
}

export function mapCast(raw: ApiCast, images: ImageResolver): CastMember {
  return {
    id: raw.id,
    name: raw.name,
    character: raw.character || raw.roles?.[0]?.character || '',
    photoUrl: images.url(raw.profile_path, 'profile'),
  };
}

export function mapSeason(raw: ApiSeasonSummary, images: ImageResolver): SeasonSummary {
  return {
    number: raw.season_number,
    name: raw.name,
    episodeCount: raw.episode_count ?? 0,
    posterUrl: images.url(raw.poster_path, 'poster'),
  };
}

export function mapEpisode(raw: ApiEpisode, images: ImageResolver): Episode {
  return {
    id: raw.id,
    season: raw.season_number,
    number: raw.episode_number,
    name: raw.name,
    description: raw.overview || NO_OVERVIEW,
    imageUrl: images.url(raw.still_path, 'still'),
    durationMinutes: raw.runtime || undefined,
    airDate: raw.air_date || undefined,
  };
}

export function mapDetails(
  raw: ApiDetails,
  type: ContentType,
  images: ImageResolver,
  genres: GenreNames,
  region: string,
  language: string,
): ContentDetails | null {
  const base = mapMedia({ ...raw, media_type: undefined }, type, images, genres);
  if (!base) return null;
  const cast = raw.aggregate_credits?.cast ?? raw.credits?.cast ?? [];
  const directors =
    type === 'movie'
      ? (raw.credits?.crew ?? []).filter((c) => c.job === 'Director').map((c) => c.name)
      : (raw.created_by ?? []).map((c) => c.name);

  return {
    ...base,
    genres: (raw.genres ?? []).map((g) => g.name).slice(0, 3),
    certification: pickCertification(raw, region),
    durationMinutes: raw.runtime || raw.episode_run_time?.[0] || undefined,
    cast: cast.slice(0, 15).map((c) => mapCast(c, images)),
    directors,
    trailer: pickTrailer(raw.videos?.results ?? [], language),
    recommendations: raw.recommendations ? mapPage(raw.recommendations, type, images, genres).items : [],
    seasons: (raw.seasons ?? []).map((s) => mapSeason(s, images)),
    gallery: (raw.images?.backdrops ?? [])
      .slice(0, 10)
      .map((i) => images.url(i.file_path, 'backdrop'))
      .filter((u): u is string => !!u),
  };
}
