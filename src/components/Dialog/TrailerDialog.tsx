import { useEffect } from 'react';
import { trailerUrl } from '../../services/trailer';
import { focusEngine } from '../../store/focusEngine';
import type { Trailer } from '../../types/content';
import { ButtonRow } from '../Focusable/ButtonRow';
import { DIALOG_SCOPE } from './Dialog';
import styles from './TrailerDialog.module.css';

export function TrailerDialog({ trailer, onClose }: { trailer: Trailer; onClose: () => void }) {
  useEffect(() => focusEngine.pushDialog(DIALOG_SCOPE), []);
  const url = trailerUrl(trailer.youtubeKey, import.meta.env.VITE_TRAILER_PLAYER_URL ?? '', location.protocol);

  return (
    <div className={styles.overlay} role="dialog" aria-label="Tráiler">
      {url ? (
        // Sin puntero ni tabulación: si el iframe tomara el foco, BACK no llegaría a la app.
        <iframe
          className={styles.frame}
          src={url}
          title={trailer.name}
          tabIndex={-1}
          allow="autoplay; encrypted-media"
          referrerPolicy="strict-origin-when-cross-origin"
        />
      ) : (
        <p className={styles.message}>
          Para ver tráilers en el televisor hay que configurar VITE_TRAILER_PLAYER_URL. Consulta el README.
        </p>
      )}
      <div className={styles.footer}>
        <ButtonRow scope={DIALOG_SCOPE} rowId="actions" order={0} actions={[{ label: 'CERRAR', onSelect: onClose }]} />
      </div>
    </div>
  );
}
