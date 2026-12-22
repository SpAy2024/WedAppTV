import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { contentScope } from '../../app/routes';
import type { Actions } from '../../app/screens';
import { ChipRow } from '../../components/ChipRow/ChipRow';
import { rowBlock } from '../../components/Layout/blocks';
import { VerticalScroller, type Block } from '../../components/Layout/VerticalScroller';
import { catalog } from '../../services/catalog';
import { focusEngine } from '../../store/focusEngine';
import { rowStore } from '../../store/rowStore';
import { searchStore } from '../../store/searchStore';
import type { ContentItem, SearchKind } from '../../types/content';
import { KeyboardRow, type Key } from '../../components/Keyboard/KeyboardRow';
import styles from './SearchPage.module.css';

const SCOPE = contentScope('search');
const DEBOUNCE_MS = 600;
const MIN_CHARS = 2;

const LINES = ['ABCDEFGHIJKLM', 'NÑOPQRSTUVWXYZ', '1234567890'];

const KINDS: Array<{ id: SearchKind; label: string }> = [
  { id: 'all', label: 'Todo' },
  { id: 'movie', label: 'Películas' },
  { id: 'series', label: 'Series' },
  { id: 'anime', label: 'Anime' },
  { id: 'dorama', label: 'Doramas' },
];

const type = (char: string) => searchStore.setQuery(searchStore.get().query + char);
const erase = () => searchStore.setQuery(searchStore.get().query.slice(0, -1));

export function SearchPage({ actions }: { actions: Actions }) {
  const { query, kind, recent } = useSyncExternalStore(searchStore.subscribe, searchStore.get);
  const [term, setTerm] = useState(() => query.trim());

  // Espera a que se deje de escribir antes de consultar.
  useEffect(() => {
    const timer = window.setTimeout(() => setTerm(query.trim()), DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [query]);

  // Teclado físico (USB, Bluetooth o PC), además del teclado en pantalla.
  useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      if (focusEngine.activeScope !== SCOPE || event.ctrlKey || event.metaKey || !event.key) return;
      if (event.key === 'Backspace') {
        event.preventDefault();
        erase();
      } else if (/^[a-zñáéíóúü0-9 ]$/i.test(event.key)) {
        event.preventDefault();
        type(event.key.toUpperCase());
      }
    };
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, []);

  const sources = useMemo(
    () => (term.length >= MIN_CHARS ? catalog.search(kind, term) : []),
    [term, kind],
  );
  useEffect(() => {
    rowStore.drop('search:', sources.map((s) => s.id));
  }, [sources]);

  const open = useCallback(
    (item: ContentItem) => {
      searchStore.remember();
      actions.openDetails(item);
    },
    [actions],
  );

  const keyboard: Key[][] = LINES.map((line) =>
    line.split('').map((char) => ({ label: char, press: () => type(char) })),
  );
  keyboard.push([
    { label: 'ESPACIO', press: () => type(' '), wide: true },
    { label: '⌫ BORRAR', press: erase, wide: true },
    { label: 'LIMPIAR', press: () => searchStore.setQuery(''), wide: true },
    {
      label: 'BUSCAR',
      wide: true,
      press: () => {
        setTerm(searchStore.get().query.trim());
        searchStore.remember();
      },
    },
  ]);

  const history = recent.length ? [...recent, '✕ BORRAR TODO'] : [];

  const panel: Block = {
    key: 'panel',
    height: history.length ? 78 : 68,
    rows: ['kb0', 'kb1', 'kb2', 'kb3', 'kinds', 'recent'],
    render: () => (
      <div className={styles.panel}>
        <div className={styles.input}>
          {query || <span>Escribe el nombre de una película o serie</span>}
          <i />
        </div>
        {keyboard.map((keys, i) => (
          <KeyboardRow key={i} scope={SCOPE} rowId={`kb${i}`} order={i} keys={keys} />
        ))}
        <ChipRow
          scope={SCOPE}
          rowId="kinds"
          order={4}
          labels={KINDS.map((k) => k.label)}
          selected={KINDS.findIndex((k) => k.id === kind)}
          onSelect={(i) => searchStore.setKind(KINDS[i].id)}
        />
        {history.length > 0 && (
          <>
            <p className={styles.recentTitle}>Búsquedas recientes</p>
            <ChipRow
              scope={SCOPE}
              rowId="recent"
              order={5}
              labels={history}
              onSelect={(i) => {
                if (i === recent.length) {
                  searchStore.clearRecent();
                  focusEngine.remember(SCOPE, 'kinds');
                } else {
                  searchStore.setQuery(recent[i]);
                  setTerm(recent[i]);
                }
              }}
            />
          </>
        )}
      </div>
    ),
  };

  return (
    <VerticalScroller
      scope={SCOPE}
      blocks={[panel, ...sources.map((source, i) => rowBlock(SCOPE, source, 10 + i, open))]}
    />
  );
}
