import { useEffect, useState } from 'react';
import { useFavorites } from '../../hooks/useFavorites';
import { onVisibilityChange } from '../../services/webos/lifecycle';
import { favorites } from '../../store/favorites';
import { focusEngine } from '../../store/focusEngine';
import type { ContentItem } from '../../types/content';
import { artwork } from '../../utils/artwork';
import { ButtonRow, type ButtonAction } from '../Focusable/ButtonRow';
import { truncate } from '../../utils/text';
import styles from './HeroBanner.module.css';

const ROTATE_AFTER_IDLE_MS = 9000;

interface Props {
  scope: string;
  items: ContentItem[];
  /** true cuando el banner está en pantalla. */
  active: boolean;
  onPlay: (item: ContentItem) => void;
  onInfo: (item: ContentItem) => void;
  /** Etiqueta sobre el título, p. ej. el nombre de la sección. */
  label?: string;
  extraAction?: ButtonAction;
}

export function HeroBanner({ scope, items, active, onPlay, onInfo, label, extraAction }: Props) {
  const [index, setIndex] = useState(0);
  const saved = useFavorites();
  const item = items[index % items.length];

  useEffect(() => {
    if (!active || items.length < 2) return;
    let timer: number | undefined;
    const stop = () => window.clearTimeout(timer);
    // Cada pulsación reinicia la espera: el título no cambia mientras se está eligiendo.
    const schedule = () => {
      stop();
      timer = window.setTimeout(() => {
        if (!focusEngine.hasDialog() && !focusEngine.isSidebarOpen()) {
          setIndex((i) => (i + 1) % items.length);
        }
        schedule();
      }, ROTATE_AFTER_IDLE_MS);
    };
    const offVisibility = onVisibilityChange((visible) => (visible ? schedule() : stop()));
    window.addEventListener('keydown', schedule);
    schedule();
    return () => {
      stop();
      offVisibility();
      window.removeEventListener('keydown', schedule);
    };
  }, [active, items.length]);

  if (!item) return null;
  const isSaved = saved.some((f) => f.id === item.id);

  return (
    <header className={styles.hero}>
      <div
        key={item.id}
        className={styles.backdrop}
        style={{
          // La segunda capa se ve mientras llega la imagen, o si falla.
          backgroundImage: item.backdropUrl
            ? `url("${item.backdropUrl}"), ${artwork(item.hue, 245)}`
            : `radial-gradient(circle at 76% 34%, hsla(${item.hue}, 75%, 52%, 0.85) 0%, hsla(${item.hue}, 75%, 40%, 0) 48%), ${artwork(item.hue, 245)}`,
        }}
      />
      <div className={styles.shadeSide} />
      <div className={styles.shadeBottom} />
      <div className={styles.content}>
        {label && <p className={styles.label}>{label}</p>}
        <h1 className={styles.title}>{item.title}</h1>
        <p className={styles.meta}>
          {item.year > 0 && <span>{item.year}</span>}
          {item.certification && <span className={styles.cert}>{item.certification}</span>}
          {item.rating !== undefined && <span>★ {item.rating.toFixed(1)}</span>}
          <span>{item.genres.join(' · ')}</span>
        </p>
        <p className={styles.description}>{truncate(item.description, 190)}</p>
        <ButtonRow
          scope={scope}
          rowId="hero"
          order={0}
          actions={[
            { label: '▶  VER AHORA', onSelect: () => onPlay(item) },
            { label: 'MÁS INFORMACIÓN', onSelect: () => onInfo(item) },
            { label: isSaved ? '✓  EN MI LISTA' : '+  AGREGAR A MI LISTA', onSelect: () => favorites.toggle(item) },
            ...(extraAction ? [extraAction] : []),
          ]}
        />
      </div>
    </header>
  );
}
