import { useState } from 'react';
import { contentScope } from '../../app/routes';
import type { Actions } from '../../app/screens';
import { ButtonRow, type ButtonAction } from '../../components/Focusable/ButtonRow';
import { headingBlock } from '../../components/Layout/blocks';
import { VerticalScroller, type Block } from '../../components/Layout/VerticalScroller';
import { useSession, useUserData } from '../../hooks/useUserData';
import { catalog } from '../../services/catalog';
import { isFirebaseEnabled } from '../../services/firebase/config';
import { firebaseMessage } from '../../services/firebase/errors';
import { selectedTestVideo, selectTestVideo, TEST_VIDEO_OPTIONS, type TestVideoId } from '../../services/playback/testVideos';
import { userData } from '../../services/userdata';
import type { SyncStatus } from '../../services/userdata/userDataStore';
import { session } from '../../store/session';
import styles from './SettingsPage.module.css';

const SCOPE = contentScope('settings');

const LANGUAGES = [
  { value: '', label: 'Automático' },
  { value: 'es', label: 'Español' },
  { value: 'en', label: 'Inglés' },
  { value: 'pt', label: 'Portugués' },
  { value: 'ko', label: 'Coreano' },
  { value: 'ja', label: 'Japonés' },
];

const STATUS: Record<SyncStatus, string> = {
  local: 'Guardado solo en este televisor',
  syncing: 'Sincronizando…',
  synced: 'Sincronizado',
  offline: 'Sin conexión: los cambios se enviarán después',
  error: 'No se pudo sincronizar',
};

const languageName = (value: string) => LANGUAGES.find((l) => l.value === value)?.label ?? value;

function section(title: string, info: string, rowId: string, order: number, buttons: ButtonAction[]): Block {
  return {
    key: rowId,
    height: 23,
    rows: [rowId],
    render: () => (
      <div className={styles.section}>
        <h2>{title}</h2>
        <p>{info}</p>
        <ButtonRow scope={SCOPE} rowId={rowId} order={order} actions={buttons} />
      </div>
    ),
  };
}

function About() {
  const [hasLogo, setHasLogo] = useState(true);
  return (
    <div className={styles.section}>
      <h2>Acerca de</h2>
      <p>Catálogo: {catalog.isDemo ? 'demostración (TMDb sin configurar)' : 'TMDb'}</p>
      {/* Coloca el logotipo OFICIAL descargado de TMDb en public/tmdb-logo.svg, sin modificarlo. */}
      {hasLogo && (
        <img className={styles.logo} src="./tmdb-logo.svg" alt="TMDB" onError={() => setHasLogo(false)} />
      )}
      <p lang="en">This product uses the TMDB API but is not endorsed or certified by TMDB.</p>
      <p>Información e imágenes de películas y series: TMDB.</p>
    </div>
  );
}

export function SettingsPage({ actions }: { actions: Actions }) {
  const account = useSession();
  const user = useUserData();
  const [message, setMessage] = useState('');
  // Vuelve a dibujar tras cambiar una opción guardada solo en el televisor.
  const [, setRevision] = useState(0);
  const { profile, email } = account;

  const accountButtons: ButtonAction[] = email
    ? [
        { label: 'CAMBIAR PERFIL', onSelect: session.chooseProfile },
        { label: 'SINCRONIZAR AHORA', onSelect: () => void userData.sync() },
        {
          label: 'CERRAR SESIÓN',
          onSelect: () =>
            actions.confirm({
              title: '¿Cerrar sesión?',
              message: user.pending
                ? `Hay ${user.pending} cambios sin sincronizar que se perderán.`
                : 'Los datos de la cuenta se borrarán de este televisor.',
              label: 'CERRAR SESIÓN',
              onConfirm: () => session.signOut(),
            }),
        },
      ]
    : [
        isFirebaseEnabled
          ? { label: 'INICIAR SESIÓN', onSelect: session.showAuth }
          : { label: 'IR AL INICIO', onSelect: actions.goHome },
      ];

  const syncText = `${STATUS[user.status]}${user.pending ? ` · ${user.pending} pendientes` : ''}${
    user.status === 'error' ? `. ${firebaseMessage(user.error)}` : ''
  }`;
  const accountInfo = email
    ? `${email} · Perfil ${profile?.name ?? ''} · ${syncText}`
    : isFirebaseEnabled
      ? 'Sin cuenta. Lo que guardes queda en este televisor.'
      : 'Firebase sin configurar. Lo que guardes queda en este televisor.';

  const playbackButtons: ButtonAction[] = [
    {
      label: `Siguiente episodio automático: ${user.data.settings.autoplayNext ? 'SÍ' : 'NO'}`,
      onSelect: () => userData.updateSettings({ autoplayNext: !user.data.settings.autoplayNext }),
    },
  ];
  const testVideo = TEST_VIDEO_OPTIONS.filter((o) => o.value === selectedTestVideo())[0];
  if (profile) {
    (['audioLanguage', 'subtitleLanguage'] as const).forEach((field) => {
      const name = field === 'audioLanguage' ? 'Audio' : 'Subtítulos';
      playbackButtons.push({
        label: `${name}: ${languageName(profile[field])}`,
        onSelect: () =>
          actions.pick({
            title: `Idioma preferido de ${name.toLowerCase()}`,
            options: LANGUAGES,
            selected: profile[field],
            onPick: (value) => {
              setMessage('');
              session
                .updatePreferences({ [field]: value })
                .catch((error: unknown) => setMessage(firebaseMessage(error)));
            },
          }),
      });
    });
  }

  playbackButtons.push({
    label: `Video de prueba: ${testVideo.label}`,
    onSelect: () =>
      actions.pick({
        title: 'Video de prueba',
        options: TEST_VIDEO_OPTIONS,
        selected: testVideo.value,
        onPick: (value) => {
          selectTestVideo(value as TestVideoId);
          setMessage('');
          setRevision((n) => n + 1);
        },
      }),
  });

  const titles = Object.keys(user.data.history).length;
  const dataButtons: ButtonAction[] = [
    {
      label: 'BORRAR HISTORIAL',
      onSelect: () =>
        actions.confirm({
          title: '¿Borrar el historial?',
          message: 'También se vaciará “Continuar viendo”. Mi lista no cambia.',
          label: 'BORRAR',
          onConfirm: () => userData.clearHistory(),
        }),
    },
  ];
  const guestItems = email ? userData.guestCount() : 0;
  if (guestItems) {
    dataButtons.push({
      label: `IMPORTAR LO GUARDADO SIN CUENTA (${guestItems})`,
      onSelect: () =>
        actions.confirm({
          title: '¿Importar a este perfil?',
          message: 'Se copiará la lista y el progreso guardados sin cuenta en este televisor.',
          label: 'IMPORTAR',
          onConfirm: () => userData.importGuest(),
        }),
    });
  }

  const blocks: Block[] = [
    headingBlock('Configuración'),
    section('Cuenta', accountInfo, 'account', 0, accountButtons),
    section('Reproducción', message || 'Sin fuente de video todavía: se reproducen videos de prueba.', 'playback', 1, playbackButtons),
    section('Tus datos', `Registros en el historial: ${titles}`, 'data', 2, dataButtons),
    section('Navegación', 'Volver a la pantalla principal.', 'back', 3, [
      { label: 'VOLVER AL INICIO', onSelect: actions.goHome },
    ]),
    // El texto legal queda al final, visible al bajar hasta "Navegación".
    { key: 'about', height: 34, rows: [], render: () => <About /> },
  ];

  return <VerticalScroller scope={SCOPE} blocks={blocks} />;
}
