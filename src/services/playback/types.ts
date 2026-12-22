import type { ContentType } from '../../types/content';

/** Lo que el reproductor sabe del contenido: solo identificadores. */
export interface PlaybackRequest {
  contentId: string;
  tmdbId?: number;
  type: ContentType;
  /** Ausentes en películas. */
  season?: number;
  episode?: number;
}

export type StreamFormat = 'hls' | 'mp4';

/** Subtítulo WebVTT aparte del video: por dirección o con su texto. */
export interface ExternalSubtitle {
  /** Código de idioma, p. ej. "es". */
  language: string;
  label: string;
  url?: string;
  content?: string;
}

export interface PlaybackSource {
  /** Archivo MP4 o lista HLS. No admite páginas web ni reproductores incrustados. */
  url: string;
  format: StreamFormat;
  subtitles: ExternalSubtitle[];
  /** Aviso en pantalla, p. ej. que es un video de prueba. */
  notice?: string;
  /** Atribución que exija la licencia del video. */
  credit?: string;
}

/**
 * Origen de los enlaces. La fuente definitiva implementará esta interfaz y solo
 * debe entregar videos que se tenga permiso de reproducir.
 */
export interface PlaybackProvider {
  resolve(request: PlaybackRequest): Promise<PlaybackSource>;
}

export type PlaybackErrorKind = 'unavailable' | 'invalid' | 'network';

export class PlaybackError extends Error {
  constructor(readonly kind: PlaybackErrorKind) {
    super(`Playback: ${kind}`);
    this.name = 'PlaybackError';
  }
}

const MESSAGES: Record<PlaybackErrorKind, string> = {
  unavailable: 'Este título no tiene un video disponible.',
  invalid: 'La fuente entregó un enlace que la app no puede reproducir.',
  network: 'No se pudo obtener el video. Revisa la conexión.',
};

export function playbackMessage(error: unknown): string {
  return MESSAGES[error instanceof PlaybackError ? error.kind : 'network'];
}
