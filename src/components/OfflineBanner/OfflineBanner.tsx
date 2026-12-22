import { useOnline } from '../../hooks/useOnline';
import styles from './OfflineBanner.module.css';

export function OfflineBanner() {
  if (useOnline()) return null;
  return (
    <div className={styles.banner} role="status">
      Sin conexión a internet
    </div>
  );
}
