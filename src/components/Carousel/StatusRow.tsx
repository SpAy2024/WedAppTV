import { useFocusRow } from '../../hooks/useFocus';
import { cx } from '../../utils/classNames';
import { Focusable } from '../Focusable/Focusable';
import styles from './StatusRow.module.css';

interface Props {
  scope: string;
  rowId: string;
  order: number;
  title: string;
  loading: boolean;
  /** Las filas lejanas no se animan. */
  animate: boolean;
  message: string;
  action: string | null;
  onSelect: () => void;
}

export function StatusRow({ scope, rowId, order, title, loading, animate, message, action, onSelect }: Props) {
  useFocusRow(scope, rowId, order, 1, onSelect);
  return (
    <section className={styles.row}>
      <h2 className={styles.title}>{title}</h2>
      <div className={styles.body}>
        <Focusable
          scope={scope}
          rowId={rowId}
          col={0}
          className={cx(styles.card, loading && styles.skeleton, loading && !animate && styles.still)}
          focusedClassName={styles.focused}
        >
          {!loading && (
            <>
              <p>{message}</p>
              {action && <strong>{action}</strong>}
            </>
          )}
        </Focusable>
        {loading &&
          animate &&
          [1, 2, 3, 4, 5, 6].map((n) => <div key={n} className={cx(styles.card, styles.skeleton)} />)}
      </div>
    </section>
  );
}
