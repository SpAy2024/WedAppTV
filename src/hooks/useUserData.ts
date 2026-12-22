import { useSyncExternalStore } from 'react';
import { userData } from '../services/userdata';
import { session } from '../store/session';
import type { UserSnapshot } from '../services/userdata/userDataStore';

export function useUserData(): UserSnapshot {
  return useSyncExternalStore(userData.subscribe, userData.getSnapshot);
}

export function useSession() {
  return useSyncExternalStore(session.subscribe, session.get);
}
