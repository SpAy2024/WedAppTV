import { useDetails } from '../../hooks/useDetails';
import { useFavorites } from '../../hooks/useFavorites';
import { errorMessage } from '../../services/tmdb/errors';
import { favorites } from '../../store/favorites';
import type { ContentItem } from '../../types/content';
import { truncate } from '../../utils/text';
import { Dialog } from './Dialog';

/** Ficha breve. La pantalla cinematográfica de detalles llega en la Fase 3. */
export function InfoDialog({ item, onClose }: { item: ContentItem; onClose: () => void }) {
  const saved = useFavorites();
  const { details, error } = useDetails(item);
  const info = details ?? item;
  const isSaved = saved.some((f) => f.id === item.id);

  const facts = [
    info.year || '',
    info.certification,
    details?.durationMinutes ? `${details.durationMinutes} min` : '',
    details?.seasons.length ? `Temporadas: ${details.seasons.filter((s) => s.number > 0).length}` : '',
    info.rating !== undefined ? `★ ${info.rating.toFixed(1)}` : '',
    info.genres.join(', '),
  ].filter(Boolean);

  const lines = [facts.join(' · '), truncate(info.description, 260)];
  if (details?.directors.length) {
    const role = item.type === 'movie' ? 'Dirección' : 'Creación';
    lines.push(`${role}: ${details.directors.slice(0, 3).join(', ')}`);
  }
  if (details?.cast.length) lines.push(`Reparto: ${details.cast.slice(0, 4).map((c) => c.name).join(', ')}`);
  if (error) lines.push(errorMessage(error));

  return (
    <Dialog
      title={truncate(info.title, 70)}
      message={lines.join('\n')}
      actions={[
        { label: 'CERRAR', onSelect: onClose },
        {
          label: isSaved ? 'QUITAR DE MI LISTA' : 'AGREGAR A MI LISTA',
          onSelect: () => favorites.toggle(item),
        },
      ]}
    />
  );
}
