import { useEffect } from 'react';
import { useFocusRow } from '../../hooks/useFocus';
import type { ContentItem } from '../../types/content';
import { Focusable } from '../Focusable/Focusable';
import type { Block } from '../Layout/VerticalScroller';
import { MovieCard } from '../MovieCard/MovieCard';
import { SeriesCard } from '../SeriesCard/SeriesCard';
import styles from './Grid.module.css';

export const GRID_COLUMNS = 7;
const LINE_REM = 37;

interface LineProps {
  scope: string;
  rowId: string;
  order: number;
  items: ContentItem[];
  visible: boolean;
  onSelect: (item: ContentItem) => void;
}

function GridLine({ scope, rowId, order, items, visible, onSelect }: LineProps) {
  useFocusRow(scope, rowId, order, items.length, (col) => items[col] && onSelect(items[col]), 'grid');
  if (!visible) return null;
  return (
    <div className={styles.line}>
      {items.map((item, col) => {
        const Card = item.type === 'series' ? SeriesCard : MovieCard;
        return (
          <Focusable
            key={item.id}
            scope={scope}
            rowId={rowId}
            col={col}
            className={styles.card}
            focusedClassName={styles.focused}
          >
            <Card item={item} />
          </Focusable>
        );
      })}
    </div>
  );
}

/** Rejilla como bloques: solo las líneas cercanas dibujan pósters. */
export function gridBlocks(
  scope: string,
  prefix: string,
  firstOrder: number,
  items: ContentItem[],
  onSelect: (item: ContentItem) => void,
  /** Se llama al entrar en las últimas líneas (paginación). */
  onNearEnd?: () => void,
): Block[] {
  const lines = Math.ceil(items.length / GRID_COLUMNS);
  return Array.from({ length: lines }, (_, line) => {
    const rowId = `${prefix}:${line}`;
    return {
      key: rowId,
      height: LINE_REM,
      rows: [rowId],
      render: (near: boolean, current: boolean) => (
        <>
          {current && onNearEnd && line >= lines - 3 && <NearEnd count={items.length} onNearEnd={onNearEnd} />}
          <GridLine
            scope={scope}
            rowId={rowId}
            order={firstOrder + line}
            items={items.slice(line * GRID_COLUMNS, (line + 1) * GRID_COLUMNS)}
            visible={near}
            onSelect={onSelect}
          />
        </>
      ),
    };
  });
}

function NearEnd({ count, onNearEnd }: { count: number; onNearEnd: () => void }) {
  useEffect(() => onNearEnd(), [count]);
  return null;
}
