import { useEffect, useState } from 'react';
import { Dialog } from '../components/Dialog/Dialog';
import { Loading } from '../components/Loading/Loading';
import { useRemoteControl } from '../hooks/useRemoteControl';
import { AuthForm, AuthWelcome, authScope, type AuthMode } from '../pages/Auth/AuthPage';
import { ProfilesPage, profilesScope, type ProfilesMode } from '../pages/Profiles/ProfilesPage';
import { firebaseMessage } from '../services/firebase/errors';
import type { Profile } from '../services/userdata/profileService';
import { exitApp } from '../services/webos/lifecycle';
import { focusEngine } from '../store/focusEngine';
import { session, type SessionState } from '../store/session';
import styles from './Gate.module.css';

type GateDialog = { kind: 'exit' } | { kind: 'delete'; profile: Profile } | null;

/** Pantallas previas a la app: acceso y selección de perfil (sin menú lateral). */
export function Gate({ state }: { state: SessionState }) {
  const [authMode, setAuthMode] = useState<AuthMode>('welcome');
  const [profilesMode, setProfilesMode] = useState<ProfilesMode>('choose');
  const [dialog, setDialog] = useState<GateDialog>(null);
  const [message, setMessage] = useState('');

  const scope = state.phase === 'profiles' ? profilesScope(profilesMode) : authScope(authMode);
  useEffect(() => {
    focusEngine.setView(scope);
  }, [scope]);

  // Cada pantalla de acceso empieza desde su primer control.
  const changeAuth = (mode: AuthMode) => {
    if (mode !== 'welcome') focusEngine.forget(authScope(mode));
    setAuthMode(mode);
  };
  const changeProfiles = (mode: ProfilesMode) => {
    setMessage('');
    if (mode !== 'choose') focusEngine.forget(profilesScope(mode));
    setProfilesMode(mode);
  };

  useRemoteControl((key) => {
    if (key === 'back') {
      if (dialog) setDialog(null);
      else if (state.phase === 'auth' && authMode !== 'welcome') setAuthMode('welcome');
      else if (state.phase === 'profiles' && profilesMode !== 'choose') changeProfiles('choose');
      else setDialog({ kind: 'exit' });
    } else if (key === 'ok') focusEngine.select();
    else if (key === 'left' || key === 'right' || key === 'up' || key === 'down') focusEngine.move(key);
  });

  const renderPage = () => {
    if (state.phase === 'loading') return <div className={styles.loading}><Loading /></div>;
    if (state.phase === 'profiles') {
      return (
        <ProfilesPage
          state={state}
          mode={profilesMode}
          onMode={changeProfiles}
          onDelete={(profile) => setDialog({ kind: 'delete', profile })}
          onSignOut={() => session.signOut()}
          message={message}
        />
      );
    }
    return authMode === 'welcome' ? (
      <AuthWelcome notice={state.notice} onMode={changeAuth} />
    ) : (
      <AuthForm key={authMode} mode={authMode} onBack={() => setAuthMode('welcome')} />
    );
  };

  return (
    <div className={styles.gate}>
      {renderPage()}
      {dialog?.kind === 'exit' && (
        <Dialog
          title="¿Salir de SPAY TV?"
          message="Se cerrará la aplicación."
          actions={[
            { label: 'CANCELAR', onSelect: () => setDialog(null) },
            { label: 'SALIR', onSelect: exitApp },
          ]}
        />
      )}
      {dialog?.kind === 'delete' && (
        <Dialog
          title={`¿Borrar el perfil “${dialog.profile.name}”?`}
          message="Se borrarán su lista, su progreso y su historial. No se puede deshacer."
          actions={[
            { label: 'CANCELAR', onSelect: () => setDialog(null) },
            {
              label: 'BORRAR PERFIL',
              onSelect: () => {
                const { id } = dialog.profile;
                setDialog(null);
                setMessage('Borrando…');
                session.deleteProfile(id).then(
                  () => setMessage(''),
                  (error: unknown) => setMessage(firebaseMessage(error)),
                );
              },
            },
          ]}
        />
      )}
    </div>
  );
}
