import { useCallback, useEffect, useRef, useState } from 'react';
import { ButtonRow, type ButtonAction } from '../../components/Focusable/ButtonRow';
import { TextField } from '../../components/Keyboard/TextField';
import { TextKeyboard } from '../../components/Keyboard/TextKeyboard';
import { firebaseMessage } from '../../services/firebase/errors';
import { MAIN_PROFILE, MAX_PROFILES, type Profile } from '../../services/userdata/profileService';
import { focusEngine } from '../../store/focusEngine';
import { session, type SessionState } from '../../store/session';
import { ProfileTiles, type Tile } from './ProfileTiles';
import styles from './ProfilesPage.module.css';

export type ProfilesMode = 'choose' | 'manage' | 'add';

export const profilesScope = (mode: ProfilesMode): string => `gate:profiles:${mode}`;

interface Props {
  state: SessionState;
  mode: ProfilesMode;
  onMode: (mode: ProfilesMode) => void;
  /** Pide confirmar antes de borrar. */
  onDelete: (profile: Profile) => void;
  onSignOut: () => void;
  message: string;
}

export function ProfilesPage({ state, mode, onMode, onDelete, onSignOut, message }: Props) {
  if (mode === 'add') return <AddProfile onDone={() => onMode('choose')} />;

  const scope = profilesScope(mode);
  const { profiles, error } = state;
  const tiles: Tile[] = profiles.map((p) => ({
    id: p.id,
    name: p.name,
    initial: p.name.charAt(0).toUpperCase(),
    hue: p.hue,
    caption: mode === 'manage' ? (p.id === MAIN_PROFILE ? 'No se puede borrar' : 'OK para borrar') : '',
  }));
  const canAdd = mode === 'choose' && profiles.length > 0 && profiles.length < MAX_PROFILES;
  if (canAdd) tiles.push({ id: 'add', name: 'Añadir perfil', initial: '+', hue: 240, caption: '' });

  const actions: ButtonAction[] = [];
  if (!profiles.length) actions.push({ label: 'REINTENTAR', onSelect: session.retryProfiles });
  else if (mode === 'manage') actions.push({ label: 'LISTO', onSelect: () => onMode('choose') });
  else actions.push({ label: 'ADMINISTRAR PERFILES', onSelect: () => onMode('manage') });
  actions.push({ label: 'CERRAR SESIÓN', onSelect: onSignOut });
  if (!profiles.length) actions.push({ label: 'CONTINUAR SIN CUENTA', onSelect: session.continueAsGuest });

  return (
    <div className={styles.page}>
      <h1>{mode === 'manage' ? 'Administrar perfiles' : '¿Quién está viendo?'}</h1>
      <p className={styles.email}>{state.email}</p>
      {!!tiles.length && (
        <ProfileTiles
          scope={scope}
          tiles={tiles}
          onSelect={(i) => {
            const profile = profiles[i];
            if (!profile) onMode('add');
            else if (mode === 'choose') session.selectProfile(profile);
            else if (profile.id !== MAIN_PROFILE) onDelete(profile);
          }}
        />
      )}
      <p className={styles.message}>{message || (error ? firebaseMessage(error) : '')}</p>
      <div className={styles.actions}>
        <ButtonRow scope={scope} rowId="actions" order={1} actions={actions} />
      </div>
    </div>
  );
}

function AddProfile({ onDone }: { onDone: () => void }) {
  const scope = profilesScope('add');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const mounted = useRef(true);
  useEffect(() => () => { mounted.current = false; }, []);
  const type = useCallback((text: string) => setName((v) => (v + text).slice(0, 20)), []);
  const erase = useCallback(() => setName((v) => v.slice(0, -1)), []);

  const create = () => {
    if (busy) return;
    if (!name.trim()) {
      setMessage('Escribe un nombre.');
      return;
    }
    setBusy(true);
    setMessage('Guardando…');
    session.createProfile(name).then(
      () => mounted.current && onDone(),
      (error: unknown) => {
        if (!mounted.current) return;
        setBusy(false);
        setMessage(firebaseMessage(error));
      },
    );
  };

  return (
    <div className={styles.add}>
      <h1>Nuevo perfil</h1>
      <TextField
        scope={scope} rowId="name" order={0} label="Nombre" value={name} active
        onSelect={() => focusEngine.remember(scope, 'kb0')}
      />
      <p className={styles.message}>{message}</p>
      <TextKeyboard scope={scope} firstOrder={1} onType={type} onErase={erase} />
      <ButtonRow
        scope={scope}
        rowId="actions"
        order={10}
        actions={[
          { label: 'CREAR PERFIL', onSelect: create },
          { label: 'CANCELAR', onSelect: onDone },
        ]}
      />
    </div>
  );
}
