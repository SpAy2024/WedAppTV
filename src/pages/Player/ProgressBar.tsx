import { Focusable } from '../../components/Focusable/Focusable';
import { useFocusRow } from '../../hooks/useFocus';
import { formatTime } from '../../utils/time';
import styles from './PlayerPage.module.css';

interface Props {
  scope: string;
  time: number;
  duration: number;
  onSelect: () => void;
}

export function ProgressBar({ scope, time, duration, onSelect }: Props) {
  useFocusRow(scope, 'bar', 0, 1, onSelect);
  const percent = duration ? Math.min(100, (time / duration) * 100) : 0;
  return (
    <div className={styles.timeline}>
      <span>{formatTime(time)}</span>
      <Focusable scope={scope} rowId="bar" col={0} className={styles.bar} focusedClassName={styles.barFocused}>
        <div className={styles.track}>
          <div className={styles.fill} style={{ width: `${percent}%` }} />
          <div className={styles.knob} style={{ left: `${percent}%` }} />
        </div>
      </Focusable>
      <span>{duration ? formatTime(duration) : '--:--'}</span>
    </div>
  );
}
