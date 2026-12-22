import { useEffect, useRef, useState } from 'react';
import type { PickerRequest } from '../../app/screens';
import { OptionsDialog } from '../../components/Dialog/OptionsDialog';
import { ButtonRow, type ButtonAction } from '../../components/Focusable/ButtonRow';
import { useRemoteControl } from '../../hooks/useRemoteControl';
import { useSession, useUserData } from '../../hooks/useUserData';
import { sameLanguage, trackName } from '../../services/player/languages';
import type { RemoteKey } from '../../services/webos/keys';
import { focusEngine } from '../../store/focusEngine';
import type { ContentItem } from '../../types/content';
import { cx } from '../../utils/classNames';
import { formatTime } from '../../utils/time';
import type { EpisodeRef, Neighbors } from './episodes';
import { ProgressBar } from './ProgressBar';
import styles from './PlayerPage.module.css';
import { useSubtitles } from './useSubtitles';
import { useVideoPlayback } from './useVideoPlayback';

export const PLAYER_SCOPE = 'dialog:player';

const HIDE_AFTER_MS = 5000;
const COUNTDOWN_SECONDS = 10;
const STEP = 10;
const JUMP = 30;

/** Estado sin video: buscando episodio. */
export function PlayerStatus({ message, onRetry, onExit }: {
  message: string; onRetry?: () => void; onExit: () => void;
}) {
  useRemoteControl((key) => {
    if (key === 'back' || key === 'stop') onExit();
    else if (key === 'ok') focusEngine.select();
    else if (key === 'left' || key === 'right') focusEngine.move(key);
  });
  const actions: ButtonAction[] = [{ label: 'SALIR', onSelect: onExit }];
  if (onRetry) actions.unshift({ label: 'REINTENTAR', onSelect: onRetry });
  return (
    <div className={styles.player}>
      <div className={styles.panel}>
        <p>{message}</p>
        <ButtonRow scope={PLAYER_SCOPE} rowId="panel" order={0} actions={actions} />
      </div>
    </div>
  );
}

interface Props {
  item: ContentItem;
  season?: number;
  episode?: number;
  startAt?: number;
  namespace: string;
  neighbors: Neighbors;
  onEpisode: (to: EpisodeRef) => void;
  onRestart: (startAt?: number) => void;
  onExit: () => void;
}

