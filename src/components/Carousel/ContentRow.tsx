import { memo, useEffect, useSyncExternalStore } from 'react';
import { useFocusSelector } from '../../hooks/useFocus';
import { errorMessage } from '../../services/tmdb/errors';
import { focusEngine } from '../../store/focusEngine';
import { rowStore } from '../../store/rowStore';
import type { ContentItem, RowSource } from '../../types/content';
import { Carousel } from './Carousel';
import { StatusRow } from './StatusRow';

const PREFETCH_DISTANCE = 8;

interface Props {
  scope: string;
  source: RowSource;
  order: number;
  /** true cuando la fila está en pantalla o a punto de entrar. */
  near: boolean;
  onSelect: (item: ContentItem) => void;
}

/** Une una fuente paginada con el carrusel: carga diferida, skeleton y error. */
export const ContentRow = memo(function ContentRow({ scope, source, order, near, onSelect }: Props) {
  const state = useSyncExternalStore(rowStore.subscribe, () => rowStore.get(source.id));
  const col = useFocusSelector(() => focusEngine.colOf(scope, source.id, state.items.length));

  useEffect(() => {
    if (near) rowStore.ensure(source);
  }, [near, source]);

  useEffect(() => {
    rowStore.clearPageError(source.id);
  }, [col, source.id]);

  useEffect(() => {
    if (near && state.items.length && col >= state.items.length - PREFETCH_DISTANCE) {
      rowStore.loadMore(source);
    }
  }, [near, col, state.items.length, state.status, source]);

  if (state.items.length) {
    return (
      <Carousel
        scope={scope}
        rowId={source.id}
        order={order}
        title={source.title}
        items={state.items}
        renderCards={near}
        onSelect={onSelect}
      />
    );
  }

  // Skeleton, error o vacío: siguen siendo una fila enfocable para no saltar el foco.
  const pending = state.status === 'idle' || state.status === 'loading';
  return (
    <StatusRow
      scope={scope}
      rowId={source.id}
      order={order}
      title={source.title}
      loading={pending}
      animate={near}
      message={state.status === 'error' ? errorMessage(state.error) : 'No hay títulos disponibles.'}
      action={state.status === 'error' ? 'REINTENTAR' : null}
      onSelect={() => state.status === 'error' && rowStore.retry(source)}
    />
  );
});
