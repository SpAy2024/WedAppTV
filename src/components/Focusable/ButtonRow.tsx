import { useFocusRow } from '../../hooks/useFocus';
import { cx } from '../../utils/classNames';
import { Focusable } from './Focusable';
import styles from './ButtonRow.module.css';

export interface ButtonAction {
  label: string;
  onSelect: () => void;
}

interface Props {
  scope: string;
  rowId: string;
  order: number;
  actions: ButtonAction[];
}

export function ButtonRow({ scope, rowId, order, actions }: Props) {
  useFocusRow(scope, rowId, order, actions.length, (col) => actions[col]?.onSelect());
  return (
    <div className={styles.row}>
      {actions.map((action, col) => (
        <Focusable
          key={col}
          scope={scope}
          rowId={rowId}
          col={col}
          className={cx(styles.button, col === 0 && styles.primary)}
          focusedClassName={styles.focused}
        >
          {action.label}
        </Focusable>
      ))}
    </div>
  );
}
