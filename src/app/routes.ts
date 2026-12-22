export const ROUTES = [
  { id: 'home', label: 'Inicio' },
  { id: 'movies', label: 'Películas' },
  { id: 'series', label: 'Series' },
  { id: 'anime', label: 'Anime' },
  { id: 'doramas', label: 'Doramas' },
  { id: 'novelas', label: 'Novelas' },
  { id: 'releases', label: 'Estrenos' },
  { id: 'genres', label: 'Géneros' },
  { id: 'search', label: 'Buscar' },
  { id: 'favorites', label: 'Mi lista' },
  { id: 'settings', label: 'Configuración' },
] as const;

export type Route = (typeof ROUTES)[number];
export type RouteId = Route['id'];

export const contentScope = (id: RouteId): string => `content:${id}`;
