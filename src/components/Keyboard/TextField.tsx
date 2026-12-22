import { useFocusRow } from '../../hooks/useFocus';
import { cx } from '../../utils/classNames';
import { Focusable } from '../Focusable/Focusable';
import styles from './TextField.module.css';

interface Props {
  scope: string;
  rowId: string;
  order: number;
  label: string;
  value: string;
  active: boolean;
  masked?: boolean;
  onSelect: () => void;
}

export function TextField({ scope, rowId, order, label, value, active, masked, onSelect }: Props) {
  useFocusRow(scope, rowId, order, 1, onSelect);
  const shown = masked ? value.replace(/./g, '•') : value;
  return (
    <Focusable
      scope={scope}
      rowId={rowId}
      col={0}
      className={cx(styles.field, active && styles.active)}
      focusedClassName={styles.focused}
    >
      <span className={styles.label}>{label}</span>
      {/* Con textos largos se muestra el final, que es lo que se está escribiendo. */}
      <span className={styles.value}>{shown.slice(-52)}</span>
      {active && <i />}
    </Focusable>
  );
}