/** Una reproducción: un video, sus controles y sus pistas. */
export function PlayerSession(props: Props) {
  const { item, season, episode, neighbors, onEpisode, onRestart, onExit } = props;
  const videoRef = useRef<HTMLVideoElement>(null);
  const video = useVideoPlayback(videoRef, props);
  const { phase, source, duration } = video;
  const autoplay = useUserData().data.settings.autoplayNext;
  const { profile } = useSession();

  const [visible, setVisible] = useState(true);
  /** Cuenta las pulsaciones: reinicia el temporizador que oculta los controles. */
  const [activity, setActivity] = useState(0);
  const [picker, setPicker] = useState<PickerRequest | null>(null);
  const [external, setExternal] = useState(-1);
  const [countdown, setCountdown] = useState<number | null>(null);
  const chosen = useRef({ audio: false, text: false });

  const shownTime = video.pendingSeek ?? video.time;
  const subtitles = useSubtitles(source?.subtitles[external] ?? null, video.time);

  const audio = video.engine.current?.audioTracks() ?? [];
  const embedded = video.engine.current?.textTracks() ?? [];

  // Idiomas preferidos del perfil, mientras no se elija otra cosa a mano.
  useEffect(() => {
    const engine = video.engine.current;
    if (!engine || !profile) return;
    if (!chosen.current.audio) {
      const match = engine.audioTracks().filter((t) => sameLanguage(profile.audioLanguage, t.language))[0];
      if (match && !match.active) engine.selectAudio(match.id);
    }
    if (!chosen.current.text && profile.subtitleLanguage) {
      const files = source?.subtitles ?? [];
      const file = files.map((s) => sameLanguage(profile.subtitleLanguage, s.language)).indexOf(true);
      if (file >= 0) setExternal(file);
      else {
        const match = engine.textTracks().filter((t) => sameLanguage(profile.subtitleLanguage, t.language))[0];
        if (match && !match.active) engine.selectText(match.id);
      }
    }
  }, [video.tracksVersion]);

  const reveal = () => {
    setVisible(true);
    setActivity((n) => n + 1);
  };

  useEffect(() => {
    if (!visible || phase !== 'playing' || picker) return;
    const timer = window.setTimeout(() => setVisible(false), HIDE_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [visible, phase, activity, picker]);

  // Al abrir se enfoca PAUSA; al terminar o fallar aparece el panel.
  useEffect(() => {
    focusEngine.remember(PLAYER_SCOPE, 'controls', neighbors.previous ? 1 : 0);
  }, []);

  const finished = phase === 'ended';
  useEffect(() => {
    if (finished || phase === 'error') {
      setPicker(null);
      focusEngine.remember(PLAYER_SCOPE, 'panel', 0);
    }
  }, [finished, phase]);

  const next = neighbors.next;
  useEffect(() => {
    setCountdown(finished && next && autoplay ? COUNTDOWN_SECONDS : null);
  }, [finished, next]);

  useEffect(() => {
    if (countdown === null) return;
    if (countdown <= 0) {
      if (next) onEpisode(next);
      return;
    }
    // Si la app pasa a segundo plano, la reproducción automática se cancela.
    const timer = window.setTimeout(() => setCountdown(document.hidden ? null : countdown - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [countdown]);

  const showPanel = finished || phase === 'error';

  const openAudio = () =>
    setPicker({
      title: 'Audio',
      options: audio.map((t, i) => ({ value: String(t.id), label: trackName(t, i) })),
      selected: String(audio.filter((t) => t.active)[0]?.id ?? ''),
      onPick: (value) => {
        chosen.current.audio = true;
        video.engine.current?.selectAudio(Number(value));
      },
    });

  const openSubtitles = () => {
    const files = source?.subtitles ?? [];
    const active = embedded.filter((t) => t.active)[0];
    setPicker({
      title: 'Subtítulos',
      options: [
        { value: 'off', label: 'Desactivados' },
        ...files.map((s, i) => ({ value: `file:${i}`, label: s.label })),
        ...embedded.map((t, i) => ({ value: `track:${t.id}`, label: trackName(t, i) })),
      ],
      selected: external >= 0 ? `file:${external}` : active ? `track:${active.id}` : 'off',
      onPick: (value) => {
        chosen.current.text = true;
        const [kind, index] = value.split(':');
        setExternal(kind === 'file' ? Number(index) : -1);
        video.engine.current?.selectText(kind === 'track' ? Number(index) : -1);
      },
    });
  };

  const hasSubtitles = !!(source?.subtitles.length || embedded.length);
  const buttons: ButtonAction[] = [];
  if (neighbors.previous) {
    const to = neighbors.previous;
    buttons.push({ label: '⏮ ANTERIOR', onSelect: () => onEpisode(to) });
  }
  buttons.push({ label: phase === 'paused' ? '▶ REPRODUCIR' : '❚❚ PAUSA', onSelect: video.toggle });
  buttons.push({ label: `−${STEP} s`, onSelect: () => video.seekBy(-STEP) });
  buttons.push({ label: `+${STEP} s`, onSelect: () => video.seekBy(STEP) });
  if (next) buttons.push({ label: 'SIGUIENTE ⏭', onSelect: () => onEpisode(next) });
  buttons.push({
    label: audio.length > 1 ? 'AUDIO' : 'AUDIO: ÚNICO',
    onSelect: () => audio.length > 1 && openAudio(),
  });
  buttons.push({
    label: hasSubtitles ? 'SUBTÍTULOS' : 'SIN SUBTÍTULOS',
    onSelect: () => hasSubtitles && openSubtitles(),
  });
  buttons.push({ label: 'SALIR', onSelect: onExit });

  // La lista de episodios llega después: el foco debe seguir sobre el mismo botón.
  const hadPrevious = useRef(!!neighbors.previous);
  useEffect(() => {
    const has = !!neighbors.previous;
    if (has === hadPrevious.current) return;
    hadPrevious.current = has;
    const col = focusEngine.colOf(PLAYER_SCOPE, 'controls', buttons.length);
    focusEngine.remember(PLAYER_SCOPE, 'controls', Math.max(0, col + (has ? 1 : -1)));
  }, [neighbors.previous]);

  useRemoteControl((key: RemoteKey) => {
    if (picker) {
      if (key === 'back') setPicker(null);
      else if (key === 'ok') focusEngine.select();
      else if (key === 'up' || key === 'down') focusEngine.move(key);
      return;
    }
    if (key === 'stop') {
      onExit();
      return;
    }
    if (showPanel) {
      if (key === 'back') {
        if (countdown !== null) setCountdown(null);
        else onExit();
      } else if (key === 'ok') focusEngine.select();
      else if (key === 'left' || key === 'right') focusEngine.move(key);
      else if (key === 'play' && finished) onRestart();
      return;
    }
    if (key === 'back') {
      // Con el video en marcha, el primer BACK oculta los controles.
      if (visible && phase === 'playing') setVisible(false);
      else onExit();
      return;
    }
    reveal();
    if (key === 'play') video.play();
    else if (key === 'pause') video.pause();
    else if (key === 'rewind') video.seekBy(-JUMP);
    else if (key === 'forward') video.seekBy(JUMP);
    else if (!visible) {
      if (key === 'ok') video.toggle();
      else if (key === 'left' || key === 'right') {
        focusEngine.remember(PLAYER_SCOPE, 'bar');
        video.seekBy(key === 'left' ? -STEP : STEP);
      }
    } else if (key === 'ok') focusEngine.select();
    else if ((key === 'left' || key === 'right') && focusEngine.current()?.rowId === 'bar') {
      video.seekBy(key === 'left' ? -STEP : STEP);
    } else if (key === 'left' || key === 'right' || key === 'up' || key === 'down') focusEngine.move(key);
  });

  const heading = episode !== undefined ? `${item.title} · T${season}:E${episode}` : item.title;

  const panelActions: ButtonAction[] = [];
  if (phase === 'error') {
    panelActions.push({ label: 'REINTENTAR', onSelect: () => onRestart(video.time > 0 ? video.time : props.startAt) });
  } else {
    if (next) {
      panelActions.push({
        label: countdown !== null ? 'REPRODUCIR AHORA' : 'SIGUIENTE EPISODIO',
        onSelect: () => onEpisode(next),
      });
    }
    if (countdown !== null) panelActions.push({ label: 'CANCELAR', onSelect: () => setCountdown(null) });
    panelActions.push({ label: 'VER DE NUEVO', onSelect: () => onRestart() });
  }
  panelActions.push({ label: 'SALIR', onSelect: onExit });

  return (
    <div className={cx(styles.player, !visible && !showPanel && styles.idle)} onMouseMove={reveal}>
      <video ref={videoRef} className={styles.video} playsInline />

      {subtitles.text && (
        <div className={cx(styles.subtitle, visible && styles.raised)}>{subtitles.text}</div>
      )}

      {!showPanel && (phase === 'loading' || video.buffering) && <div className={styles.spinner} />}

      {!showPanel && (
        <div className={cx(styles.overlay, !visible && styles.hidden)}>
          <div className={styles.top}>
            <h1>{heading}</h1>
            {source?.notice && <p className={styles.notice}>{source.notice}</p>}
            {source?.credit && <p className={styles.credit}>{source.credit}</p>}
          </div>
          <div className={styles.bottom}>
            {video.pendingSeek !== null && <p className={styles.seek}>Ir a {formatTime(video.pendingSeek)}</p>}
            {subtitles.failed && <p className={styles.seek}>No se pudieron cargar los subtítulos.</p>}
            <ProgressBar scope={PLAYER_SCOPE} time={shownTime} duration={duration} onSelect={video.toggle} />
            <ButtonRow scope={PLAYER_SCOPE} rowId="controls" order={1} actions={buttons} />
          </div>
        </div>
      )}

      {showPanel && (
        <div className={styles.panel}>
          <h1>{heading}</h1>
          <p>
            {phase === 'error'
              ? video.error
              : countdown !== null
                ? `Siguiente episodio en ${countdown} s`
                : 'Reproducción terminada'}
          </p>
          <ButtonRow scope={PLAYER_SCOPE} rowId="panel" order={0} actions={panelActions} />
        </div>
      )}

      {picker && <OptionsDialog request={picker} onClose={() => setPicker(null)} />}
    </div>
  );
}
