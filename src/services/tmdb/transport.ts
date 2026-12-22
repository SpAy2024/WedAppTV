export interface TransportResponse {
  status: number;
  body: string;
  /** Segundos indicados por la cabecera Retry-After, si es legible. */
  retryAfter: number | null;
}

export type Transport = (url: string) => Promise<TransportResponse>;

const TIMEOUT_MS = 12000;

/** XMLHttpRequest: tiene timeout nativo y funciona en Chromium 53 (sin AbortController). */
export const xhrTransport: Transport = (url) =>
  new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('GET', url);
    xhr.timeout = TIMEOUT_MS;
    xhr.setRequestHeader('Accept', 'application/json');
    xhr.onload = () => {
      // Solo se lee si el servidor la expone por CORS.
      const exposed = /^retry-after:\s*(\d+)/im.exec(xhr.getAllResponseHeaders());
      resolve({ status: xhr.status, body: xhr.responseText, retryAfter: exposed ? Number(exposed[1]) : null });
    };
    xhr.onerror = () => reject(new Error('network'));
    xhr.ontimeout = () => reject(new Error('timeout'));
    xhr.send();
  });
