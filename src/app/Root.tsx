import { useEffect, useSyncExternalStore } from 'react';
import { OfflineBanner } from '../components/OfflineBanner/OfflineBanner';
import { useOnReconnect } from '../hooks/useOnline';
import { rowStore } from '../store/rowStore';
import { session, startAutoSync } from '../store/session';
import { App } from './App';
import { Gate } from './Gate';

export function Root() {
  const state = useSyncExternalStore(session.subscribe, session.get);
  useEffect(() => startAutoSync(), []);

  // Las filas que fallaron por la red se vuelven a pedir solas.
  useOnReconnect(() => rowStore.retryFailed());

  return (
    <>
      <OfflineBanner />
      {/* Cambiar de perfil reinicia navegación y posiciones. */}
      {state.phase !== 'ready' ? <Gate state={state} /> : <App key={state.profile?.id ?? 'guest'} />}
    </>
  );
}
