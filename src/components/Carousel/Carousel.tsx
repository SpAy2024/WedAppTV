import { memo } from 'react';
import { useFocusRow, useFocusSelector } from '../../hooks/useFocus';
import { focusEngine } from '../../store/focusEngine';
import type { ContentItem } from '../../types/content';
import { Focusable } from '../Focusable/Focusable';
import { MovieCard } from '../MovieCard/MovieCard';
import { SeriesCard } from '../SeriesCard/SeriesCard';
import styles from './Carousel.module.css';

const CARD_STEP_REM = 24.4;
const CARDS_BEFORE = 2;
const CARDS_AFTER = 8;

interface Props {
  scope: string;
  rowId: string;
  order: number;
  title: string;
  items: ContentItem[];
  /** false: la fila sigue siendo navegable pero no dibuja pósters (ahorra memoria). */
  renderCards: boolean;
  onSelect: (item: ContentItem) => void;
}

export const Carousel = memo(function Carousel(props: Props) {
  const { scope, rowId, order, title, items, renderCards, onSelect } = props;
  useFocusRow(scope, rowId, order, items.length, (col) => items[col] && onSelect(items[col]));
  const col = useFocusSelector(() => focusEngine.colOf(scope, rowId, items.length));

  const first = Math.max(0, col - CARDS_BEFORE);
  const visible = renderCards ? items.slice(first, col + CARDS_AFTER + 1) : [];

  return (
    <section className={styles.row}>
      <h2 className={styles.title}>{title}</h2>
      <div className={styles.viewport}>
        <div className={styles.track} style={{ transform: `translate3d(${-col * CARD_STEP_REM}rem, 0, 0)` }}>
          {visible.map((item, i) => {
            const index = first + i;
            const Card = item.type === 'series' ? SeriesCard : MovieCard;
            return (
              <Focusable
                key={`${item.id}-${index}`}
                scope={scope}
                rowId={rowId}
                col={index}
                className={styles.card}
                focusedClassName={styles.focused}
                style={{ left: `${index * CARD_STEP_REM}rem` }}
              >
                <Card item={item} />
              </Focusable>
            );
          })}
        </div>
      </div>
    </section>
  );
});
