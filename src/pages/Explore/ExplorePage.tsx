import { useEffect, useMemo, useState } from 'react';
import { screenScope, type Actions, type PickerRequest } from '../../app/screens';
import { StatusRow } from '../../components/Carousel/StatusRow';
import { ChipRow } from '../../components/ChipRow/ChipRow';
import { gridBlocks } from '../../components/Grid/gridBlocks';
import { headingBlock, ROW_REM } from '../../components/Layout/blocks';
import { VerticalScroller, type Block } from '../../components/Layout/VerticalScroller';
import { useAsync } from '../../hooks/useAsync';
import { useRow } from '../../hooks/useRow';
import { catalog } from '../../services/catalog';
import { exploreTitle, originOptions } from '../../services/catalog/filters';
import { errorMessage } from '../../services/tmdb/errors';
import { exploreFilters } from '../../store/exploreFilters';
import { rowStore } from '../../store/rowStore';
import type { ExploreFilters, ExploreSpec, SortKey } from '../../types/content';

const SORTS: Array<{ value: SortKey; label: string }> = [
  { value: 'popularity', label: 'Popularidad' },
  { value: 'date', label: 'Fecha' },
  { value: 'rating', label: 'Calificación' },
];

const FIRST_YEAR = 1970;

interface Props {
  screenKey: string;
  spec: ExploreSpec;
  initialGenre?: number;
  actions: Actions;
}

export function ExplorePage({ screenKey, spec, initialGenre, actions }: Props) {
  const scope = screenScope(screenKey);
  const origin = originOptions(spec.preset);
  const [filters, setFilters] = useState<ExploreFilters>(
    () =>
      exploreFilters.get(screenKey) ?? {
        sort: 'popularity',
        genreId: initialGenre,
        origin: origin?.options[0].value,
      },
  );
  const genres = useAsync(`genres:${spec.type}`, () => catalog.getGenres(spec.type));

  const rowId = `${screenKey}:results:${filters.sort}:${filters.genreId ?? ''}:${filters.year ?? ''}:${filters.origin ?? ''}`;
  const source = useMemo(() => catalog.explore(spec, filters, rowId), [rowId]);
  const state = useRow(rowId);
  useEffect(() => {
    rowStore.drop(`${screenKey}:results:`, [rowId]);
    rowStore.ensure(source);
  }, [source]);

  const update = (change: Partial<ExploreFilters>) => {
    const next = { ...filters, ...change };
    exploreFilters.set(screenKey, next);
    setFilters(next);
  };

  const genreOptions = [
    { value: '', label: 'Todos los géneros' },
    ...(genres.data ?? []).map((g) => ({ value: String(g.id), label: g.name })),
  ];
  const currentYear = new Date().getFullYear();
  const yearOptions = [{ value: '', label: 'Cualquier año' }];
  for (let y = currentYear; y >= FIRST_YEAR; y--) yearOptions.push({ value: String(y), label: String(y) });

  const pickers: Array<{ label: string; request: PickerRequest }> = [
    {
      label: `Orden: ${SORTS.find((s) => s.value === filters.sort)!.label}`,
      request: {
        title: 'Ordenar por',
        options: SORTS,
        selected: filters.sort,
        onPick: (v) => update({ sort: v as SortKey }),
      },
    },
    {
      label: genreOptions.find((g) => g.value === String(filters.genreId ?? ''))?.label ?? 'Género',
      request: {
        title: 'Género',
        options: genreOptions,
        selected: String(filters.genreId ?? ''),
        onPick: (v) => update({ genreId: Number(v) || undefined }),
      },
    },
    {
      label: filters.year ? `Año: ${filters.year}` : 'Cualquier año',
      request: {
        title: 'Año',
        options: yearOptions,
        selected: String(filters.year ?? ''),
        onPick: (v) => update({ year: Number(v) || undefined }),
      },
    },
  ];
  if (origin) {
    pickers.push({
      label: origin.options.find((o) => o.value === filters.origin)?.label ?? origin.title,
      request: {
        title: origin.title,
        options: origin.options,
        selected: filters.origin ?? '',
        onPick: (v) => update({ origin: v }),
      },
    });
  }

  const toolbar: Block = {
    key: 'toolbar',
    height: 10,
    rows: ['toolbar'],
    render: () => (
      <ChipRow
        scope={scope}
        rowId="toolbar"
        order={0}
        labels={pickers.map((p) => p.label)}
        onSelect={(i) => actions.pick(pickers[i].request)}
      />
    ),
  };

  const results: Block[] = state.items.length
    ? gridBlocks(scope, 'grid', 1, state.items, actions.openDetails, () => rowStore.loadMore(source))
    : [
        {
          key: 'status',
          height: ROW_REM,
          rows: ['status'],
          render: () => {
            const loading = state.status === 'idle' || state.status === 'loading';
            const failed = state.status === 'error';
            return (
              <StatusRow
              animate
                scope={scope}
                rowId="status"
                order={1}
                title=""
                loading={loading}
                message={failed ? errorMessage(state.error) : 'Sin resultados con estos filtros.'}
                action={failed ? 'REINTENTAR' : null}
                onSelect={() => failed && rowStore.retry(source)}
              />
            );
          },
        },
      ];

  return <VerticalScroller scope={scope} blocks={[headingBlock(exploreTitle(spec.type, spec.preset)), toolbar, ...results]} />;
}
