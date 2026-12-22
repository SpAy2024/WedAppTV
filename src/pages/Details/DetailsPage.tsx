import { useState } from 'react';
import { screenScope, type Actions } from '../../app/screens';
import { StatusRow } from '../../components/Carousel/StatusRow';
import { CastRow } from '../../components/CastRow/CastRow';
import { ChipRow } from '../../components/ChipRow/ChipRow';
import { ButtonRow, type ButtonAction } from '../../components/Focusable/ButtonRow';
import { ROW_REM, rowBlock } from '../../components/Layout/blocks';
import { VerticalScroller, type Block } from '../../components/Layout/VerticalScroller';
import { useAsync } from '../../hooks/useAsync';
import { useDetails } from '../../hooks/useDetails';
import { useUserData } from '../../hooks/useUserData';
import { catalog } from '../../services/catalog';
import { errorMessage } from '../../services/tmdb/errors';
import { userData } from '../../services/userdata';
import { historyKey, type ProgressEntry } from '../../services/userdata/models';
import { favorites } from '../../store/favorites';
import { seasonSelection } from '../../store/seasonSelection';
import type { ContentItem, Episode, RowSource } from '../../types/content';
import { formatTime } from '../../utils/time';
import { DetailsMain } from './DetailsMain';
import { EpisodeRow } from './EpisodeRow';

const MAIN_REM = 82;
const SEASONS_REM = 15;
const EPISODE_REM = 24;
const CAST_REM = 42;

interface Props {
  screenKey: string;
  item: ContentItem;
  actions: Actions;
}

