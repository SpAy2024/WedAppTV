import { safeStorage } from '../../utils/storage';
import { realtimeDb } from '../firebase';
import { UserDataStore, type RemoteData } from './userDataStore';

export const userData = new UserDataStore(safeStorage());

export const profileDataPath = (uid: string, profileId: string): string => `users/${uid}/profiles/${profileId}`;

export function firebaseRemote(uid: string, profileId: string): RemoteData {
  const root = profileDataPath(uid, profileId);
  return {
    load: () => realtimeDb.get(root),
    write: (path, value) =>
      value === null ? realtimeDb.delete(`${root}/${path}`) : realtimeDb.put(`${root}/${path}`, value),
  };
}
