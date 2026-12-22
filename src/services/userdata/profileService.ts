import type { Fields, Firestore } from '../firebase/firestore';

export interface ProfilePreferences {
  /** Idiomas preferidos para el reproductor. '' = automático. */
  audioLanguage: string;
  subtitleLanguage: string;
}

export interface Profile extends ProfilePreferences {
  id: string;
  name: string;
  hue: number;
  createdAt: number;
}

export const MAX_PROFILES = 5;
export const MAIN_PROFILE = 'main';
const HUES = [352, 210, 140, 35, 275];

export function toProfile(id: string, data: Fields): Profile {
  return {
    id,
    name: String(data.name || 'Perfil'),
    hue: Number(data.hue) || 0,
    createdAt: Number(data.createdAt) || 0,
    audioLanguage: String(data.audioLanguage || ''),
    subtitleLanguage: String(data.subtitleLanguage || ''),
  };
}

/** Perfiles y preferencias en Firestore. */
export class ProfileService {
  constructor(private readonly db: Firestore) {}

  /** Una cuenta nueva recibe el perfil "Principal" (ID fijo: no se duplica). */
  list(uid: string): Promise<Profile[]> {
    return this.db.list(`users/${uid}/profiles`).then((documents) => {
      if (documents.length) {
        return documents.map((d) => toProfile(d.id, d.data)).sort((a, b) => a.createdAt - b.createdAt);
      }
      return this.db
        .set(`users/${uid}`, { createdAt: Date.now(), schemaVersion: 1 })
        .then(() => this.save(uid, this.draft(MAIN_PROFILE, 'Principal', 0)))
        .then((profile) => [profile]);
    });
  }

  create(uid: string, name: string, index: number): Promise<Profile> {
    return this.save(uid, this.draft(`p${Date.now().toString(36)}`, name, index));
  }

  save(uid: string, profile: Profile): Promise<Profile> {
    const { id, ...fields } = profile;
    return this.db.set(`users/${uid}/profiles/${id}`, fields).then(() => profile);
  }

  remove(uid: string, profileId: string): Promise<void> {
    return this.db.delete(`users/${uid}/profiles/${profileId}`);
  }

  private draft(id: string, name: string, index: number): Profile {
    return {
      id,
      name: name.trim().slice(0, 20),
      hue: HUES[index % HUES.length],
      createdAt: Date.now(),
      audioLanguage: '',
      subtitleLanguage: '',
    };
  }
}
