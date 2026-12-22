import { useState } from 'react';
import type { ContentItem } from '../../types/content';
import { artwork } from '../../utils/artwork';
import { cx } from '../../utils/classNames';
import styles from './PosterCard.module.css';

interface Props {
  item: ContentItem;
  badge?: string;
}

/** Base visual compartida por MovieCard y SeriesCard. */
export function PosterCard({ item, badge }: Props) {
  const [status, setStatus] = useState<'loading' | 'loaded' | 'failed'>('loading');
  const showImage = !!item.posterUrl && status !== 'failed';

  return (
    <div className={styles.poster} style={{ backgroundImage: artwork(item.hue) }}>
      {/* El título se ve mientras llega la imagen y queda si no hay póster. */}
      {status !== 'loaded' && <span className={styles.title}>{item.title}</span>}
      {showImage && (
        <img
          className={cx(styles.image, status === 'loaded' && styles.loaded)}
          src={item.posterUrl}
          alt={item.title}
          onLoad={() => setStatus('loaded')}
          onError={() => setStatus('failed')}
        />
      )}
      {badge && <span className={styles.badge}>{badge}</span>}
      {item.progress !== undefined && (
        <div className={styles.track}>
          <div className={styles.progress} style={{ width: `${item.progress * 100}%` }} />
        </div>
      )}
    </div>
  );
}
