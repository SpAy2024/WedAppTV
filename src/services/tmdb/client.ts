import { ResponseCache } from './cache';
import { TmdbError } from './errors';
import { RequestQueue } from './requestQueue';
import type { Transport } from './transport';

export type Params = Record<string, string | number | boolean | undefined>;

export interface RequestOptions {
  ttlMs?: number;
  /** Guardar también en localStorage (arranque rápido y respaldo sin red). */
  persist?: boolean;
}

export interface ClientOptions {
  baseUrl: string;
  apiKey: string;
  language: string;
  transport: Transport;
  cache: ResponseCache;
  queue: RequestQueue;
  retryDelaysMs?: number[];
}

const DEFAULT_TTL_MS = 15 * 60 * 1000;

export class TmdbClient {
  private inFlight = new Map<string, Promise<unknown>>();

  constructor(private readonly options: ClientOptions) {}

  get<T>(path: string, params: Params = {}, request: RequestOptions = {}): Promise<T> {
    const query = this.query({ language: this.options.language, ...params });
    const key = `${path}?${query}`; // La clave de API no forma parte de la caché.

    const cached = this.options.cache.get(key);
    if (cached && cached.expiresAt > Date.now()) return Promise.resolve(cached.value as T);

    const pending = this.inFlight.get(key);
    if (pending) return pending as Promise<T>;

    const auth = this.options.apiKey ? `&api_key=${encodeURIComponent(this.options.apiKey)}` : '';
    const promise = this.fetchWithRetry(`${this.options.baseUrl}${path}?${query}${auth}`, 0).then(
      (value) => {
        this.inFlight.delete(key);
        this.options.cache.set(key, value, request.ttlMs ?? DEFAULT_TTL_MS, !!request.persist);
        return value as T;
      },
      (error: TmdbError) => {
        this.inFlight.delete(key);
        if (cached && error.retryable) return cached.value as T;
        throw error;
      },
    );
    this.inFlight.set(key, promise);
    return promise;
  }

  private query(params: Params): string {
    return Object.keys(params)
      .filter((k) => params[k] !== undefined && params[k] !== '')
      .sort()
      .map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(String(params[k]))}`)
      .join('&');
  }

  private fetchWithRetry(url: string, attempt: number): Promise<unknown> {
    const delays = this.options.retryDelaysMs ?? [800, 2500];
    return this.options.queue
      .run(() => this.fetchOnce(url))
      .catch((error: TmdbError) => {
        if (!error.retryable || attempt >= delays.length) throw error;
        return new Promise<void>((r) => setTimeout(r, delays[attempt])).then(() =>
          this.fetchWithRetry(url, attempt + 1),
        );
      });
  }

  private fetchOnce(url: string): Promise<unknown> {
    return this.options.transport(url).then(
      (response) => {
        const { status } = response;
        if (status >= 200 && status < 300) {
          try {
            return JSON.parse(response.body) as unknown;
          } catch {
            throw new TmdbError('parse', status);
          }
        }
        if (status === 429) {
          this.options.queue.pause((response.retryAfter ?? 2) * 1000);
          throw new TmdbError('rate-limit', status);
        }
        if (status === 401 || status === 403) throw new TmdbError('auth', status);
        if (status === 404) throw new TmdbError('not-found', status);
        throw new TmdbError(status === 0 ? 'network' : 'server', status);
      },
      (error: Error) => {
        throw new TmdbError(error.message === 'timeout' ? 'timeout' : 'network');
      },
    );
  }
}
