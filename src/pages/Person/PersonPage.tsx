import { screenScope, type Actions } from '../../app/screens';
import { ButtonRow } from '../../components/Focusable/ButtonRow';
import { gridBlocks } from '../../components/Grid/gridBlocks';
import { VerticalScroller, type Block } from '../../components/Layout/VerticalScroller';
import { useAsync } from '../../hooks/useAsync';
import { catalog } from '../../services/catalog';
import { errorMessage } from '../../services/tmdb/errors';
import { artwork } from '../../utils/artwork';
import { truncate } from '../../utils/text';
import styles from './PersonPage.module.css';

interface Props {
  screenKey: string;
  personId: number;
  name: string;
  actions: Actions;
}

export function PersonPage({ screenKey, personId, name, actions }: Props) {
  const scope = screenScope(screenKey);
  const { data, error, retry } = useAsync(`person:${personId}`, () => catalog.getPerson(personId));

  const header: Block = {
    key: 'header',
    height: 58,
    rows: ['header'],
    render: () => (
      <div className={styles.header}>
        <div className={styles.photo} style={{ backgroundImage: artwork((personId * 61) % 360) }}>
          {data?.photoUrl && <img src={data.photoUrl} alt={name} />}
        </div>
        <div>
          <h1 className={styles.name}>{name}</h1>
          <p className={styles.bio}>
            {error
              ? errorMessage(error)
              : !data
                ? 'Cargando…'
                : truncate(data.biography || 'Sin biografía disponible en este idioma.', 560)}
          </p>
          <ButtonRow
            scope={scope}
            rowId="header"
            order={0}
            actions={[error ? { label: 'REINTENTAR', onSelect: retry } : { label: 'IR AL INICIO', onSelect: actions.goHome }]}
          />
        </div>
      </div>
    ),
  };

  const grid = data ? gridBlocks(scope, 'known', 1, data.knownFor, actions.openDetails) : [];
  return <VerticalScroller scope={scope} blocks={[header, ...grid]} />;
}
