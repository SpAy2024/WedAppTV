import { useFocusRow } from '../../hooks/useFocus';
import { Focusable } from '../../components/Focusable/Focusable';
import type { Episode } from '../../types/content';
import { artwork } from '../../utils/artwork';
import { truncate } from '../../utils/text';
import styles from './EpisodeRow.module.css';

interface Props {
  scope: string;
  rowId: string;
  order: number;
  episode: Episode;
  visible: boolean;
  /** 0..1 */
  watched: number;
  onPlay: () => void;
}

export function EpisodeRow({ scope, rowId, order, episode, visible, watched, onPlay }: Props) {
  useFocusRow(scope, rowId, order, 1, onPlay);
  if (!visible) return null;
  return (
    <Focusable scope={scope} rowId={rowId} col={0} className={styles.episode} focusedClassName={styles.focused}>
      <div className={styles.image} style={{ backgroundImage: artwork((episode.id * 31) % 360) }}>
        {episode.imageUrl && <img src={episode.imageUrl} alt="" />}
        {watched > 0 && (
          <div className={styles.track}>
            <div style={{ width: `${Math.min(watched, 1) * 100}%` }} />
          </div>
        )}
      </div>
      <div className={styles.text}>
        <h3>
          {episode.number}. {truncate(episode.name, 60)}
        </h3>
        {episode.durationMinutes && <p className={styles.duration}>{episode.durationMinutes} min</p>}
        <p className={styles.description}>{truncate(episode.description, 170)}</p>
      </div>
      <span className={styles.play}>{watched > 0 && watched < 0.95 ? '▶ CONTINUAR' : '▶ REPRODUCIR'}</span>
    </Focusable>
  );
}
