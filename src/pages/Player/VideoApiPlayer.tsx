import { useEffect, useMemo, useState } from 'react';
import { ButtonRow, type ButtonAction } from '../../components/Focusable/ButtonRow';
import { useRemoteControl } from '../../hooks/useRemoteControl';
import type { ContentItem } from '../../types/content';
import { PLAYER_SCOPE } from './PlayerSession';
import styles from './PlayerPage.module.css';

const VIDEOAPI_ORIGIN = (import.meta.env.VITE_VIDEOAPI_BASE_URL || 'https://videoapi.la').replace(/\/+$/, '');
const VIDEOAPI_PROXY = 'https://spay-tv-videoapi.alexvillanuevas2026.workers.dev';
// La consulta exists usa una ruta del mismo origen para evitar CORS en el navegador.
// En desarrollo Vite la reenvía a VideoAPI; en producción configura el proxy del hosting.
//const VIDEOAPI_API_PROXY = (import.meta.env.VITE_VIDEOAPI_API_PROXY || '/videoapi').replace(/\/+$/, '');

type EmbedKind = 'movie' | 'tv' | 'anime' | 'novel' | 'wwe';

interface Props {
  item: ContentItem;
  season?: number;
  episode?: number;
  startAt?: number;
  next?: { season: number; episode: number } | null;
  onEpisode: (to: { season: number; episode: number }) => void;
  onExit: () => void;
}

function getKind(item: ContentItem): EmbedKind {
  if (item.type === 'movie') return 'movie';
  return item.videoApiType ?? 'tv';
}

/** Reproductor oficial VideoAPI en iframe; no trata el embed como HLS/MP4. */
export function VideoApiPlayer({ item, season, episode, startAt, next, onEpisode, onExit }: Props) {
  const [path, setPath] = useState('');
  const [problem, setProblem] = useState('');
  const [retry, setRetry] = useState(0);
  const kind = useMemo(() => getKind(item), [item]);

  useRemoteControl((key) => {
    if (key === 'back' || key === 'stop') onExit();
  });

  useEffect(() => {
    let alive = true;
    setPath('');
    setProblem('');
    if (!item.tmdbId || !Number.isInteger(item.tmdbId) || item.tmdbId <= 0) {
      setProblem('Este contenido no tiene un TMDb ID válido.');
      return () => { alive = false; };
    }
    if (kind !== 'movie' && (season === undefined || episode === undefined)) {
      setProblem('No se pudo identificar la temporada y el episodio.');
      return () => { alive = false; };
    }

    const existsPath = kind === 'movie'
      ? `/api/v1/public/exists/movie/${item.tmdbId}`
      : `/api/v1/public/exists/${kind}/${item.tmdbId}/${season}/${episode}`;

   fetch(`${VIDEOAPI_PROXY}${existsPath}`, {
  method: 'GET',
  headers: { Accept: 'application/json' },
})
      .then(async (response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json();
      })
      .then((data: { exists?: boolean; path?: string | null }) => {
        if (!alive) return;
        if (!data.exists || !data.path || !data.path.startsWith('/e/')) {
          setProblem('Este título todavía no está disponible en VideoAPI.');
          return;
        }
        setPath(data.path);
      })
      .catch(() => alive && setProblem('No se pudo consultar VideoAPI. Revisa tu conexión e inténtalo de nuevo.'));

    return () => { alive = false; };
  }, [item.tmdbId, kind, season, episode, retry]);

  const src = useMemo(() => {
    if (!path) return '';
    const params = new URLSearchParams({
      autoplay: '1',
      subtitles: '1',
      quality_selector: '1',
    });
    if (startAt && startAt > 0) params.set('start_at', String(Math.floor(startAt)));
    if (next) params.set('auto_next', '1');
    return `${VIDEOAPI_ORIGIN}${path}?${params.toString()}`;
  }, [path, startAt, next]);

  const actions: ButtonAction[] = [];
  if (next) {
    actions.push({
      label: `SIGUIENTE EPISODIO · T${next.season}:E${next.episode}`,
      onSelect: () => onEpisode(next),
    });
  }
  actions.push({ label: 'SALIR DEL REPRODUCTOR', onSelect: onExit });

  return (
    <div className={styles.player}>
      {src ? (
        <iframe
          className={styles.embed}
          src={src}
          title={`VideoAPI · ${item.title}`}
          allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
          allowFullScreen
          referrerPolicy="origin"
        />
      ) : (
        <div className={styles.panel}>
          <h1>{item.title}</h1>
          <p>{problem || 'Comprobando disponibilidad del video…'}</p>
          {problem && (
            <ButtonRow
              scope={PLAYER_SCOPE}
              rowId="panel"
              order={0}
              actions={[
                { label: 'REINTENTAR', onSelect: () => setRetry((value) => value + 1) },
                ...actions,
              ]}
            />
          )}
        </div>
      )}
      {src && (
        <div className={styles.embedActions}>
          <ButtonRow scope={PLAYER_SCOPE} rowId="embed-actions" order={1} actions={actions} />
        </div>
      )}
    </div>
  );
}
