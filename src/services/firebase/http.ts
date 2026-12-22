import { FirebaseError } from './errors';

export interface HttpRequest {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  url: string;
  headers?: Record<string, string>;
  body?: string;
}

export interface HttpResponse {
  status: number;
  body: string;
}

export type HttpTransport = (request: HttpRequest) => Promise<HttpResponse>;

const TIMEOUT_MS = 12000;

export const firebaseTransport: HttpTransport = ({ method, url, headers, body }) =>
  new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, url);
    xhr.timeout = TIMEOUT_MS;
    Object.keys(headers ?? {}).forEach((name) => xhr.setRequestHeader(name, headers![name]));
    xhr.onload = () => resolve({ status: xhr.status, body: xhr.responseText });
    xhr.onerror = () => reject(new FirebaseError('network'));
    xhr.ontimeout = () => reject(new FirebaseError('network'));
    xhr.send(body ?? null);
  });

export function parseJson<T>(body: string): T {
  try {
    return (body ? JSON.parse(body) : null) as T;
  } catch {
    throw new FirebaseError('server');
  }
}

export function statusError(status: number): FirebaseError {
  if (status === 401 || status === 403) return new FirebaseError('permission', '', status);
  if (status === 400) return new FirebaseError('invalid', '', status);
  return new FirebaseError(status === 0 ? 'network' : 'server', '', status);
}
