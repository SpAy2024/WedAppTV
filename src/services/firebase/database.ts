import type { AuthService } from './authService';
import { parseJson, statusError, type HttpRequest, type HttpTransport } from './http';

/** Realtime Database por REST. El token va en el parámetro auth. */
export class RealtimeDatabase {
  constructor(
    private readonly baseUrl: string,
    private readonly auth: AuthService,
    private readonly transport: HttpTransport,
  ) {}

  get<T>(path: string): Promise<T | null> {
    return this.request<T | null>('GET', path);
  }

  put(path: string, value: unknown): Promise<void> {
    return this.request('PUT', path, value).then(() => undefined);
  }

  delete(path: string): Promise<void> {
    return this.request('DELETE', path).then(() => undefined);
  }

  private request<T>(method: HttpRequest['method'], path: string, value?: unknown, retried = false): Promise<T> {
    return this.auth.getIdToken(retried).then((token) =>
      this.transport({
        method,
        url: `${this.baseUrl}/${path}.json?auth=${encodeURIComponent(token)}`,
        // Sin Content-Type propio: evita una comprobación CORS adicional.
        body: value === undefined ? undefined : JSON.stringify(value),
      }).then((response) => {
        if (response.status === 200) return parseJson<T>(response.body);
        if (response.status === 401 && !retried) return this.request<T>(method, path, value, true);
        throw statusError(response.status);
      }),
    );
  }
}
