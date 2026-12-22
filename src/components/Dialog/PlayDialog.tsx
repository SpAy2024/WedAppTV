import type { PlayRequest } from '../../app/screens';
import { userData } from '../../services/userdata';
import { formatTime } from '../../utils/time';
import type { ButtonAction } from '../Focusable/ButtonRow';
import { Dialog } from './Dialog';

const SIMULATED_SECONDS = 600;

/** Provisional hasta el reproductor de la Fase 5. */
export function PlayDialog({ request, onClose }: { request: PlayRequest; onClose: () => void }) {
  const { item, season, episode, startAt } = request;
  const lines = ['El reproductor se incorpora en la Fase 5.'];
  if (startAt) lines.push(`Continuará desde ${formatTime(startAt)}.`);

  const actions: ButtonAction[] = [{ label: 'CERRAR', onSelect: onClose }];
  // Solo con "npm run dev": permite probar progreso e historial. No existe en el build.
  if (import.meta.env.DEV) {
    actions.push({
      label: 'PRUEBA: SUMAR 10 MIN',
      onSelect: () => {
        userData.recordProgress({
          item,
          season,
          episode,
          position: (startAt ?? 0) + SIMULATED_SECONDS,
          duration: item.type === 'movie' ? 6000 : 2700,
        });
        onClose();
      },
    });
  }

  return (
    <Dialog
      title={episode !== undefined ? `${item.title} · T${season}:E${episode}` : item.title}
      message={lines.join('\n')}
      actions={actions}
    />
  );
}
