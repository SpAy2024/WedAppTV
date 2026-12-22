/** Parte de la API de hls.js que usa la app. */
export interface HlsTrack {
  name?: string;
  lang?: string;
}

export interface HlsInstance {
  audioTracks: HlsTrack[];
  audioTrack: number;
  subtitleTracks: HlsTrack[];
  subtitleTrack: number;
  subtitleDisplay: boolean;
  loadSource(url: string): void;
  attachMedia(video: HTMLVideoElement): void;
  on(event: string, handler: (event: string, data: { fatal?: boolean; type?: string }) => void): void;
  startLoad(): void;
  recoverMediaError(): void;
  destroy(): void;
}

export interface HlsConstructor {
  new (config?: { startPosition?: number }): HlsInstance;
  isSupported(): boolean;
  Events: Record<string, string>;
}

declare global {
  interface Window {
    Hls?: HlsConstructor;
  }
}

/** Lo copia scripts/copy-hls.mjs desde node_modules. */
const SCRIPT = './vendor/hls.min.js';
let loading: Promise<HlsConstructor> | null = null;

/**
 * hls.js se carga solo si hace falta. Así un televisor con HLS nativo nunca
 * ejecuta (ni interpreta) la biblioteca.
 */
export function loadHls(): Promise<HlsConstructor> {
  if (window.Hls) return Promise.resolve(window.Hls);
  if (!loading) {
    loading = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      const fail = () => {
        loading = null;
        script.remove();
        reject(new Error('hls.js no disponible'));
      };
      script.src = SCRIPT;
      script.onload = () => (window.Hls ? resolve(window.Hls) : fail());
      script.onerror = fail;
      document.head.appendChild(script);
    });
  }
  return loading;
}
