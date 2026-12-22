import type { CatalogRepository } from '../../services/catalog/CatalogRepository';
import type { ContentItem, Episode, SeasonSummary } from '../../types/content';

export interface EpisodeRef {
  season: number;
  episode: number;
}

export interface Neighbors {
  previous: EpisodeRef | null;
  next: EpisodeRef | null;
}

type Source = Pick<CatalogRepository, 'getDetails' | 'getSeason'>;

const ref = (e: Episode): EpisodeRef => ({ season: e.season, episode: e.number });

/** Descarta episodios que todavía no se han emitido. */
export function aired(episodes: Episode[], today: string): Episode[] {
  return episodes.filter((e) => !e.airDate || e.airDate <= today);
}

const todayIso = (): string => new Date().toISOString().slice(0, 10);

/** Temporadas normales con episodios; la 0 (especiales) solo si ya se está en ella. */
const playable = (seasons: SeasonSummary[], current: number): SeasonSummary[] =>
  seasons
    .filter((s) => s.episodeCount > 0 && (s.number > 0 || current === 0))
    .sort((a, b) => a.number - b.number);

export function firstEpisode(catalog: Source, item: ContentItem, today = todayIso()): Promise<EpisodeRef | null> {
  return catalog.getDetails(item).then((details) => {
    const season = playable(details.seasons, -1)[0];
    if (!season) return null;
    return catalog.getSeason(item, season.number).then((list) => {
      const first = aired(list, today)[0];
      return first ? ref(first) : null;
    });
  });
}

/** Episodio anterior y siguiente, pasando de temporada cuando corresponde. */
export function findNeighbors(
  catalog: Source,
  item: ContentItem,
  current: EpisodeRef,
  today = todayIso(),
): Promise<Neighbors> {
  const load = (season: number) => catalog.getSeason(item, season).then((list) => aired(list, today));

  return Promise.all([catalog.getDetails(item), load(current.season)]).then(([details, list]) => {
    const index = list.map((e) => e.number).indexOf(current.episode);
    if (index < 0) return { previous: null, next: null };
    const numbers = playable(details.seasons, current.season).map((s) => s.number);
    const earlier = numbers.filter((n) => n < current.season).pop();
    const later = numbers.filter((n) => n > current.season)[0];

    const previous: Promise<EpisodeRef | null> =
      index > 0
        ? Promise.resolve(ref(list[index - 1]))
        : earlier === undefined
          ? Promise.resolve(null)
          : load(earlier).then((l) => (l.length ? ref(l[l.length - 1]) : null));
    const next: Promise<EpisodeRef | null> =
      index < list.length - 1
        ? Promise.resolve(ref(list[index + 1]))
        : later === undefined
          ? Promise.resolve(null)
          : load(later).then((l) => (l.length ? ref(l[0]) : null));

    return Promise.all([previous, next]).then(([p, n]) => ({ previous: p, next: n }));
  });
}
