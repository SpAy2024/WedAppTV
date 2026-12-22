import { readJson, safeStorage, writeJson } from '../../utils/storage';
import type { PlaybackProvider, PlaybackRequest, PlaybackSource } from './types';

/**
 * Videos públicos para probar el reproductor mientras no exista una fuente propia.
 * NO corresponden al título elegido: la pantalla lo avisa.
 */
export type TestVideoId = 'auto' | 'bunny' | 'sintel' | 'tracks';

export const TEST_VIDEO_OPTIONS: Array<{ value: TestVideoId; label: string }> = [
  { value: 'auto', label: 'Automático' },
  { value: 'bunny', label: 'Big Buck Bunny (HLS)' },
  { value: 'sintel', label: 'Tráiler de Sintel (MP4, corto)' },
  { value: 'tracks', label: 'Muestra de Apple (HLS, pistas)' },
];

const NOTICE = 'VIDEO DE PRUEBA · no corresponde al título elegido';

/** Texto propio para comprobar la selección y sincronización de subtítulos. */
const SAMPLE_VTT = `WEBVTT

00:00:01.000 --> 00:00:06.000
Subtítulo de prueba de SPAY TV.

00:00:08.000 --> 00:00:14.000
Si lees esto, los subtítulos funcionan.

00:00:16.000 --> 00:00:45.000
Puedes activarlos o quitarlos con el control remoto.
`;

const VIDEOS: Record<Exclude<TestVideoId, 'auto'>, PlaybackSource> = {
  bunny: {
    url: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    format: 'hls',
    subtitles: [],
    notice: NOTICE,
    credit: 'Big Buck Bunny © Blender Foundation · CC BY 3.0 · peach.blender.org',
  },
  sintel: {
    url: 'https://media.w3.org/2010/05/sintel/trailer.mp4',
    format: 'mp4',
    subtitles: [{ language: 'es', label: 'Español (prueba)', content: SAMPLE_VTT }],
    notice: NOTICE,
    credit: 'Sintel © Blender Foundation · CC BY 3.0 · durian.blender.org',
  },
  tracks: {
    url: 'https://devstreaming-cdn.apple.com/videos/streaming/examples/bipbop_adv_example_hevc/master.m3u8',
    format: 'hls',
    subtitles: [],
    notice: NOTICE,
    credit: 'Transmisión de ejemplo de Apple, solo para pruebas',
  },
};

const STORAGE_KEY = 'spaytv.testVideo';

export function selectedTestVideo(): TestVideoId {
  const value = readJson<string>(safeStorage(), STORAGE_KEY, 'auto');
  return TEST_VIDEO_OPTIONS.some((o) => o.value === value) ? (value as TestVideoId) : 'auto';
}

export function selectTestVideo(id: TestVideoId): void {
  writeJson(safeStorage(), STORAGE_KEY, id);
}

export const testVideoProvider: PlaybackProvider = {
  resolve(request: PlaybackRequest) {
    const chosen = selectedTestVideo();
    // Automático: el video corto en episodios permite probar el paso al siguiente.
    const id = chosen !== 'auto' ? chosen : request.type === 'series' ? 'sintel' : 'bunny';
    return Promise.resolve(VIDEOS[id]);
  },
};
