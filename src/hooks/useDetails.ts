import { useEffect, useState } from 'react';
import { catalog } from '../services/catalog';
import type { ContentDetails, ContentItem } from '../types/content';

export function useDetails(item: ContentItem) {
  const [state, setState] = useState<{ id: string; details: ContentDetails | null; error: unknown }>({
    id: item.id,
    details: null,
    error: null,
  });

  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const apply = (details: ContentDetails | null, error: unknown) =>
      !cancelled && setState({ id: item.id, details, error });
    apply(null, null);
    // Favoritos de demostración no tienen ID de TMDb.
    if (catalog.isDemo || item.tmdbId !== undefined) {
      catalog.getDetails(item).then(
        (details) => apply(details, null),
        (error: unknown) => apply(null, error),
      );
    }
    return () => {
      cancelled = true;
    };
  }, [item.id, attempt]);

  const current = state.id === item.id ? state : { id: item.id, details: null, error: null };
  return { ...current, retry: () => setAttempt((n) => n + 1) };
}
