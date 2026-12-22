import { contentScope } from '../../app/routes';
import type { Actions } from '../../app/screens';
import { ButtonRow } from '../../components/Focusable/ButtonRow';
import { ChipRow } from '../../components/ChipRow/ChipRow';
import { headingBlock } from '../../components/Layout/blocks';
import { VerticalScroller, type Block } from '../../components/Layout/VerticalScroller';
import { useAsync } from '../../hooks/useAsync';
import { catalog } from '../../services/catalog';
import { errorMessage } from '../../services/tmdb/errors';
import type { ContentType, Genre } from '../../types/content';
import styles from './GenresPage.module.css';

const SCOPE = contentScope('genres');
const PER_LINE = 6;

function genreBlocks(type: ContentType, title: string, genres: Genre[], order: number, actions: Actions): Block[] {
  const lines = Math.ceil(genres.length / PER_LINE);
  return [
    { key: `title:${type}`, height: 7, rows: [], render: () => <h2 className={styles.subtitle}>{title}</h2> },
    ...Array.from({ length: lines }, (_, line): Block => {
      const slice = genres.slice(line * PER_LINE, (line + 1) * PER_LINE);
      const rowId = `${type}:${line}`;
      return {
        key: rowId,
        height: 10,
        rows: [rowId],
        render: () => (
          <ChipRow
            scope={SCOPE}
            rowId={rowId}
            order={order + line}
            group="genres"
            labels={slice.map((g) => g.name)}
            onSelect={(i) => actions.openExplore({ type }, slice[i].id)}
          />
        ),
      };
    }),
  ];
}

export function GenresPage({ actions }: { actions: Actions }) {
  const movie = useAsync('genres:movie', () => catalog.getGenres('movie'));
  const series = useAsync('genres:series', () => catalog.getGenres('series'));
  const error = movie.error || series.error;

  if (!movie.data || !series.data) {
    const retry = () => {
      movie.retry();
      series.retry();
    };
    return (
      <div className={styles.status}>
        <h1>Géneros</h1>
        <p>{error ? errorMessage(error) : 'Cargando…'}</p>
        <ButtonRow
          scope={SCOPE}
          rowId="status"
          order={0}
          actions={[error ? { label: 'REINTENTAR', onSelect: retry } : { label: 'IR AL INICIO', onSelect: actions.goHome }]}
        />
      </div>
    );
  }

  return (
    <VerticalScroller
      scope={SCOPE}
      blocks={[
        headingBlock('Géneros'),
        ...genreBlocks('movie', 'Películas', movie.data, 0, actions),
        ...genreBlocks('series', 'Series', series.data, 100, actions),
      ]}
    />
  );
}
