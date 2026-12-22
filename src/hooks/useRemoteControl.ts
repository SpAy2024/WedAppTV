import { useEffect, useRef } from 'react';
import { toRemoteKey, type RemoteKey } from '../services/webos/keys';

const REPEAT_INTERVAL_MS = 110;

/** Único punto de entrada de las teclas del mando. */
export function useRemoteControl(onKey: (key: RemoteKey) => void): void {
  const handlerRef = useRef(onKey);
  handlerRef.current = onKey;

  useEffect(() => {
    let lastRepeat = 0;
    const listener = (event: KeyboardEvent) => {
      const key = toRemoteKey(event.keyCode);
      if (!key) return;
      event.preventDefault();
      if (event.repeat) {
        // Al mantener OK o BACK no se repite la acción; las flechas se limitan.
        if (key === 'ok' || key === 'back') return;
        const now = Date.now();
        if (now - lastRepeat < REPEAT_INTERVAL_MS) return;
        lastRepeat = now;
      }
      handlerRef.current(key);
    };
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, []);
}
