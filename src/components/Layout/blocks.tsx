import type { ContentItem, RowSource } from '../../types/content';
import { ContentRow } from '../Carousel/ContentRow';
import type { Block } from './VerticalScroller';
import styles from './blocks.module.css';

export const ROW_REM = 46;

export function rowBlock(
  scope: string,
  source: RowSource,
  order: number,
  onSelect: (item: ContentItem) => void,
): Block {
  return {
    key: source.id,
    height: ROW_REM,
    rows: [source.id],
    render: (near) => (
      <ContentRow scope={scope} source={source} order={order} near={near} onSelect={onSelect} />
    ),
  };
}

export function headingBlock(title: string, subtitle?: string): Block {
  return {
    key: `heading:${title}`,
    height: subtitle ? 20 : 16,
    rows: [],
    render: () => (
      <div className={styles.heading}>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
    ),
  };
}
