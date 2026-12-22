import { useEffect, useRef, useSyncExternalStore } from 'react';
import { focusEngine } from '../store/focusEngine';

/** Registra una fila navegable. */
export function useFocusRow(
  scope: string,
  id: string,
  order: number,
  count: number,
  onSelect: (col: number) => void,
  group?: string,
): void {
  const selectRef = useRef(onSelect);
  selectRef.current = onSelect;
  useEffect(
    () => focusEngine.registerRow({ scope, id, order, count, group, onSelect: (c) => selectRef.current(c) }),
    [scope, id, order, count, group],
  );
}

/** Suscripción con selector: solo se vuelve a dibujar lo que cambia. */
export function useFocusSelector<T extends string | number | boolean | null>(selector: () => T): T {
  return useSyncExternalStore(focusEngine.subscribe, selector);
}
