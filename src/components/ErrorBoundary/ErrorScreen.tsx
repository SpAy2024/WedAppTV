import { useState } from 'react';
import { useRemoteControl } from '../../hooks/useRemoteControl';
import { exitApp } from '../../services/webos/lifecycle';
import { cx } from '../../utils/classNames';
import styles from './ErrorScreen.module.css';

const ACTIONS = [
  { label: 'REINICIAR', run: () => window.location.reload() },
  { label: 'SALIR', run: exitApp },
];

/** No usa el motor de foco: debe funcionar aunque el fallo venga de él. */
export function ErrorScreen() {
  const [selected, setSelected] = useState(0);
  useRemoteControl((key) => {
    if (key === 'left') setSelected(0);
    else if (key === 'right') setSelected(1);
    else if (key === 'ok') ACTIONS[selected].run();
    else if (key === 'back') exitApp();
  });

  return (
    <div className={styles.screen} role="alert">
      <h1>Algo salió mal</h1>
      <p>SPAY TV encontró un error. Reinicia la app para continuar.</p>
      <div className={styles.row}>
        {ACTIONS.map((action, i) => (
          <div
            key={action.label}
            className={cx(styles.button, i === selected && styles.focused)}
            data-focused={i === selected ? 'true' : undefined}
            onMouseMove={() => setSelected(i)}
            onClick={action.run}
          >
            {action.label}
          </div>
        ))}
      </div>
    </div>
  );
}
