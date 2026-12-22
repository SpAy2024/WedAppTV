import { useCallback, useMemo, useRef } from 'react';
import { contentScope } from '../../app/routes';
import { Carousel } from '../../components/Carousel/Carousel';
import { ContentRow } from '../../components/Carousel/ContentRow';
import { ButtonRow } from '../../components/Focusable/ButtonRow';
import { HeroBanner } from '../../components/HeroBanner/HeroBanner';
import { Loading } from '../../components/Loading/Loading';
import { useFocusSelector } from '../../hooks/useFocus';
import { useHome } from '../../hooks/useHome';
import { useUserData } from '../../hooks/useUserData';
import { catalog } from '../../services/catalog';
import { errorMessage } from '../../services/tmdb/errors';
import { focusEngine } from '../../store/focusEngine';
import type { ContentItem } from '../../types/content';
import styles from './HomePage.module.css';

const HERO_REM = 70;
const ROW_REM = 46;
const TOP_MARGIN_REM = 6;
const SCOPE = contentScope('home');

interface Props {
  onPlay: (item: ContentItem) => void;
  onInfo: (item: ContentItem) => void;
}

export function HomePage({ onPlay, onInfo }: Props) {
  const { data, error, retry } = useHome();

  // Referencias estables para que React.memo evite redibujar todas las filas.
  const infoRef = useRef(onInfo);
  infoRef.current = onInfo;
  const handleInfo = useCallback((item: ContentItem) => infoRef.current(item), []);

  const { continueWatching } = useUserData();
  const continueItems = useMemo(
    () => continueWatching.map((e) => ({ ...e.item, progress: e.position / e.duration })),
    [continueWatching],
  );

  const focusedRow = useFocusSelector(() => focusEngine.positionIn(SCOPE)?.rowId ?? null);

  if (error) {
    return (
      <div className={styles.error}>
        <p>{errorMessage(error)}</p>
        <ButtonRow scope={SCOPE} rowId="retry" order={0} actions={[{ label: 'REINTENTAR', onSelect: retry }]} />
      </div>
    );
  }
  if (!data) return <Loading />;

  // "Continuar viendo" va primero y solo existe si hay algo pendiente.
  const ids = (continueItems.length ? ['continue'] : []).concat(data.rows.map((r) => r.id));
  const rowIndex = focusedRow === null ? -1 : ids.indexOf(focusedRow); // -1 = banner
  const offset = rowIndex < 0 ? 0 : HERO_REM + rowIndex * ROW_REM - TOP_MARGIN_REM;
  const current = Math.max(rowIndex, 0);
  const shift = continueItems.length ? 1 : 0;

  return (
    <>
      {catalog.isDemo && <div className={styles.demo}>MODO DEMOSTRACIÓN · TMDb sin configurar</div>}
      <div className={styles.scroller} style={{ transform: `translate3d(0, ${-offset}rem, 0)` }}>
        <HeroBanner scope={SCOPE} items={data.featured} active={rowIndex < 0} onPlay={onPlay} onInfo={handleInfo} />
        {continueItems.length > 0 && (
          <Carousel
            scope={SCOPE}
            rowId="continue"
            order={0.5}
            title="Continuar viendo"
            items={continueItems}
            renderCards={current <= 2}
            onSelect={handleInfo}
          />
        )}
        {data.rows.map((source, i) => (
          <ContentRow
            key={source.id}
            scope={SCOPE}
            source={source}
            order={i + 1}
            near={Math.abs(i + shift - current) <= 2}
            onSelect={handleInfo}
          />
        ))}
      </div>
    </>
  );
}
