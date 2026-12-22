import { useEffect, useState } from 'react';
import type { PlayRequest } from '../../app/screens';
import { catalog } from '../../services/catalog';
import { userData } from '../../services/userdata';
import { COMPLETED_RATIO, historyKey } from '../../services/userdata/models';
import { focusEngine } from '../../store/focusEngine';
import { findNeighbors, firstEpisode, type EpisodeRef, type Neighbors } from './episodes';
import { PLAYER_SCOPE, PlayerStatus } from './PlayerSession';
import { VideoApiPlayer } from './VideoApiPlayer';

interface Target {
  /** undefined en películas o mientras se busca el primer episodio. */
  season?: number;
  episode?: number;
  startAt?: number;
  /** Cambia para reiniciar la reproducción. */
  attempt: number;
}

const NO_NEIGHBORS: Neighbors = { previous: null, next: null };

/** Segundo guardado de este título o episodio, si no se terminó. */
function savedPosition(contentId: string, season = 0, episode = 0): number | undefined {
  const entry = userData.getSnapshot().data.history[historyKey({ contentId, season, episode })];
  return entry && entry.position / entry.duration < COMPLETED_RATIO ? entry.position : undefined;
}

function initialTarget({ item, season, episode, startAt }: PlayRequest): Target {
  if (item.type === 'movie') return { startAt: startAt ?? savedPosition(item.id), attempt: 0 };
  if (episode !== undefined) {
    return { season, episode, startAt: startAt ?? savedPosition(item.id, season, episode), attempt: 0 };
  }
  // "Ver ahora" desde un banner: sigue donde se quedó, si hay progreso.
  const resume = userData.getSnapshot().data.progress[item.id];
  return resume
    ? { season: resume.season, episode: resume.episode, startAt: resume.position, attempt: 0 }
    : { attempt: 0 };
}

/** Pantalla completa. Elige el episodio y mantiene el foco dentro del reproductor. */
export function PlayerPage({ request, onExit }: { request: PlayRequest; onExit: () => void }) {
  const { item } = request;
  const [target, setTarget] = useState(() => initialTarget(request));
  const [neighbors, setNeighbors] = useState(NO_NEIGHBORS);
  const [problem, setProblem] = useState('');
  const [lookup, setLookup] = useState(0);

  useEffect(() => focusEngine.pushDialog(PLAYER_SCOPE), []);

  const isSeries = item.type === 'series';
  const needsEpisode = isSeries && target.episode === undefined;

  useEffect(() => {
    if (!needsEpisode) return;
    let alive = true;
    setProblem('');
    firstEpisode(catalog, item).then(
      (found) => {
        if (!alive) return;
        if (found) {
          setTarget({ ...found, startAt: savedPosition(item.id, found.season, found.episode), attempt: 0 });
        } else setProblem('No hay episodios disponibles.');
      },
      () => alive && setProblem('No se pudo cargar la lista de episodios.'),
    );
    return () => {
      alive = false;
    };
  }, [needsEpisode, lookup]);

  useEffect(() => {
    setNeighbors(NO_NEIGHBORS);
    if (!isSeries || target.episode === undefined) return;
    let alive = true;
    findNeighbors(catalog, item, { season: target.season ?? 0, episode: target.episode }).then(
      (result) => alive && setNeighbors(result),
      // Sin la lista se puede ver el episodio, pero no saltar a otro.
      () => undefined,
    );
    return () => {
      alive = false;
    };
  }, [target.season, target.episode]);

  if (needsEpisode) {
    return (
      <PlayerStatus
        message={problem || 'Buscando el episodio…'}
        onRetry={problem ? () => setLookup(lookup + 1) : undefined}
        onExit={onExit}
      />
    );
  }

  const open = (to: EpisodeRef) =>
    setTarget({ ...to, startAt: savedPosition(item.id, to.season, to.episode), attempt: 0 });

  // VideoAPI entrega un reproductor web (iframe), no un archivo HLS/MP4.
  // Por eso se monta como reproductor independiente del motor de video nativo.
  return (
    <VideoApiPlayer
      key={`${target.season}:${target.episode}:${target.attempt}`}
      item={item}
      season={target.season}
      episode={target.episode}
      startAt={target.startAt}
      next={neighbors.next}
      onEpisode={open}
      onExit={onExit}
    />
  );

}
