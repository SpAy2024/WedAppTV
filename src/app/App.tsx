import { useEffect, useMemo, useRef, useState } from 'react';
import { Dialog } from '../components/Dialog/Dialog';
import { OptionsDialog } from '../components/Dialog/OptionsDialog';
import { TrailerDialog } from '../components/Dialog/TrailerDialog';
import { useRemoteControl } from '../hooks/useRemoteControl';
import { AnimePage } from '../pages/Anime/AnimePage';
import { DetailsPage } from '../pages/Details/DetailsPage';
import { DoramasPage } from '../pages/Doramas/DoramasPage';
import { ExplorePage } from '../pages/Explore/ExplorePage';
import { FavoritesPage } from '../pages/Favorites/FavoritesPage';
import { GenresPage } from '../pages/Genres/GenresPage';
import { HomePage } from '../pages/Home/HomePage';
import { MoviesPage } from '../pages/Movies/MoviesPage';
import { NovelasPage } from '../pages/Novelas/NovelasPage';
import { PlayerPage } from '../pages/Player/PlayerPage';
import { PersonPage } from '../pages/Person/PersonPage';
import { ReleasesPage } from '../pages/Releases/ReleasesPage';
import { SearchPage } from '../pages/Search/SearchPage';
import { SeriesPage } from '../pages/Series/SeriesPage';
import { SettingsPage } from '../pages/Settings/SettingsPage';
import { exitApp } from '../services/webos/lifecycle';
import type { RemoteKey } from '../services/webos/keys';
import { exploreFilters } from '../store/exploreFilters';
import { focusEngine } from '../store/focusEngine';
import { rowStore } from '../store/rowStore';
import { seasonSelection } from '../store/seasonSelection';
import type { Trailer } from '../types/content';
import { MainLayout } from './layout/MainLayout';
import { contentScope, type RouteId } from './routes';
import { screenScope, type Actions, type ConfirmRequest, type PickerRequest, type PlayRequest, type Screen, type ScreenData } from './screens';

type DialogState =
  | { kind: 'trailer'; trailer: Trailer }
  | { kind: 'picker'; request: PickerRequest }
  | { kind: 'confirm'; request: ConfirmRequest }
  | { kind: 'exit' }
  | null;

/** Tope de pantallas apiladas (recomendación tras recomendación). */
const MAX_STACK = 12;
/** Fuera del componente: las claves no se repiten al cambiar de perfil. */
let lastKey = 0;

function discard(screen: Screen): void {
  focusEngine.forget(screenScope(screen.key));
  rowStore.drop(`${screen.key}:`);
  exploreFilters.drop(screen.key);
  seasonSelection.delete(screen.key);
}

