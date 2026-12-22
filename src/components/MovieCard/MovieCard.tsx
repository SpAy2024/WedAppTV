import type { ContentItem } from '../../types/content';
import { PosterCard } from './PosterCard';

export function MovieCard({ item }: { item: ContentItem }) {
  return <PosterCard item={item} />;
}
