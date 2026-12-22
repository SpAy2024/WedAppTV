import { useEffect, useState } from 'react';
import { catalog } from '../services/catalog';
import { favorites } from '../store/favorites';
import { useOnReconnect } from './useOnline';
import type { HomeData } from '../types/content';

/** Se conserva al cambiar de sección para volver sin recargar. */
let cached: HomeData | null = null;
let cachedFor = '';

const seedKey = () => favorites.getAll()[0]?.id ?? '';

export function useHome() {
  const [data, setData] = useState<HomeData | null>(() => (cachedFor === seedKey() ? cached : null));
  const [error, setError] = useState<unknown>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (data) return;
    let cancelled = false;
    setError(null);
    const key = seedKey();
    catalog.getHome(favorites.getAll()).then(
      (home) => {
        if (cancelled) return;
        cached = home;
        cachedFor = key;
        setData(home);
        // Carga progresiva: el banner ya se ve; la clasificación llega después.
        home.featured.forEach((item) => {
          if (item.certification || item.tmdbId === undefined) return;
          catalog.getDetails(item).then(
            (details) => {
              if (!details.certification || !cached) return;
              cached = {
                rows: cached.rows,
                featured: cached.featured.map((f) =>
                  f.id === item.id ? { ...f, certification: details.certification } : f,
                ),
              };
              if (!cancelled) setData(cached);
            },
            () => undefined, // Dato opcional.
          );
        });
      },
      (reason: unknown) => !cancelled && setError(reason),
    );
    return () => {
      cancelled = true;
    };
    // "data" no es dependencia: solo se recarga al reintentar.
  }, [attempt]);

  useOnReconnect(() => {
    if (error) setAttempt((n) => n + 1);
  });

  return { data, error, retry: () => setAttempt((n) => n + 1) };
}
