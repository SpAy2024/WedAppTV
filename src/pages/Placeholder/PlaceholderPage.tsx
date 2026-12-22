import { contentScope, type Route } from '../../app/routes';
import { ButtonRow } from '../../components/Focusable/ButtonRow';
import styles from './PlaceholderPage.module.css';

/** Pantalla temporal para las secciones de fases posteriores. */
export function PlaceholderPage({ route, onHome }: { route: Route; onHome: () => void }) {
  return (
    <div className={styles.page}>
      <h1 className={styles.heading}>{route.label}</h1>
      <p className={styles.text}>Esta sección estará disponible próximamente.</p>
      <ButtonRow
        scope={contentScope(route.id)}
        rowId="back"
        order={0}
        actions={[{ label: 'VOLVER AL INICIO', onSelect: onHome }]}
      />
    </div>
  );
}
