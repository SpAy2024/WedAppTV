import { useEffect, useState } from 'react';
import { focusEngine } from '../../store/focusEngine';
import { KeyboardRow, type Key } from './KeyboardRow';

type Layout = 'lower' | 'upper' | 'symbols';

const LINES: Record<Layout, string[]> = {
  lower: ['abcdefghijklm', 'nñopqrstuvwxyz', '1234567890@._-'],
  upper: ['ABCDEFGHIJKLM', 'NÑOPQRSTUVWXYZ', '1234567890@._-'],
  symbols: ['!#$%&\'*+/=?^`', '{|}~()[]<>,;:"', '1234567890@._-'],
};

interface Props {
  scope: string;
  firstOrder: number;
  onType: (text: string) => void;
  onErase: () => void;
  /** Tecla opcional para pasar al siguiente campo. */
  onNext?: () => void;
}

/** Teclado para correo, contraseña y nombres. Admite también teclado físico. */
export function TextKeyboard({ scope, firstOrder, onType, onErase, onNext }: Props) {
  const [layout, setLayout] = useState<Layout>('lower');

  useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      if (focusEngine.activeScope !== scope || event.ctrlKey || event.metaKey || !event.key) return;
      if (event.key === 'Backspace') {
        event.preventDefault();
        onErase();
      } else if (event.key.length === 1) {
        event.preventDefault();
        onType(event.key);
      }
    };
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, [scope, onType, onErase]);

  const rows: Key[][] = LINES[layout].map((line) =>
    line.split('').map((char) => ({ label: char, press: () => onType(char) })),
  );
  const actions: Key[] = [
    {
      label: layout === 'upper' ? 'abc' : 'ABC',
      press: () => setLayout(layout === 'upper' ? 'lower' : 'upper'),
    },
    {
      label: layout === 'symbols' ? 'LETRAS' : '#+=',
      press: () => setLayout(layout === 'symbols' ? 'lower' : 'symbols'),
    },
    { label: '⌫ BORRAR', press: onErase, wide: true },
    { label: 'ESPACIO', press: () => onType(' '), wide: true },
  ];
  if (onNext) actions.push({ label: 'SIGUIENTE ▸', press: onNext, wide: true });
  rows.push(actions);

  return (
    <>
      {rows.map((keys, i) => (
        <KeyboardRow key={i} scope={scope} rowId={`kb${i}`} order={firstOrder + i} keys={keys} />
      ))}
    </>
  );
}
