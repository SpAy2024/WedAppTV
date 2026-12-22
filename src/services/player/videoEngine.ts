import type { PlaybackSource } from '../playback/types';
import { loadHls, type HlsInstance, type HlsTrack } from './hlsLoader';

export interface MediaTrack {
  id: number;
  language: string;
  label: string;
  active: boolean;
}

export interface VideoEngine {
  /** Lista vacía si el televisor no permite elegir. */
  audioTracks(): MediaTrack[];
  selectAudio(id: number): void;
  /** Subtítulos incluidos dentro de la transmisión. */
  textTracks(): MediaTrack[];
  /** -1 los quita. */
  selectText(id: number): void;
  destroy(): void;
}

export interface EngineEvents {
  onTracks: () => void;
  onFatalError: () => void;
}

/** audioTracks no está en todos los motores: se detecta en cada televisor. */
interface NativeAudioTrack {
  enabled: boolean;
  language: string;
  label: string;
}
interface NativeAudioList {
  length: number;
  [index: number]: NativeAudioTrack;
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
}

const audioList = (video: HTMLVideoElement): NativeAudioList | undefined =>
  (video as unknown as { audioTracks?: NativeAudioList }).audioTracks;

function subtitleTracksOf(video: HTMLVideoElement): TextTrack[] {
  const result: TextTrack[] = [];
  const list = video.textTracks;
  for (let i = 0; list && i < list.length; i++) {
    if (list[i].kind === 'subtitles' || list[i].kind === 'captions') result.push(list[i]);
  }
  return result;
}

/** Reproducción del propio televisor: MP4 y, en webOS, HLS. */
function nativeEngine(video: HTMLVideoElement, url: string, events: EngineEvents): VideoEngine {
  const lists = [audioList(video), video.textTracks as unknown as NativeAudioList];
  lists.forEach((l) => l?.addEventListener?.('addtrack', events.onTracks));
  video.src = url;
  video.load();
  return {
    audioTracks() {
      const list = audioList(video);
      const result: MediaTrack[] = [];
      for (let i = 0; list && i < list.length; i++) {
        result.push({ id: i, language: list[i].language, label: list[i].label, active: list[i].enabled });
      }
      return result;
    },
    selectAudio(id) {
      const list = audioList(video);
      for (let i = 0; list && i < list.length; i++) list[i].enabled = i === id;
      events.onTracks();
    },
    textTracks: () =>
      subtitleTracksOf(video).map((t, id) => ({
        id, language: t.language, label: t.label, active: t.mode === 'showing',
      })),
    selectText(id) {
      subtitleTracksOf(video).forEach((t, i) => {
        t.mode = i === id ? 'showing' : 'disabled';
      });
      events.onTracks();
    },
    destroy() {
      lists.forEach((l) => l?.removeEventListener?.('addtrack', events.onTracks));
      // webOS necesita que se libere el decodificador antes de abrir otro video.
      video.pause();
      video.removeAttribute('src');
      video.load();
    },
  };
}

const fromHls = (tracks: HlsTrack[], current: number): MediaTrack[] =>
  tracks.map((t, id) => ({ id, language: t.lang ?? '', label: t.name ?? '', active: id === current }));

/** Para navegadores sin HLS propio. */
function hlsEngine(video: HTMLVideoElement, url: string, events: EngineEvents): VideoEngine {
  let hls: HlsInstance | null = null;
  let destroyed = false;

  loadHls().then(
    (Hls) => {
      if (destroyed) return;
      if (!Hls.isSupported()) {
        events.onFatalError();
        return;
      }
      const instance = new Hls();
      hls = instance;
      let networkRetried = false;
      let mediaRetried = false;
      ['MANIFEST_PARSED', 'AUDIO_TRACKS_UPDATED', 'SUBTITLE_TRACKS_UPDATED', 'AUDIO_TRACK_SWITCHED']
        .forEach((name) => instance.on(Hls.Events[name], events.onTracks));
      instance.on(Hls.Events.ERROR, (_event, data) => {
        if (!data.fatal) return;
        // Un intento de recuperación por cada tipo de fallo.
        if (data.type === 'networkError' && !networkRetried) {
          networkRetried = true;
          instance.startLoad();
        } else if (data.type === 'mediaError' && !mediaRetried) {
          mediaRetried = true;
          instance.recoverMediaError();
        } else events.onFatalError();
      });
      instance.loadSource(url);
      instance.attachMedia(video);
    },
    () => {
      if (!destroyed) events.onFatalError();
    },
  );

  return {
    audioTracks: () => (hls ? fromHls(hls.audioTracks, hls.audioTrack) : []),
    selectAudio(id) {
      if (hls) hls.audioTrack = id;
      events.onTracks();
    },
    textTracks: () => (hls ? fromHls(hls.subtitleTracks, hls.subtitleTrack) : []),
    selectText(id) {
      if (hls) {
        hls.subtitleDisplay = id >= 0;
        hls.subtitleTrack = id;
      }
      events.onTracks();
    },
    destroy() {
      destroyed = true;
      hls?.destroy();
      hls = null;
      video.pause();
      video.removeAttribute('src');
      video.load();
    },
  };
}

export function createEngine(video: HTMLVideoElement, source: PlaybackSource, events: EngineEvents): VideoEngine {
  const native = source.format !== 'hls' || video.canPlayType('application/vnd.apple.mpegurl') !== '';
  return native ? nativeEngine(video, source.url, events) : hlsEngine(video, source.url, events);
}