export function DetailsPage({ screenKey, item, actions }: Props) {
  const scope = screenScope(screenKey);
  const user = useUserData();
  const resume = user.data.progress[item.id] as ProgressEntry | undefined;
  const { details, error, retry } = useDetails(item);

  const seasons = (details?.seasons ?? []).filter((s) => s.episodeCount > 0);
  const [chosen, setChosen] = useState<number | null>(() => seasonSelection.get(screenKey) ?? null);
  // La temporada 0 son especiales: no se elige por defecto.
  const resumeSeason = resume && seasons.some((s) => s.number === resume.season) ? resume.season : undefined;
  const season = chosen ?? resumeSeason ?? (seasons.find((s) => s.number > 0) ?? seasons[0])?.number ?? null;

  /** Segundo guardado de una película o episodio sin terminar. */
  const savedPosition = (s = 0, e = 0): number | undefined => {
    const entry = user.data.history[historyKey({ contentId: item.id, season: s, episode: e })];
    return entry && entry.position / entry.duration < 0.95 ? entry.position : undefined;
  };

  const episodes = useAsync<Episode[]>(`${item.id}:season:${season}`, () =>
    season === null ? Promise.resolve([]) : catalog.getSeason(item, season),
  );

  const isSaved = !!user.data.favorites[item.id];
  const firstEpisode = episodes.data?.[0];
  const episodeLabel = (s: number, e: number) => (item.type === 'series' && e ? ` T${s}:E${e}` : '');
  const playButton: ButtonAction = resume
    ? {
        label: `▶  CONTINUAR${episodeLabel(resume.season, resume.episode)} (${formatTime(resume.position)})`,
        onSelect: () =>
          actions.play({
            item,
            season: resume.season || undefined,
            episode: resume.episode || undefined,
            startAt: resume.position,
          }),
      }
    : {
        label: `▶  REPRODUCIR${firstEpisode ? episodeLabel(firstEpisode.season, firstEpisode.number) : ''}`,
        onSelect: () => actions.play({ item, season: firstEpisode?.season, episode: firstEpisode?.number }),
      };
  const buttons: ButtonAction[] = [
    playButton,
    { label: isSaved ? '✓  EN MI LISTA' : '+  AGREGAR A MI LISTA', onSelect: () => favorites.toggle(item) },
  ];
  // Los botones nuevos van al final para que el foco no cambie de sitio al cargar.
  const trailer = details?.trailer;
  if (trailer) buttons.push({ label: 'TRÁILER', onSelect: () => actions.showTrailer(trailer) });
  if (error) buttons.push({ label: 'REINTENTAR FICHA', onSelect: retry });
  if (resume) buttons.push({ label: 'QUITAR DE CONTINUAR', onSelect: () => userData.removeProgress(item.id) });

  const watchedRatio = (episode: Episode): number => {
    const key = historyKey({ contentId: item.id, season: episode.season, episode: episode.number });
    const entry = user.data.history[key];
    return entry ? entry.position / entry.duration : 0;
  };

  const blocks: Block[] = [
    {
      key: 'main',
      height: MAIN_REM,
      rows: ['main'],
      render: () => (
        <DetailsMain
          scope={scope}
          item={item}
          details={details}
          notice={error ? errorMessage(error) : details ? '' : 'Cargando ficha…'}
          actions={buttons}
        />
      ),
    },
  ];

  if (item.type === 'series' && seasons.length) {
    blocks.push({
      key: 'seasons',
      height: SEASONS_REM,
      rows: ['seasons'],
      render: () => (
        <>
          <h2 style={{ height: '5rem', fontSize: '3.2rem' }}>Temporadas y episodios</h2>
          <ChipRow
            scope={scope}
            rowId="seasons"
            order={1}
            labels={seasons.map((s) => s.name)}
            selected={seasons.findIndex((s) => s.number === season)}
            onSelect={(i) => {
              seasonSelection.set(screenKey, seasons[i].number);
              setChosen(seasons[i].number);
            }}
          />
        </>
      ),
    });

    if (episodes.data?.length) {
      episodes.data.forEach((episode, i) => {
        const rowId = `episode:${i}`;
        blocks.push({
          key: `${season}:${rowId}`,
          height: EPISODE_REM,
          rows: [rowId],
          render: (near) => (
            <EpisodeRow
              scope={scope}
              rowId={rowId}
              order={10 + i}
              episode={episode}
              visible={near}
              watched={watchedRatio(episode)}
              onPlay={() =>
                actions.play({
                  item,
                  season: episode.season,
                  episode: episode.number,
                  startAt: savedPosition(episode.season, episode.number),
                })
              }
            />
          ),
        });
      });
    } else {
      const failed = !!episodes.error;
      blocks.push({
        key: 'episodes-status',
        height: EPISODE_REM,
        rows: ['episodes-status'],
        render: () => (
          <ButtonRow
            scope={scope}
            rowId="episodes-status"
            order={10}
            actions={[{
              label: failed
                ? `${errorMessage(episodes.error)} REINTENTAR`
                : episodes.data ? 'Sin episodios disponibles' : 'Cargando episodios…',
              onSelect: () => failed && episodes.retry(),
            }]}
          />
        ),
      });
    }
  }

  if (details?.cast.length) {
    blocks.push({
      key: 'cast',
      height: CAST_REM,
      rows: ['cast'],
      render: (near) => (
        <CastRow
          scope={scope}
          rowId="cast"
          order={1000}
          cast={details.cast}
          visible={near}
          onSelect={(m) => actions.openPerson(m.id, m.name)}
        />
      ),
    });
  }

  if (details?.recommendations.length) {
    const source: RowSource = {
      id: `${screenKey}:recommendations`,
      title: 'Recomendaciones',
      load: () => Promise.resolve({ items: details.recommendations, page: 1, totalPages: 1 }),
    };
    blocks.push(rowBlock(scope, source, 1001, actions.openDetails));
  } else if (!details && !error) {
    blocks.push({
      key: 'loading',
      height: ROW_REM,
      rows: ['loading'],
      render: () => (
        <StatusRow
              animate
          scope={scope} rowId="loading" order={1002} title="" loading message="" action={null}
          onSelect={() => undefined}
        />
      ),
    });
  }

  return <VerticalScroller scope={scope} blocks={blocks} />;
}
