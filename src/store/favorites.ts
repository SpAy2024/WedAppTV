import { userData } from '../services/userdata';
import type { ContentItem } from '../types/content';

/** Mi lista del perfil activo (más reciente primero). */
export const favorites = {
  subscribe: userData.subscribe,
  getAll: (): ContentItem[] => userData.getSnapshot().favorites,
  has: (id: string): boolean => userData.has(id),
  toggle: (item: ContentItem): void => userData.toggleFavorite(item),
};
