import { useEffect, useMemo } from 'react';
import { contentScope, type RouteId } from '../../app/routes';
import type { Actions } from '../../app/screens';
import { ButtonRow } from '../../components/Focusable/ButtonRow';
import { HeroBanner } from '../../components/HeroBanner/HeroBanner';
import { rowBlock } from '../../components/Layout/blocks';
import { VerticalScroller, type Block } from '../../components/Layout/VerticalScroller';
import { useFavorites } from '../../hooks/useFavorites';
import { useFocusSelector } from '../../hooks/useFocus';
import { useRow } from '../../hooks/useRow';
import { catalog } from '../../services/catalog';
import { focusEngine } from '../../store/focusEngine';
import { rowStore } from '../../store/rowStore';
import type { SectionId } from '../../types/content';
import styles from './SectionPage.module.css';

const HERO_REM = 70;

export interface SectionProps {
  actions: Actions;
}

/** Plantilla de Películas, Series, Anime, Doramas, Novelas y Estrenos. */
export function SectionPage({ id, actions }: SectionProps & { id: SectionId & RouteId }) {
  const scope = contentScope(id);
  const saved = useFavorites();
  const seed = saved.find((f) => f.type === 'series')?.id ?? '';
  const section = useMemo(() => catalog.getSection(id, saved), [id, seed]);

  const first = section.rows[0];
  const state = useRow(first.id);
  useEffect(() => rowStore.ensure(first), [first.id]);
  const featured = useMemo(() => state.items.filter((i) => !!i.backdropUrl || catalog.isDemo).slice(0, 5), [state.items]);

  const heroFocused = useFocusSelector(() => {
    const row = focusEngine.positionIn(scope)?.rowId;
    return !row || row === 'hero';
  });
  const filters = {
    label: 'GÉNEROS Y FILTROS',
    onSelect: () => actions.openExplore(section.explore),
  };

  const hero: Block = {
    key: 'hero',
    height: HERO_REM,
    rows: ['hero'],
    render: () =>
      featured.length ? (
        <HeroBanner
          scope={scope}
          items={featured}
          active={heroFocused}
          label={section.title}
          extraAction={filters}
          onPlay={(item) => actions.play({ item })}
          onInfo={actions.openDetails}
        />
      ) : (
        <div className={styles.fallback}>
          <h1>{section.title}</h1>
          <ButtonRow scope={scope} rowId="hero" order={0} actions={[filters]} />
        </div>
      ),
  };

  const blocks = [hero, ...section.rows.map((source, i) => rowBlock(scope, source, i + 1, actions.openDetails))];
  return <VerticalScroller scope={scope} blocks={blocks} />;
}
