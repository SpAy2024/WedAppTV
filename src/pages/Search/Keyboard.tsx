import { useFocusRow } from '../../hooks/useFocus';
import { Focusable } from '../../components/Focusable/Focusable';
import { cx } from '../../utils/classNames';
import styles from './Keyboard.module.css';

export interface Key {
  label: string;
  press: () => void;
  wide?: boolean;
}

interface Props {
  scope: string;
  rowId: string;
  order: number;
  keys: Key[];
}

/** Una línea del teclado en pantalla. */
export function KeyboardRow({ scope, rowId, order, keys }: Props) {
  useFocusRow(scope, rowId, order, keys.length, (col) => keys[col]?.press(), 'keyboard');
  return (
    <div className={styles.row}>
      {keys.map((key, col) => (
        <Focusable
          key={key.label}
          scope={scope}
          rowId={rowId}
          col={col}
          className={cx(styles.key, key.wide && styles.wide)}
          focusedClassName={styles.focused}
        >
          {key.label}
        </Focusable>
      ))}
    </div>
  );
}
