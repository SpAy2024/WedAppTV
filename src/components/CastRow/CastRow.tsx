import { useFocusRow, useFocusSelector } from '../../hooks/useFocus';
import { focusEngine } from '../../store/focusEngine';
import type { CastMember } from '../../types/content';
import { artwork } from '../../utils/artwork';
import { Focusable } from '../Focusable/Focusable';
import styles from './CastRow.module.css';

const STEP_REM = 22;

interface Props {
  scope: string;
  rowId: string;
  order: number;
  cast: CastMember[];
  visible: boolean;
  onSelect: (member: CastMember) => void;
}

export function CastRow({ scope, rowId, order, cast, visible, onSelect }: Props) {
  useFocusRow(scope, rowId, order, cast.length, (col) => cast[col] && onSelect(cast[col]));
  const col = useFocusSelector(() => focusEngine.colOf(scope, rowId, cast.length));
  const first = Math.max(0, col - 2);

  return (
    <section>
      <h2 className={styles.title}>Reparto</h2>
      <div className={styles.viewport}>
        <div className={styles.track} style={{ transform: `translate3d(${-col * STEP_REM}rem, 0, 0)` }}>
          {visible &&
            cast.slice(first, col + 9).map((member, i) => (
              <Focusable
                key={`${member.id}-${first + i}`}
                scope={scope}
                rowId={rowId}
                col={first + i}
                className={styles.card}
                focusedClassName={styles.focused}
                style={{ left: `${(first + i) * STEP_REM}rem` }}
              >
                <div className={styles.photo} style={{ backgroundImage: artwork((member.id * 61) % 360) }}>
                  {member.photoUrl && <img src={member.photoUrl} alt="" />}
                </div>
                <p className={styles.name}>{member.name}</p>
                <p className={styles.character}>{member.character}</p>
              </Focusable>
            ))}
        </div>
      </div>
    </section>
  );
}
