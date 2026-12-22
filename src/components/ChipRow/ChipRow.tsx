import { useFocusRow, useFocusSelector } from '../../hooks/useFocus';
import { focusEngine } from '../../store/focusEngine';
import { cx } from '../../utils/classNames';
import { Focusable } from '../Focusable/Focusable';
import styles from './ChipRow.module.css';

const STEP_REM = 28;
const VISIBLE = 6;

interface Props {
  scope: string;
  rowId: string;
  order: number;
  labels: string[];
  /** Índice marcado como activo; -1 para ninguno. */
  selected?: number;
  onSelect: (index: number) => void;
  group?: string;
}

/** Fila horizontal de opciones de ancho fijo (temporadas, filtros, géneros). */
export function ChipRow({ scope, rowId, order, labels, selected = -1, onSelect, group }: Props) {
  useFocusRow(scope, rowId, order, labels.length, onSelect, group);
  const col = useFocusSelector(() => focusEngine.colOf(scope, rowId, labels.length));
  const shift = Math.max(0, Math.min(col - 2, labels.length - VISIBLE));

  return (
    <div className={styles.viewport}>
      <div className={styles.track} style={{ transform: `translate3d(${-shift * STEP_REM}rem, 0, 0)` }}>
        {labels.map((label, i) => (
          <Focusable
            key={`${label}-${i}`}
            scope={scope}
            rowId={rowId}
            col={i}
            className={cx(styles.chip, i === selected && styles.selected)}
            focusedClassName={styles.focused}
          >
            {label}
          </Focusable>
        ))}
      </div>
    </div>
  );
}
