import type { ContentItem } from '../../types/content';
import { PosterCard } from '../MovieCard/PosterCard';

export function SeriesCard({ item }: { item: ContentItem }) {
  return <PosterCard item={item} badge="SERIE" />;
}
