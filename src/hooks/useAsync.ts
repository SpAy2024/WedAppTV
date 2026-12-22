import { useEffect, useState } from 'react';
import { useOnReconnect } from './useOnline';

interface State<T> {
  key: string;
  data: T | null;
  error: unknown;
}

/** Carga asíncrona ligada a una clave; ignora respuestas de claves anteriores. */
export function useAsync<T>(key: string, load: () => Promise<T>) {
  const [state, setState] = useState<State<T>>({ key, data: null, error: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setState({ key, data: null, error: null });
    load().then(
      (data) => !cancelled && setState({ key, data, error: null }),
      (error: unknown) => !cancelled && setState({ key, data: null, error }),
    );
    return () => {
      cancelled = true;
    };
  }, [key, attempt]);

  useOnReconnect(() => {
    if (state.error) setAttempt((n) => n + 1);
  });

  const fresh = state.key === key;
  return {
    data: fresh ? state.data : null,
    error: fresh ? state.error : null,
    retry: () => setAttempt((n) => n + 1),
  };
}
