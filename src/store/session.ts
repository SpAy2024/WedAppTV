import { authService, firestore, realtimeDb } from '../services/firebase';
import { isFirebaseEnabled } from '../services/firebase/config';
import { FirebaseError } from '../services/firebase/errors';
import { onVisibilityChange } from '../services/webos/lifecycle';
import { firebaseRemote, profileDataPath, userData } from '../services/userdata';
import {
  MAIN_PROFILE, ProfileService, type Profile, type ProfilePreferences,
} from '../services/userdata/profileService';
import { GUEST } from '../services/userdata/userDataStore';
import { readJson, safeStorage, writeJson } from '../utils/storage';
import { searchStore } from './searchStore';

export type SessionPhase = 'auth' | 'loading' | 'profiles' | 'ready';

export interface SessionState {
  phase: SessionPhase;
  /** null en modo invitado. */
  email: string | null;
  profiles: Profile[];
  profile: Profile | null;
  error: unknown;
  notice: string;
}

const GUEST_FLAG = 'spaytv.guest';
const SYNC_EVERY_MS = 60000;

const storage = safeStorage();
const profileService = new ProfileService(firestore);
const cacheKey = (uid: string) => `spaytv.profiles.${uid}`;
const lastKey = (uid: string) => `spaytv.lastProfile.${uid}`;
const namespaceOf = (uid: string, profileId: string) => `${uid}.${profileId}`;

let state: SessionState = { phase: 'loading', email: null, profiles: [], profile: null, error: null, notice: '' };
const listeners = new Set<() => void>();
/** Cambia con cada acceso o salida: descarta respuestas antiguas. */
let epoch = 0;

function update(change: Partial<SessionState>): void {
  state = { ...state, ...change };
  listeners.forEach((l) => l());
}

function enterGuest(): void {
  epoch++;
  userData.open(GUEST, null);
  searchStore.open(GUEST);
  update({ phase: 'ready', email: null, profiles: [], profile: null, error: null });
}

function selectProfile(profile: Profile): void {
  const account = authService.account;
  if (!account) return;
  writeJson(storage, lastKey(account.uid), profile.id);
  const namespace = namespaceOf(account.uid, profile.id);
  userData.open(namespace, firebaseRemote(account.uid, profile.id));
  searchStore.open(namespace);
  update({ phase: 'ready', profile, error: null });
}

function loadProfiles(alwaysAsk: boolean): void {
  const account = authService.account;
  if (!account) return;
  const mine = ++epoch;
  const cached = readJson<Profile[]>(storage, cacheKey(account.uid), []);

  const show = (profiles: Profile[]) => {
    if (profiles.length === 1 && !alwaysAsk) {
      update({ profiles });
      selectProfile(profiles[0]);
    } else {
      update({ phase: 'profiles', profiles });
    }
  };

  update({ phase: 'loading', email: account.email, error: null, profiles: cached, profile: null });
  profileService.list(account.uid).then(
    (profiles) => {
      if (mine !== epoch) return;
      writeJson(storage, cacheKey(account.uid), profiles);
      show(profiles);
    },
    (error: unknown) => {
      if (mine !== epoch) return;
      // Sin red se puede entrar con los perfiles ya conocidos.
      if (cached.length) show(cached);
      else update({ phase: 'profiles', profiles: [], error });
    },
  );
}

function setProfiles(profiles: Profile[]): void {
  const account = authService.account;
  if (account) writeJson(storage, cacheKey(account.uid), profiles);
  update({ profiles });
}

export const session = {
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  get: (): SessionState => state,

  start(): void {
    if (!isFirebaseEnabled) enterGuest();
    else if (authService.account) loadProfiles(false);
    else if (readJson(storage, GUEST_FLAG, false)) enterGuest();
    else update({ phase: 'auth' });
  },

  continueAsGuest(): void {
    writeJson(storage, GUEST_FLAG, true);
    enterGuest();
  },

  showAuth(): void {
    epoch++;
    update({ phase: 'auth', notice: '', error: null });
  },

  signIn(email: string, password: string, register: boolean): Promise<void> {
    const request = register ? authService.signUp(email, password) : authService.signIn(email, password);
    return request.then(() => {
      writeJson(storage, GUEST_FLAG, false);
      update({ notice: '' });
      loadProfiles(false);
    });
  },

  sendPasswordReset: (email: string): Promise<void> => authService.sendPasswordReset(email),

  retryProfiles: (): void => loadProfiles(true),
  chooseProfile: (): void => {
    update({ phase: 'profiles', error: null });
  },
  selectProfile,

  createProfile(name: string): Promise<void> {
    const account = authService.account;
    if (!account) return Promise.reject(new FirebaseError('session'));
    return profileService.create(account.uid, name, state.profiles.length).then((profile) => {
      setProfiles(state.profiles.concat(profile));
    });
  },

  /** Borra el perfil con sus datos. El principal no se puede borrar. */
  deleteProfile(profileId: string): Promise<void> {
    const account = authService.account;
    if (!account || profileId === MAIN_PROFILE) return Promise.resolve();
    // El perfil activo se cierra primero para que su cola no vuelva a crear datos.
    if (state.profile?.id === profileId) {
      userData.open(GUEST, null);
      update({ profile: null });
    }
    return realtimeDb
      .delete(profileDataPath(account.uid, profileId))
      .then(() => profileService.remove(account.uid, profileId))
      .then(() => {
        userData.removeStored(namespaceOf(account.uid, profileId));
        searchStore.removeStored(namespaceOf(account.uid, profileId));
        setProfiles(state.profiles.filter((p) => p.id !== profileId));
      });
  },

  updatePreferences(change: Partial<ProfilePreferences>): Promise<void> {
    const account = authService.account;
    const current = state.profile;
    if (!account || !current) return Promise.resolve();
    return profileService.save(account.uid, { ...current, ...change }).then((profile) => {
      setProfiles(state.profiles.map((p) => (p.id === profile.id ? profile : p)));
      if (state.profile?.id === profile.id) update({ profile });
    });
  },

  /** Cierra sesión y elimina del televisor los datos de la cuenta. */
  signOut(notice = ''): void {
    const account = authService.account;
    epoch++;
    userData.open(GUEST, null);
    searchStore.open(GUEST);
    if (account) {
      state.profiles.forEach((p) => {
        userData.removeStored(namespaceOf(account.uid, p.id));
        searchStore.removeStored(namespaceOf(account.uid, p.id));
      });
      try {
        storage?.removeItem(cacheKey(account.uid));
        storage?.removeItem(lastKey(account.uid));
      } catch {
        // Almacenamiento no disponible.
      }
    }
    authService.signOut();
    update({ phase: 'auth', email: null, profiles: [], profile: null, error: null, notice });
  },
};

// Sesión invalidada por Firebase: se conserva la copia local y su cola.
authService.onSessionExpired(() => {
  epoch++;
  userData.open(GUEST, null);
  searchStore.open(GUEST);
  update({ phase: 'auth', email: null, profiles: [], profile: null, notice: 'La sesión venció. Vuelve a iniciar sesión.' });
});

/** Reintentos: al recuperar la red, al volver a la app y cada minuto si hay pendientes. */
export function startAutoSync(): () => void {
  const sync = () => userData.sync();
  window.addEventListener('online', sync);
  const offVisibility = onVisibilityChange((visible) => visible && sync());
  const timer = window.setInterval(() => userData.getSnapshot().pending && sync(), SYNC_EVERY_MS);
  return () => {
    window.removeEventListener('online', sync);
    offVisibility();
    window.clearInterval(timer);
  };
}
