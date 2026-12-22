import type { ContentItem, ExploreSpec, Trailer } from '../types/content';

/** Pantallas que se apilan sobre una sección del menú. BACK cierra la superior. */
export type ScreenData =
  | { kind: 'details'; item: ContentItem }
  | { kind: 'person'; personId: number; name: string }
  | { kind: 'explore'; spec: ExploreSpec; genreId?: number };

export type Screen = ScreenData & { key: string };

export const screenScope = (key: string): string => `screen:${key}`;

export interface PlayRequest {
  item: ContentItem;
  season?: number;
  episode?: number;
  /** Segundo desde el que continuar. */
  startAt?: number;
}

export interface ConfirmRequest {
  title: string;
  message: string;
  label: string;
  onConfirm: () => void;
}

export interface PickerRequest {
  title: string;
  options: Array<{ value: string; label: string }>;
  selected: string;
  onPick: (value: string) => void;
}

export interface Actions {
  openDetails: (item: ContentItem) => void;
  openPerson: (personId: number, name: string) => void;
  openExplore: (spec: ExploreSpec, genreId?: number) => void;
  play: (request: PlayRequest) => void;
  showTrailer: (trailer: Trailer) => void;
  pick: (request: PickerRequest) => void;
  confirm: (request: ConfirmRequest) => void;
  goHome: () => void;
}
