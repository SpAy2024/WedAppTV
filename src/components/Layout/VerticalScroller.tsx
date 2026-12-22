import type { ReactNode } from 'react';
import { useFocusSelector } from '../../hooks/useFocus';
import { focusEngine } from '../../store/focusEngine';
import styles from './VerticalScroller.module.css';

export interface Block {
  key: string;
  /** Alto exacto en rem: con él se calcula el desplazamiento. */
  height: number;
  /** IDs de las filas de enfoque que contiene (vacío si es solo texto). */
  rows: string[];
  /** near: está en pantalla o a punto de entrar. current: tiene el foco. */
  render: (near: boolean, current: boolean) => ReactNode;
}

const TOP_MARGIN_REM = 6;
const NEAR_REM = 110;
/** Pantalla de 108rem menos un margen inferior. */
const CONTENT_END_REM = 104;

/** Desplazamiento vertical común a todas las pantallas. */
export function VerticalScroller({ scope, blocks }: { scope: string; blocks: Block[] }) {
  const focusedRow = useFocusSelector(() => focusEngine.positionIn(scope)?.rowId ?? null);
  const firstFocusable = blocks.findIndex((b) => b.rows.length > 0);
  const found = blocks.findIndex((b) => focusedRow !== null && b.rows.indexOf(focusedRow) >= 0);
  const current = found < 0 ? Math.max(firstFocusable, 0) : found;

  const tops: number[] = [];
  const total = blocks.reduce((top, block, i) => {
    tops[i] = top;
    return top + block.height;
  }, 0);

  // El primer bloque enfocable deja visible lo que tenga encima (títulos).
  // El tope inferior evita dejar media pantalla vacía al llegar al final.
  const offset =
    current <= firstFocusable
      ? 0
      : Math.max(0, Math.min(tops[current] - TOP_MARGIN_REM, total - CONTENT_END_REM));

  return (
    <div className={styles.scroller} style={{ transform: `translate3d(0, ${-offset}rem, 0)` }}>
      {blocks.map((block, i) => {
        const distance = tops[i] - tops[current];
        const near = distance < NEAR_REM && distance + block.height > -NEAR_REM / 2;
        return (
          <div key={block.key} style={{ height: `${block.height}rem` }}>
            {block.render(near, i === current)}
          </div>
        );
      })}
    </div>
  );
}
