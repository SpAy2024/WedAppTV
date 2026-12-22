import { useCallback, useEffect, useRef, useState } from 'react';
import { ButtonRow, type ButtonAction } from '../../components/Focusable/ButtonRow';
import { TextField } from '../../components/Keyboard/TextField';
import { TextKeyboard } from '../../components/Keyboard/TextKeyboard';
import { firebaseMessage } from '../../services/firebase/errors';
import { focusEngine } from '../../store/focusEngine';
import { session } from '../../store/session';
import styles from './AuthPage.module.css';

export type AuthMode = 'welcome' | 'signin' | 'signup';

export const authScope = (mode: AuthMode): string => `gate:auth:${mode}`;

export function AuthWelcome({ notice, onMode }: { notice: string; onMode: (mode: AuthMode) => void }) {
  return (
    <div className={styles.welcome}>
      <h1>
        SPAY <em>TV</em>
      </h1>
      <p>{notice || 'Inicia sesión para tener tu lista y tu progreso en tu cuenta.'}</p>
      <ButtonRow
        scope={authScope('welcome')}
        rowId="actions"
        order={0}
        actions={[
          { label: 'INICIAR SESIÓN', onSelect: () => onMode('signin') },
          { label: 'CREAR CUENTA', onSelect: () => onMode('signup') },
          { label: 'CONTINUAR SIN CUENTA', onSelect: session.continueAsGuest },
        ]}
      />
    </div>
  );
}

const MAX_EMAIL = 100;
const MAX_PASSWORD = 64;
const MIN_PASSWORD = 6;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function AuthForm({ mode, onBack }: { mode: 'signin' | 'signup'; onBack: () => void }) {
  const scope = authScope(mode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [field, setField] = useState<'email' | 'password'>('email');
  const [reveal, setReveal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const mounted = useRef(true);
  useEffect(() => () => { mounted.current = false; }, []);

  const type = useCallback(
    (text: string) => {
      if (text === ' ' && field === 'email') return;
      if (field === 'email') setEmail((v) => (v + text).slice(0, MAX_EMAIL));
      else setPassword((v) => (v + text).slice(0, MAX_PASSWORD));
    },
    [field],
  );
  const erase = useCallback(
    () => (field === 'email' ? setEmail : setPassword)((v) => v.slice(0, -1)),
    [field],
  );

  const run = (task: () => Promise<void>, success = '') => {
    if (busy) return;
    setBusy(true);
    setMessage('Conectando…');
    task().then(
      () => {
        if (!mounted.current) return;
        setBusy(false);
        setMessage(success);
      },
      (error: unknown) => {
        if (!mounted.current) return;
        setBusy(false);
        setMessage(firebaseMessage(error));
      },
    );
  };

  const submit = () => {
    if (!EMAIL_PATTERN.test(email)) setMessage('Escribe un correo válido.');
    else if (password.length < MIN_PASSWORD) setMessage(`La contraseña necesita al menos ${MIN_PASSWORD} caracteres.`);
    else run(() => session.signIn(email, password, mode === 'signup'));
  };

  const actions: ButtonAction[] = [
    { label: mode === 'signin' ? 'ENTRAR' : 'CREAR CUENTA', onSelect: submit },
    { label: reveal ? 'OCULTAR CONTRASEÑA' : 'MOSTRAR CONTRASEÑA', onSelect: () => setReveal(!reveal) },
  ];
  if (mode === 'signin') {
    actions.push({
      label: 'OLVIDÉ MI CONTRASEÑA',
      onSelect: () => {
        if (!EMAIL_PATTERN.test(email)) setMessage('Escribe primero tu correo.');
        else run(() => session.sendPasswordReset(email), 'Si la cuenta existe, recibirás un correo para restablecerla.');
      },
    });
  }
  actions.push({ label: 'VOLVER', onSelect: onBack });

  return (
    <div className={styles.form}>
      <h1>{mode === 'signin' ? 'Iniciar sesión' : 'Crear cuenta'}</h1>
      <TextField
        scope={scope} rowId="email" order={0} label="Correo" value={email}
        active={field === 'email'} onSelect={() => setField('email')}
      />
      <TextField
        scope={scope} rowId="password" order={1} label="Contraseña" value={password} masked={!reveal}
        active={field === 'password'} onSelect={() => setField('password')}
      />
      <p className={styles.message}>{message}</p>
      <TextKeyboard
        scope={scope}
        firstOrder={2}
        onType={type}
        onErase={erase}
        onNext={() => {
          if (field === 'email') {
            setField('password');
          } else {
            focusEngine.remember(scope, 'actions');
          }
        }}
      />
      <ButtonRow scope={scope} rowId="actions" order={10} actions={actions} />
    </div>
  );
}
