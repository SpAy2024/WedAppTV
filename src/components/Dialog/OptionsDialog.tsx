import { useEffect, useRef } from 'react';
import type { PickerRequest } from '../../app/screens';
import { useFocusRow, useFocusSelector } from '../../hooks/useFocus';
import { focusEngine } from '../../store/focusEngine';
import { cx } from '../../utils/classNames';
import { Focusable } from '../Focusable/Focusable';
import { DIALOG_SCOPE } from './Dialog';
import styles from './OptionsDialog.module.css';

const VISIBLE = 7;

interface ItemProps {
  index: number;
  label: string;
  checked: boolean;
  visible: boolean;
  onSelect: () => void;
}

function Option({ index, label, checked, visible, onSelect }: ItemProps) {
  const rowId = `option:${index}`;
  useFocusRow(DIALOG_SCOPE, rowId, index, 1, onSelect);
  if (!visible) return null;
  return (
    <Focusable scope={DIALOG_SCOPE} rowId={rowId} col={0} className={cx(styles.option)} focusedClassName={styles.focused}>
      {checked ? '● ' : ''}
      {label}
    </Focusable>
  );
}

/** Lista vertical de opciones (orden, género, año, país). */
export function OptionsDialog({ request, onClose }: { request: PickerRequest; onClose: () => void }) {
  const initial = Math.max(0, request.options.findIndex((o) => o.value === request.selected));
  const ready = useRef(false);

  useEffect(() => {
    const release = focusEngine.pushDialog(DIALOG_SCOPE);
    focusEngine.remember(DIALOG_SCOPE, `option:${initial}`);
    ready.current = true;
    return release;
  }, []);

  const focused = useFocusSelector(() => {
    const row = focusEngine.positionIn(DIALOG_SCOPE)?.rowId;
    return ready.current && row ? Number(row.split(':')[1]) : initial;
  });
  const first = Math.max(0, Math.min(focused - 3, request.options.length - VISIBLE));

  return (
    <div className={styles.overlay} role="dialog" aria-label={request.title}>
      <div className={styles.box}>
        <h2>{request.title}</h2>
        {request.options.map((option, i) => (
          <Option
            key={option.value}
            index={i}
            label={option.label}
            checked={option.value === request.selected}
            visible={i >= first && i < first + VISIBLE}
            onSelect={() => {
              onClose();
              request.onPick(option.value);
            }}
          />
        ))}
      </div>
    </div>
  );
}
