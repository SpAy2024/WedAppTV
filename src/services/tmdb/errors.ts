export type TmdbErrorKind = 'auth' | 'not-found' | 'rate-limit' | 'network' | 'timeout' | 'server' | 'parse';

export class TmdbError extends Error {
  readonly kind: TmdbErrorKind;
  readonly status: number;

  constructor(kind: TmdbErrorKind, status = 0) {
    super(`TMDb: ${kind}${status ? ` (HTTP ${status})` : ''}`);
    this.name = 'TmdbError';
    this.kind = kind;
    this.status = status;
  }

  get retryable(): boolean {
    return ['rate-limit', 'network', 'timeout', 'server'].indexOf(this.kind) >= 0;
  }
}

const MESSAGES: Record<TmdbErrorKind, string> = {
  auth: 'La clave de TMDb no es válida. Revisa el archivo .env y vuelve a compilar.',
  'not-found': 'Este contenido ya no está disponible.',
  'rate-limit': 'Demasiadas solicitudes. Espera un momento y vuelve a intentar.',
  network: 'Sin conexión. Revisa la red del televisor.',
  timeout: 'La conexión está muy lenta. Vuelve a intentar.',
  server: 'TMDb no está respondiendo. Intenta más tarde.',
  parse: 'Se recibió una respuesta no válida.',
};

export function errorMessage(error: unknown): string {
  return error instanceof TmdbError ? MESSAGES[error.kind] : 'Ocurrió un error inesperado.';
}
