import { useSyncExternalStore } from 'react';
import { favorites } from '../store/favorites';
import type { ContentItem } from '../types/content';

export function useFavorites(): ContentItem[] {
  return useSyncExternalStore(favorites.subscribe, favorites.getAll);
}
