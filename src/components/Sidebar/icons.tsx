import type { RouteId } from '../../app/routes';

/** Iconos propios de trazo simple. */
const PATHS: Record<RouteId, string> = {
  home: 'M3 11l9-8 9 8M5 10v10h14V10',
  movies: 'M3 5h18v14H3zM7 5v14M17 5v14M3 12h18',
  series: 'M3 7h18v13H3zM8 3l4 4 4-4',
  anime: 'M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3z',
  doramas: 'M12 20S3 14 3 8a4.5 4.5 0 019-1 4.5 4.5 0 019 1c0 6-9 12-9 12z',
  novelas: 'M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v14',
  releases: 'M13 2L4 14h7l-1 8 10-13h-7z',
  genres: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  search: 'M11 4a7 7 0 100 14 7 7 0 000-14zM16 16l5 5',
  favorites: 'M6 3h12v18l-6-4-6 4z',
  settings: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 4v6M8 14v6',
};

export function Icon({ name }: { name: RouteId }) {
  return (
    <svg viewBox="0 0 24 24" width="100%" height="100%" fill="none" stroke="currentColor" strokeWidth="2">
      <path d={PATHS[name]} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