export function App() {
  const [routeId, setRouteId] = useState<RouteId>('home');
  const [stack, setStack] = useState<Screen[]>([]);
  const [dialog, setDialog] = useState<DialogState>(null);
  /** Reproducción en curso; ocupa toda la pantalla sobre la vista actual. */
  const [playing, setPlaying] = useState<PlayRequest | null>(null);
  // Referencias para que las acciones sean estables y siempre vean el estado actual.
  const stackRef = useRef<Screen[]>([]);
  const routeRef = useRef<RouteId>('home');

  const nav = useMemo(() => {
    const apply = (next: Screen[]) => {
      stackRef.current = next;
      const top = next[next.length - 1];
      focusEngine.setView(top ? screenScope(top.key) : contentScope(routeRef.current));
      setStack(next);
    };
    const navigate = (id: RouteId) => {
      stackRef.current.forEach(discard);
      routeRef.current = id;
      setRouteId(id);
      apply([]);
    };
    const push = (data: ScreenData) => {
      const screen: Screen = { ...data, key: `s${++lastKey}` };
      let next = stackRef.current.concat(screen);
      if (next.length > MAX_STACK) {
        discard(next[0]);
        next = next.slice(1);
      }
      apply(next);
    };
    const pop = () => {
      const top = stackRef.current[stackRef.current.length - 1];
      apply(stackRef.current.slice(0, -1));
      if (top) discard(top);
    };
    const actions: Actions = {
      openDetails: (item) => push({ kind: 'details', item }),
      openPerson: (personId, name) => push({ kind: 'person', personId, name }),
      openExplore: (spec, genreId) => push({ kind: 'explore', spec, genreId }),
      play: (request) => setPlaying(request),
      showTrailer: (trailer) => setDialog({ kind: 'trailer', trailer }),
      pick: (request) => setDialog({ kind: 'picker', request }),
      confirm: (request) => setDialog({ kind: 'confirm', request }),
      goHome: () => navigate('home'),
    };
    return { navigate, pop, actions };
  }, []);

  // Al abrir la app o cambiar de perfil se parte del Inicio sin posiciones previas.
  useEffect(() => {
    focusEngine.resetMemory();
    focusEngine.setView(contentScope('home'));
    return () => stackRef.current.forEach(discard);
  }, []);

  const { actions } = nav;
  const closeDialog = () => setDialog(null);

  // BACK: diálogo -> menú -> pantalla anterior -> Inicio -> menú -> confirmar salida.
  const handleBack = () => {
    if (dialog) closeDialog();
    else if (focusEngine.isSidebarOpen()) {
      if (routeId === 'home' && !stack.length) setDialog({ kind: 'exit' });
      else focusEngine.closeSidebar();
    } else if (stack.length) nav.pop();
    else if (routeId !== 'home') nav.navigate('home');
    else focusEngine.openSidebar(routeId);
  };

  useRemoteControl((key: RemoteKey) => {
    // El reproductor gestiona sus propias teclas.
    if (playing) return;
    switch (key) {
      case 'back':
        handleBack();
        break;
      case 'ok':
        focusEngine.select();
        break;
      case 'left':
        if (!focusEngine.move('left') && !focusEngine.hasDialog() && !focusEngine.isSidebarOpen()) {
          focusEngine.openSidebar(routeId);
        }
        break;
      case 'right':
        if (focusEngine.isSidebarOpen() && !focusEngine.hasDialog()) focusEngine.closeSidebar();
        else focusEngine.move('right');
        break;
      case 'up':
      case 'down':
        focusEngine.move(key);
        break;
      default:
        // PLAY, PAUSE, STOP, etc. solo actúan en el reproductor.
        break;
    }
  });

  const renderScreen = (screen: Screen) => {
    switch (screen.kind) {
      case 'details':
        return <DetailsPage key={screen.key} screenKey={screen.key} item={screen.item} actions={actions} />;
      case 'person':
        return (
          <PersonPage
            key={screen.key} screenKey={screen.key} personId={screen.personId} name={screen.name} actions={actions}
          />
        );
      case 'explore':
        return (
          <ExplorePage
            key={screen.key} screenKey={screen.key} spec={screen.spec} initialGenre={screen.genreId} actions={actions}
          />
        );
    }
  };

  const renderRoute = () => {
    switch (routeId) {
      case 'home':
        return <HomePage onPlay={(item) => actions.play({ item })} onInfo={actions.openDetails} />;
      case 'movies': return <MoviesPage actions={actions} />;
      case 'series': return <SeriesPage actions={actions} />;
      case 'anime': return <AnimePage actions={actions} />;
      case 'doramas': return <DoramasPage actions={actions} />;
      case 'novelas': return <NovelasPage actions={actions} />;
      case 'releases': return <ReleasesPage actions={actions} />;
      case 'genres': return <GenresPage actions={actions} />;
      case 'search': return <SearchPage actions={actions} />;
      case 'favorites': return <FavoritesPage actions={actions} />;
      case 'settings': return <SettingsPage actions={actions} />;
    }
  };

  const renderDialog = () => {
    if (!dialog) return null;
    switch (dialog.kind) {
      case 'exit':
        return (
          <Dialog
            title="¿Salir de SPAY TV?"
            message="Se cerrará la aplicación."
            actions={[
              { label: 'CANCELAR', onSelect: closeDialog },
              { label: 'SALIR', onSelect: exitApp },
            ]}
          />
        );
      case 'picker':
        return <OptionsDialog request={dialog.request} onClose={closeDialog} />;
      case 'trailer':
        return <TrailerDialog trailer={dialog.trailer} onClose={closeDialog} />;
      case 'confirm': {
        const { title, message, label, onConfirm } = dialog.request;
        return (
          <Dialog
            title={title}
            message={message}
            actions={[
              { label: 'CANCELAR', onSelect: closeDialog },
              {
                label,
                onSelect: () => {
                  closeDialog();
                  onConfirm();
                },
              },
            ]}
          />
        );
      }
    }
  };

  const top = stack[stack.length - 1];
  return (
    <>
      {/* Oculta (no desmontada) durante el video: conserva el estado sin gastar en dibujarla. */}
      <div style={{ height: '100%', visibility: playing ? 'hidden' : 'visible' }}>
        <MainLayout currentRoute={routeId} onNavigate={nav.navigate}>
          {top ? renderScreen(top) : renderRoute()}
        </MainLayout>
      </div>
      {renderDialog()}
      {playing && <PlayerPage request={playing} onExit={() => setPlaying(null)} />}
    </>
  );
}
