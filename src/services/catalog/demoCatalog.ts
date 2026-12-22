import type {
  ContentDetails, ContentItem, ContentType, Episode, ExploreSpec, Genre, HomeData, PersonDetails,
  RowSource, SectionData, SectionId,
} from '../../types/content';
import type { CatalogRepository } from './CatalogRepository';

/** Catálogo FICTICIO para probar diseño y navegación. */
const TITLES = [
  'Órbita Roja', 'La Última Señal', 'Ciudad de Niebla', 'Horizonte Cero', 'El Faro Negro',
  'Marea Alta', 'Código Aurora', 'Sombras del Sur', 'Cielo de Cobre', 'La Casa Quieta',
  'Ruta 90', 'Eco Profundo', 'Fuego Lento', 'Linaje', 'Punto de Quiebre',
  'Jardín de Cristal', 'Noche Polar', 'El Cartógrafo', 'Pulso', 'Reino de Sal',
];

const GENRES = ['Acción', 'Ciencia ficción', 'Drama', 'Suspenso', 'Comedia', 'Aventura', 'Terror', 'Romance'];
const CERTS = ['TP', '7+', '13+', '16+'];

function makeItem(n: number): ContentItem {
  const i = n % TITLES.length;
  return {
    id: `demo-${i}`,
    type: i % 3 === 0 ? 'series' : 'movie',
    title: TITLES[i],
    description:
      'Contenido de demostración. Cuando se integre TMDb, aquí aparecerá la sinopsis real del título seleccionado.',
    year: 2018 + (i % 9),
    certification: CERTS[i % CERTS.length],
    genres: [GENRES[i % GENRES.length], GENRES[(i + 3) % GENRES.length]],
    hue: (i * 47) % 360,
  };
}

const ROWS: Array<[string, string]> = [
  ['trending', 'Tendencias'],
  ['new-movies', 'Estrenos de películas'],
  ['popular-movies', 'Películas populares'],
  ['popular-series', 'Series populares'],
  ['top-rated', 'Mejor calificadas'],
  ['action', 'Acción'],
  ['scifi', 'Ciencia ficción'],
  ['horror', 'Terror'],
  ['comedy', 'Comedia'],
  ['drama', 'Drama'],
  ['anime', 'Anime'],
  ['doramas', 'Doramas'],
  ['novelas', 'Novelas'],
  ['recommended', 'Recomendados'],
];

function demoRow(id: string, title: string, seed: number, filter?: (i: ContentItem) => boolean): RowSource {
  return {
    id,
    title,
    load: () => {
      const items = Array.from({ length: 20 }, (_, c) => makeItem(seed + c));
      return Promise.resolve({ items: filter ? items.filter(filter) : items, page: 1, totalPages: 1 });
    },
  };
}

const SECTIONS: Record<SectionId, { title: string; explore: ExploreSpec; rows: string[] }> = {
  movies: {
    title: 'Películas',
    explore: { type: 'movie' },
    rows: ['Películas populares', 'Estrenos', 'Próximamente', 'Mejor calificadas', 'Acción', 'Comedia'],
  },
  series: {
    title: 'Series',
    explore: { type: 'series' },
    rows: ['Series populares', 'En emisión', 'Mejor calificadas', 'Recomendadas', 'Drama'],
  },
  anime: {
    title: 'Anime',
    explore: { type: 'series', preset: 'anime' },
    rows: ['Anime popular', 'Anime reciente', 'Anime mejor calificado', 'Acción', 'Aventura', 'Fantasía', 'Romance'],
  },
  doramas: {
    title: 'Doramas',
    explore: { type: 'series', preset: 'dorama' },
    rows: ['Doramas coreanos', 'Doramas japoneses', 'Doramas chinos', 'Romance', 'Drama', 'Acción', 'Histórico'],
  },
  novelas: {
    title: 'Novelas',
    explore: { type: 'series', preset: 'novela' },
    rows: ['Novelas populares', 'Romance', 'Drama', 'Acción', 'Histórico'],
  },
  releases: {
    title: 'Estrenos',
    explore: { type: 'movie' },
    rows: ['Películas en cartelera', 'Próximos estrenos', 'Series nuevas', 'Series en emisión'],
  },
};

export const demoCatalog: CatalogRepository = {
  isDemo: true,
  getHome(): Promise<HomeData> {
    const rows = ROWS.map(([id, title], r) => {
      const items = Array.from({ length: 20 }, (_, c) => makeItem(r * 3 + c));
      return { id, title, load: () => Promise.resolve({ items, page: 1, totalPages: 1 }) };
    });
    const featured = [0, 3, 6, 11].map(makeItem);
    return Promise.resolve({ featured, rows });
  },
  getSection(id): SectionData {
    const section = SECTIONS[id];
    return {
      title: section.title,
      explore: section.explore,
      rows: section.rows.map((title, r) => demoRow(`${id}:${r}`, title, r * 5)),
    };
  },
  getDetails(item): Promise<ContentDetails> {
    return Promise.resolve({
      ...item,
      originalTitle: item.title,
      durationMinutes: item.type === 'movie' ? 112 : 45,
      cast: Array.from({ length: 10 }, (_, i) => ({
        id: i + 1,
        name: `Intérprete ${i + 1}`,
        character: `Personaje ${i + 1}`,
      })),
      directors: ['Dirección de demostración'],
      recommendations: Array.from({ length: 12 }, (_, i) => makeItem(i + 7)),
      seasons:
        item.type === 'series'
          ? [1, 2, 3].map((n) => ({ number: n, name: `Temporada ${n}`, episodeCount: 8 }))
          : [],
      gallery: [],
    });
  },
  getSeason(_item, season): Promise<Episode[]> {
    return Promise.resolve(
      Array.from({ length: 8 }, (_, i) => ({
        id: season * 100 + i,
        season,
        number: i + 1,
        name: `Episodio de demostración ${i + 1}`,
        description: 'Descripción de ejemplo. Con TMDb aquí aparece la sinopsis del episodio.',
        durationMinutes: 45,
      })),
    );
  },
  getPerson(id): Promise<PersonDetails> {
    return Promise.resolve({
      id,
      name: `Intérprete ${id}`,
      biography: 'Biografía de demostración.',
      knownFor: Array.from({ length: 12 }, (_, i) => makeItem(i + id)),
    });
  },
  getGenres: (): Promise<Genre[]> => Promise.resolve(GENRES.map((name, i) => ({ id: i + 1, name }))),
  explore: (spec, filters, rowId) =>
    demoRow(rowId, 'Resultados', (filters.genreId ?? 0) + filters.sort.length, (i) => i.type === spec.type),
  search(kind, query) {
    const text = query.toLowerCase();
    const type: ContentType | null = kind === 'movie' ? 'movie' : kind === 'all' ? null : 'series';
    return [
      demoRow(`search:${kind}:${query}`, 'Resultados', 0, (i) =>
        i.title.toLowerCase().indexOf(text) >= 0 && (!type || i.type === type)),
    ];
  },
};
