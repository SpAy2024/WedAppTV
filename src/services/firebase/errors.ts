export type FirebaseErrorKind = 'auth' | 'session' | 'permission' | 'network' | 'invalid' | 'server';

export class FirebaseError extends Error {
  constructor(
    readonly kind: FirebaseErrorKind,
    /** Código de Firebase, p. ej. EMAIL_EXISTS. */
    readonly code = '',
    readonly status = 0,
  ) {
    super(`Firebase: ${kind} ${code} ${status || ''}`.trim());
    this.name = 'FirebaseError';
  }
}

const BY_CODE: Record<string, string> = {
  EMAIL_EXISTS: 'Ese correo ya tiene una cuenta.',
  EMAIL_NOT_FOUND: 'Correo o contraseña incorrectos.',
  INVALID_PASSWORD: 'Correo o contraseña incorrectos.',
  INVALID_LOGIN_CREDENTIALS: 'Correo o contraseña incorrectos.',
  INVALID_EMAIL: 'El correo no es válido.',
  WEAK_PASSWORD: 'La contraseña es demasiado débil.',
  USER_DISABLED: 'Esta cuenta está deshabilitada.',
  OPERATION_NOT_ALLOWED: 'Activa el acceso con correo y contraseña en Firebase.',
  TOO_MANY_ATTEMPTS_TRY_LATER: 'Demasiados intentos. Espera unos minutos.',
};

const BY_KIND: Record<FirebaseErrorKind, string> = {
  auth: 'No se pudo completar el acceso.',
  session: 'La sesión venció. Vuelve a iniciar sesión.',
  permission: 'Permiso denegado. Revisa las reglas de seguridad de Firebase.',
  network: 'Sin conexión. Revisa la red del televisor.',
  invalid: 'Firebase rechazó los datos.',
  server: 'Firebase no está respondiendo. Intenta más tarde.',
};

export function firebaseMessage(error: unknown): string {
  if (!(error instanceof FirebaseError)) return 'Ocurrió un error inesperado.';
  return BY_CODE[error.code] ?? BY_KIND[error.kind];
}
