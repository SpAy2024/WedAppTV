import styles from './Loading.module.css';

/** Skeleton del Home. */
export function Loading() {
  return (
    <div className={styles.screen} role="status" aria-label="Cargando">
      <div className={styles.hero} />
      <div className={styles.row}>
        {[0, 1, 2, 3, 4, 5, 6].map((n) => (
          <div key={n} className={styles.card} />
        ))}
      </div>
    </div>
  );
}
