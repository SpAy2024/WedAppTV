import { PlaybackService } from './playbackService';
import { testVideoProvider } from './testVideos';

/** La fuente definitiva está pendiente: aquí se cambiará el proveedor. */
export const playbackService = new PlaybackService(testVideoProvider);
