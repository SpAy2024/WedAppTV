import { safeStorage } from '../../utils/storage';
import { AuthService } from './authService';
import { firebaseConfig } from './config';
import { RealtimeDatabase } from './database';
import { Firestore } from './firestore';
import { firebaseTransport } from './http';

export const authService = new AuthService(firebaseConfig.apiKey, firebaseTransport, safeStorage());
export const realtimeDb = new RealtimeDatabase(firebaseConfig.databaseUrl, authService, firebaseTransport);
export const firestore = new Firestore(firebaseConfig.projectId, authService, firebaseTransport);
