const env = import.meta.env;

const withSlash = (url: string) => (url.endsWith('/') ? url : `${url}/`);

export const tmdbConfig = {
  apiKey: (env.VITE_TMDB_API_KEY ?? '').trim(),
  baseUrl: (env.VITE_TMDB_BASE_URL || 'https://api.themoviedb.org/3').replace(/\/+$/, ''),
  /** Respaldo si /configuration no responde. */
  imageBaseUrl: withSlash(env.VITE_TMDB_IMAGE_BASE_URL || 'https://image.tmdb.org/t/p/'),
  language: env.VITE_TMDB_LANGUAGE || 'es-MX',
  /** País preferido para la clasificación por edades. */
  region: env.VITE_TMDB_REGION || 'MX',
  /** true: VITE_TMDB_BASE_URL apunta a un backend propio que añade la clave. */
  useProxy: env.VITE_TMDB_USE_PROXY === 'true',
};

export const isTmdbEnabled = tmdbConfig.useProxy || tmdbConfig.apiKey !== '';
