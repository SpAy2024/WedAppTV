const env = import.meta.env;
const clean = (value: string | undefined) => (value ?? '').trim();

export const firebaseConfig = {
  apiKey: clean(env.VITE_FIREBASE_API_KEY),
  projectId: clean(env.VITE_FIREBASE_PROJECT_ID),
  databaseUrl: clean(env.VITE_FIREBASE_DATABASE_URL).replace(/\/+$/, ''),
};

/**
 * Las APIs REST solo necesitan estos tres datos. AUTH_DOMAIN, STORAGE_BUCKET,
 * MESSAGING_SENDER_ID y APP_ID pueden quedar en .env sin usarse.
 */
export const isFirebaseEnabled =
  !!firebaseConfig.apiKey && !!firebaseConfig.projectId && /^https:\/\//.test(firebaseConfig.databaseUrl);
