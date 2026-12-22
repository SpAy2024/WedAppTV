import { useState } from 'react';
import type { ButtonAction } from '../../components/Focusable/ButtonRow';
import { ButtonRow } from '../../components/Focusable/ButtonRow';
import type { ContentDetails, ContentItem } from '../../types/content';
import { artwork } from '../../utils/artwork';
import { truncate } from '../../utils/text';
import styles from './DetailsPage.module.css';

interface Props {
  scope: string;
  item: ContentItem;
  details: ContentDetails | null;
  notice: string;
  actions: ButtonAction[];
}

/** Cabecera cinematográfica. Se muestra de inmediato con los datos de la tarjeta. */
export function DetailsMain({ scope, item, details, notice, actions }: Props) {
  const [posterFailed, setPosterFailed] = useState(false);
  const info = details ?? item;
  const minutes = details?.durationMinutes;
  const seasons = details?.seasons.filter((s) => s.number > 0).length;
  const showOriginal = info.originalTitle && info.originalTitle !== info.title;

  return (
    <div className={styles.main}>
      <div
        className={styles.backdrop}
        style={{
          backgroundImage: info.backdropUrl
            ? `url("${info.backdropUrl}"), ${artwork(info.hue, 245)}`
            : artwork(info.hue, 245),
        }}
      />
      <div className={styles.shade} />
      <div className={styles.poster} style={{ backgroundImage: artwork(info.hue) }}>
        {info.posterUrl && !posterFailed && (
          <img src={info.posterUrl} alt={info.title} onError={() => setPosterFailed(true)} />
        )}
      </div>
      <div className={styles.info}>
        <h1 className={styles.title}>{truncate(info.title, 60)}</h1>
        {showOriginal && <p className={styles.original}>Título original: {info.originalTitle}</p>}
        <p className={styles.facts}>
          {info.year > 0 && <span>{info.year}</span>}
          {info.certification && <span className={styles.cert}>{info.certification}</span>}
          {item.type === 'movie' && minutes && <span>{minutes} min</span>}
          {!!seasons && <span>{seasons === 1 ? '1 temporada' : `${seasons} temporadas`}</span>}
          {info.rating !== undefined && <span>★ {info.rating.toFixed(1)}</span>}
          <span>{info.genres.join(' · ')}</span>
        </p>
        <p className={styles.synopsis}>{truncate(info.description, 400)}</p>
        {!!details?.directors.length && (
          <p className={styles.credit}>
            {item.type === 'movie' ? 'Dirección' : 'Creación'}: {details.directors.slice(0, 3).join(', ')}
          </p>
        )}
        <p className={styles.notice}>{notice}</p>
        <ButtonRow scope={scope} rowId="main" order={0} actions={actions} />
      </div>
    </div>
  );
}
