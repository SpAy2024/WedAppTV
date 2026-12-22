import { FirebaseError } from './errors';
import { parseJson, type HttpResponse, type HttpTransport } from './http';

const IDENTITY = 'https://identitytoolkit.googleapis.com/v1/accounts:';
const TOKEN = 'https://securetoken.googleapis.com/v1/token';
const STORAGE_KEY = 'spaytv.session';
/** Renueva el token un poco antes de que venza. */
const MARGIN_MS = 60000;
const DEAD_SESSION = ['TOKEN_EXPIRED', 'USER_DISABLED', 'USER_NOT_FOUND', 'INVALID_REFRESH_TOKEN'];

export interface Account {
  uid: string;
  email: string;
}

interface StoredSession extends Account {
  idToken: string;
  refreshToken: string;
  expiresAt: number;
}

interface PasswordResponse {
  idToken: string;
  email: string;
  refreshToken: string;
  expiresIn: string;
  localId: string;
}

interface RefreshResponse {
  id_token: string;
  refresh_token: string;
  expires_in: string;
  user_id: string;
}

/** Error de Identity Toolkit: el código llega en error.message ("CODIGO : detalle"). */
function apiError(response: HttpResponse): FirebaseError {
  let code = '';
  try {
    code = String((JSON.parse(response.body) as { error: { message: string } }).error.message).split(/[ :]/)[0];
  } catch {
    // Respuesta sin cuerpo reconocible.
  }
  return new FirebaseError(response.status >= 500 ? 'server' : 'auth', code, response.status);
}

/** Autenticación por correo. La contraseña nunca se guarda. */
export class AuthService {
  private session: StoredSession | null;
  private refreshing: Promise<string> | null = null;
  private expiredListeners = new Set<() => void>();

  constructor(
    private readonly apiKey: string,
    private readonly transport: HttpTransport,
    private readonly storage: Storage | null,
  ) {
    this.session = this.read();
  }

  get account(): Account | null {
    return this.session ? { uid: this.session.uid, email: this.session.email } : null;
  }

  /** Se avisa cuando Firebase invalida la sesión (no ante fallos de red). */
  onSessionExpired(listener: () => void): () => void {
    this.expiredListeners.add(listener);
    return () => {
      this.expiredListeners.delete(listener);
    };
  }

  signIn(email: string, password: string): Promise<Account> {
    return this.passwordRequest('signInWithPassword', email, password);
  }

  signUp(email: string, password: string): Promise<Account> {
    return this.passwordRequest('signUp', email, password);
  }

  sendPasswordReset(email: string): Promise<void> {
    return this.post(`${IDENTITY}sendOobCode`, { requestType: 'PASSWORD_RESET', email }).then(() => undefined);
  }

  signOut(): void {
    this.session = null;
    this.refreshing = null;
    this.write();
  }

  getIdToken(forceRefresh = false): Promise<string> {
    const session = this.session;
    if (!session) return Promise.reject(new FirebaseError('session'));
    if (!forceRefresh && session.expiresAt - MARGIN_MS > Date.now()) return Promise.resolve(session.idToken);
    if (!this.refreshing) {
      const done = () => {
        if (this.refreshing === pending) this.refreshing = null;
      };
      const pending: Promise<string> = this.refresh(session).then(
        (token) => {
          done();
          return token;
        },
        (error) => {
          done();
          throw error;
        },
      );
      this.refreshing = pending;
    }
    return this.refreshing;
  }

  private refresh(session: StoredSession): Promise<string> {
    return this.transport({
      method: 'POST',
      url: `${TOKEN}?key=${encodeURIComponent(this.apiKey)}`,
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(session.refreshToken)}`,
    }).then((response) => {
      // La sesión pudo cerrarse o cambiar mientras se esperaba.
      if (this.session !== session) throw new FirebaseError('session');
      if (response.status !== 200) {
        const error = apiError(response);
        if (DEAD_SESSION.indexOf(error.code) >= 0) {
          this.signOut();
          this.expiredListeners.forEach((l) => l());
          throw new FirebaseError('session', error.code, response.status);
        }
        throw error;
      }
      const data = parseJson<RefreshResponse>(response.body);
      this.session = {
        uid: session.uid,
        email: session.email,
        idToken: data.id_token,
        refreshToken: data.refresh_token,
        expiresAt: Date.now() + Number(data.expires_in) * 1000,
      };
      this.write();
      return data.id_token;
    });
  }

  private passwordRequest(action: string, email: string, password: string): Promise<Account> {
    return this.post(`${IDENTITY}${action}`, { email, password, returnSecureToken: true }).then((body) => {
      const data = parseJson<PasswordResponse>(body);
      this.session = {
        uid: data.localId,
        email: data.email,
        idToken: data.idToken,
        refreshToken: data.refreshToken,
        expiresAt: Date.now() + Number(data.expiresIn) * 1000,
      };
      this.write();
      return { uid: data.localId, email: data.email };
    });
  }

  private post(url: string, payload: unknown): Promise<string> {
    return this.transport({
      method: 'POST',
      url: `${url}?key=${encodeURIComponent(this.apiKey)}`,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }).then((response) => {
      if (response.status !== 200) throw apiError(response);
      return response.body;
    });
  }

  private read(): StoredSession | null {
    try {
      const value = JSON.parse(this.storage?.getItem(STORAGE_KEY) ?? 'null') as StoredSession | null;
      return value && value.uid && value.refreshToken ? value : null;
    } catch {
      return null;
    }
  }

  private write(): void {
    try {
      if (this.session) this.storage?.setItem(STORAGE_KEY, JSON.stringify(this.session));
      else this.storage?.removeItem(STORAGE_KEY);
    } catch {
      // Sin almacenamiento: la sesión dura hasta cerrar la app.
    }
  }
}
