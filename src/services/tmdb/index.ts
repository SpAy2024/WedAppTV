import { ResponseCache } from './cache';
import { TmdbClient } from './client';
import { tmdbConfig } from './config';
import { ImageResolver } from './images';
import { RequestQueue } from './requestQueue';
import { TmdbApi } from './tmdbApi';
import { xhrTransport } from './transport';

function safeStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

const client = new TmdbClient({
  baseUrl: tmdbConfig.baseUrl,
  apiKey: tmdbConfig.useProxy ? '' : tmdbConfig.apiKey,
  language: tmdbConfig.language,
  transport: xhrTransport,
  cache: new ResponseCache(safeStorage()),
  queue: new RequestQueue(),
});

export const tmdbApi = new TmdbApi(
  client,
  new ImageResolver(client, tmdbConfig.imageBaseUrl),
  tmdbConfig.language,
  tmdbConfig.region,
);
