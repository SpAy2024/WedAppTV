import { contentScope } from '../../app/routes';
import type { Actions } from '../../app/screens';
import { ButtonRow } from '../../components/Focusable/ButtonRow';
import { gridBlocks } from '../../components/Grid/gridBlocks';
import { headingBlock } from '../../components/Layout/blocks';
import { VerticalScroller } from '../../components/Layout/VerticalScroller';
import { useFavorites } from '../../hooks/useFavorites';
import { useSession } from '../../hooks/useUserData';
import styles from './FavoritesPage.module.css';

const SCOPE = contentScope('favorites');

export function FavoritesPage({ actions }: { actions: Actions }) {
  const items = useFavorites();
  const { email, profile } = useSession();
  const subtitle = email && profile ? `Perfil ${profile.name} · se guarda en tu cuenta` : 'Guardados en este televisor';
  if (!items.length) {
    return (
      <div className={styles.page}>
        <h1 className={styles.heading}>Mi lista</h1>
        <p className={styles.empty}>Todavía no agregaste contenido.</p>
        <ButtonRow scope={SCOPE} rowId="empty" order={0} actions={[{ label: 'IR AL INICIO', onSelect: actions.goHome }]} />
      </div>
    );
  }
  return (
    <VerticalScroller
      scope={SCOPE}
      blocks={[
        headingBlock('Mi lista', subtitle),
        ...gridBlocks(SCOPE, 'saved', 0, items, actions.openDetails),
      ]}
    />
  );
}
