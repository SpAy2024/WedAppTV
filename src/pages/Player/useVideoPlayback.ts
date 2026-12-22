import { useEffect, useRef, useState, type RefObject } from 'react';
import { playbackService } from '../../services/playback';
import { playbackMessage, type PlaybackSource } from '../../services/playback/types';
import { createEngine, type VideoEngine } from '../../services/player/videoEngine';
import { onVisibilityChange } from '../../services/webos/lifecycle';
import { userData } from '../../services/userdata';
import type { ContentItem } from '../../types/content';

const SAVE_EVERY_SECONDS = 10;
const LOAD_TIMEOUT_MS = 30000;
const SEEK_DELAY_MS = 450;
const STALL_TIMEOUT_MS = 30000;

export type PlayerPhase = 'loading' | 'playing' | 'paused' | 'ended' | 'error';

interface Options {
  item: ContentItem;
  season?: number;
  episode?: number;
  startAt?: number;
  /** Perfil que inició la reproducción: el progreso no se guarda en otro. */
  namespace: string;
}

/** Une el elemento <video> con la fuente, el estado de pantalla y el progreso. */
export function useVideoPlayback(videoRef: RefObject<HTMLVideoElement | null>, options: Options) {
  const { item, season, episode, startAt, namespace } = options;
  const [source, setSource] = useState<PlaybackSource | null>(null);
  const [phase, setPhase] = useState<PlayerPhase>('loading');
  const [buffering, setBuffering] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [error, setError] = useState('');
  const [pendingSeek, setPendingSeek] = useState<number | null>(null);
  /** Aumenta cuando cambian las pistas, para volver a leerlas. */
  const [tracksVersion, setTracksVersion] = useState(0);
  const engineRef = useRef<VideoEngine | null>(null);
  const seekRef = useRef<{ target: number | null; timer: number }>({ target: null, timer: 0 });

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    let alive = true;
    let ready = false;
    let lastSaved = 0;
    let loadTimer = 0;
    let stallTimer = 0;
    const clearStall = () => {
      window.clearTimeout(stallTimer);
      stallTimer = 0;
    };

    const save = (position = video.currentTime) => {
      const total = video.duration;
      if (!ready || !isFinite(total) || userData.getSnapshot().namespace !== namespace) return;
      lastSaved = position;
      userData.recordProgress({ item, season, episode, position, duration: total });
    };
    const fail = (message: string) => {
      if (!alive) return;
      window.clearTimeout(loadTimer);
      save();
      ready = false;
      // Se suelta el video: no debe seguir sonando detrás del aviso.
      release();
      setError(message);
      setPhase('error');
    };
    const play = () => {
      const result = video.play() as Promise<void> | undefined;
      // Si el motor no permite iniciar solo, queda en pausa a la espera de OK.
      result?.catch(() => alive && video.paused && setPhase('paused'));
    };

    const listeners: Record<string, () => void> = {
      loadedmetadata() {
        window.clearTimeout(loadTimer);
        const total = isFinite(video.duration) ? video.duration : 0;
        setDuration(total);
        if (startAt && (!total || startAt < total - 5)) {
          video.currentTime = startAt;
          setTime(startAt);
          lastSaved = startAt;
        }
        ready = true;
        setTracksVersion((v) => v + 1);
        play();
      },
      durationchange: () => setDuration(isFinite(video.duration) ? video.duration : 0),
      timeupdate() {
        if (!video.seeking && video.readyState > 2) clearStall();
        setTime(video.currentTime);
        if (!video.paused && Math.abs(video.currentTime - lastSaved) >= SAVE_EVERY_SECONDS) save();
      },
      playing() {
        clearStall();
        setPhase('playing');
        setBuffering(false);
      },
      pause() {
        clearStall();
        if (video.ended) return;
        setPhase('paused');
        save();
      },
      waiting() {
        setBuffering(true);
        if (ready && !stallTimer) {
          stallTimer = window.setTimeout(
            () => fail('La reproducción se detuvo. Revisa la conexión.'),
            STALL_TIMEOUT_MS,
          );
        }
      },
      seeked: () => setBuffering(false),
      canplay() {
        clearStall();
        setBuffering(false);
      },
      ended() {
        clearStall();
        save(video.duration);
        setPhase('ended');
      },
      error: () => fail('El televisor no pudo reproducir este video.'),
    };
    Object.keys(listeners).forEach((name) => video.addEventListener(name, listeners[name]));

    /** Primero se quitan los eventos: liberar el video no debe parecer otro fallo. */
    const release = () => {
      clearStall();
      Object.keys(listeners).forEach((name) => video.removeEventListener(name, listeners[name]));
      engineRef.current?.destroy();
      engineRef.current = null;
    };

    playbackService
      .getSource({ contentId: item.id, tmdbId: item.tmdbId, type: item.type, season, episode })
      .then((result) => {
        if (!alive) return;
        setSource(result);
        loadTimer = window.setTimeout(() => fail('El video tarda demasiado en responder.'), LOAD_TIMEOUT_MS);
        engineRef.current = createEngine(video, result, {
          onTracks: () => alive && setTracksVersion((v) => v + 1),
          onFatalError: () => fail('No se pudo reproducir la transmisión.'),
        });
      })
      .catch((reason: unknown) => fail(playbackMessage(reason)));

    // Al pasar a segundo plano se pausa y se guarda.
    const offVisibility = onVisibilityChange((visible) => {
      if (!visible) {
        video.pause();
        save();
      }
    });

    return () => {
      save();
      alive = false;
      window.clearTimeout(loadTimer);
      window.clearTimeout(seekRef.current.timer);
      offVisibility();
      release();
    };
  }, []);

  const play = () => {
    const result = videoRef.current?.play() as Promise<void> | undefined;
    result?.catch(() => undefined);
  };
  const pause = () => videoRef.current?.pause();

  const applySeek = () => {
    const video = videoRef.current;
    const { target, timer } = seekRef.current;
    window.clearTimeout(timer);
    seekRef.current.target = null;
    if (!video || target === null) return;
    video.currentTime = target;
    setTime(target);
    setPendingSeek(null);
  };

  /** Las pulsaciones seguidas se acumulan y se salta una sola vez. */
  const seekBy = (seconds: number) => {
    const video = videoRef.current;
    if (!video || !duration || phase === 'loading' || phase === 'error') return;
    const from = seekRef.current.target ?? video.currentTime;
    const target = Math.max(0, Math.min(from + seconds, duration - 1));
    window.clearTimeout(seekRef.current.timer);
    seekRef.current = { target, timer: window.setTimeout(applySeek, SEEK_DELAY_MS) };
    setPendingSeek(target);
  };

  return {
    source, phase, buffering, time, duration, error, pendingSeek, tracksVersion,
    engine: engineRef,
    play,
    pause,
    toggle: () => (videoRef.current?.paused ? play() : pause()),
    seekBy,
  };
}
