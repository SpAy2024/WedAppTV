/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_TMDB_API_KEY?: string;
  readonly VITE_TMDB_BASE_URL?: string;
  readonly VITE_TMDB_IMAGE_BASE_URL?: string;
  readonly VITE_TMDB_LANGUAGE?: string;
  readonly VITE_TMDB_REGION?: string;
  readonly VITE_TMDB_USE_PROXY?: string;
  readonly VITE_TRAILER_PLAYER_URL?: string;
  readonly VITE_VIDEOAPI_BASE_URL?: string;
  readonly VITE_VIDEOAPI_API_PROXY?: string;
  readonly VITE_FIREBASE_API_KEY?: string;
  readonly VITE_FIREBASE_PROJECT_ID?: string;
  readonly VITE_FIREBASE_DATABASE_URL?: string;
}
