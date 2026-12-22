import type {
  ContentDetails, ContentItem, ContentType, Episode, ExploreFilters, ExploreSpec, Genre,
  HomeData, PersonDetails, RowSource, SearchKind, SectionData, SectionId,
} from '../../types/content';

export interface CatalogRepository {
  readonly isDemo: boolean;
  /** El banner llega primero; cada fila se carga cuando se acerca a la pantalla. */
  getHome(favorites: ContentItem[]): Promise<HomeData>;
  getSection(id: SectionId, favorites: ContentItem[]): SectionData;
  getDetails(item: ContentItem): Promise<ContentDetails>;
  getSeason(item: ContentItem, season: number): Promise<Episode[]>;
  getPerson(id: number): Promise<PersonDetails>;
  getGenres(type: ContentType): Promise<Genre[]>;
  explore(spec: ExploreSpec, filters: ExploreFilters, rowId: string): RowSource;
  search(kind: SearchKind, query: string): RowSource[];
}
