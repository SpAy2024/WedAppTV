import { useEffect } from 'react';
import { focusEngine } from '../../store/focusEngine';
import { ButtonRow, type ButtonAction } from '../Focusable/ButtonRow';
import styles from './Dialog.module.css';

export const DIALOG_SCOPE = 'dialog:main';

interface Props {
  title: string;
  message: string;
  actions: ButtonAction[];
}

/** Atrapa el foco mientras está abierto y lo devuelve al cerrarse. */
export function Dialog({ title, message, actions }: Props) {
  useEffect(() => focusEngine.pushDialog(DIALOG_SCOPE), []);
  return (
    <div className={styles.overlay} role="dialog" aria-label={title}>
      <div className={styles.box}>
        <h2 className={styles.title}>{title}</h2>
        <p className={styles.message}>{message}</p>
        <ButtonRow scope={DIALOG_SCOPE} rowId="actions" order={0} actions={actions} />
      </div>
    </div>
  );
}
