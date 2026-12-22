import { PlaybackError, type PlaybackProvider, type PlaybackRequest, type PlaybackSource } from './types';

/** Punto único para pedir un video. No depende del catálogo ni de TMDb. */
export class PlaybackService {
  constructor(private readonly provider: PlaybackProvider) {}

  getSource(request: PlaybackRequest): Promise<PlaybackSource> {
    if (!request.contentId || (request.type === 'series' && request.episode === undefined)) {
      return Promise.reject(new PlaybackError('unavailable'));
    }
    return this.provider.resolve(request).then((source) => {
      if (!source || !/^https:\/\//i.test(source.url) || (source.format !== 'hls' && source.format !== 'mp4')) {
        throw new PlaybackError('invalid');
      }
      return source;
    });
  }
}
