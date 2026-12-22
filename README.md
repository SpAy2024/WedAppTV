# SPAY TV (webOS) — Fases 1 a 6

App para LG Smart TV. Sin TMDb configurado muestra un catálogo **ficticio**.

## Configurar TMDb
1. Crea una cuenta en TMDb y solicita una API key.
2. Copia `.env.example` como `.env` y completa `VITE_TMDB_API_KEY` (clave v3).
3. Reinicia `npm run dev` o vuelve a compilar.
4. Descarga el logotipo oficial desde TMDb, guárdalo como `public/tmdb-logo.svg` y no lo modifiques.

La API es gratuita para uso no comercial con atribución. Para uso comercial TMDb exige una licencia.

### Capa TMDb (`src/services/tmdb/`)
| Archivo | Función |
|---|---|
| config.ts | Variables de entorno |
| transport.ts | HTTP con timeout (XHR) |
| requestQueue.ts | Máximo 4 simultáneas, 60 ms entre inicios, pausa ante 429 |
| client.ts | Caché, sin solicitudes duplicadas, reintentos, respaldo vencido sin red |
| cache.ts | Memoria (80) y localStorage (30) |
| errors.ts | Tipos de error y mensajes |
| images.ts | `/configuration` y tamaños: póster w342, fondo w1280, episodio w300, actor w185 |
| apiTypes.ts, mappers.ts | Conversión a los tipos de la app |
| tmdbApi.ts, index.ts | Listados, tendencias, discover, búsqueda, géneros, recomendaciones, detalles, temporadas y actores |

La galería de imágenes se obtiene pero aún no tiene pantalla. Anime, doramas (coreanos en el Inicio) y novelas se aproximan con filtros de género e idioma; habrá errores de clasificación.
"Continuar viendo" usa tu progreso guardado. "Recomendados" aparece al guardar un título.

## Requisitos y arranque
Node.js 18 o superior.

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # genera dist/
```
En PC: flechas, Enter y Esc (o Retroceso) equivalen a flechas, OK y BACK.
El modo demostración no necesita `.env`. No se incluye `package-lock.json`: `npm install` lo crea; guárdalo.

## Probar en un TV (el IPK definitivo es de la Fase 7)
```bash
npm install -g @webos-tools/cli
npm run package    # build + ares-package -> release/*.ipk
ares-setup-device
ares-install -d MI_TV release/com.spaytv.app_0.6.0_all.ipk
ares-launch -d MI_TV com.spaytv.app
```
El TV necesita la app Developer Mode de LG y estar en la misma red.

## Configurar Firebase (Fase 4)
1. Crea un proyecto en la consola de Firebase y registra una app web.
2. **Authentication:** activa el proveedor "Correo electrónico/contraseña".
3. Crea **Realtime Database** y **Cloud Firestore** (base `(default)`), en modo bloqueado.
4. Publica las reglas **antes de usar la app**: pega `firebase/database.rules.json` y `firebase/firestore.rules`
   en la pestaña Reglas de cada base. Con Firebase CLI: `firebase deploy --only database,firestore --project TU_PROYECTO`.
   Las reglas reemplazan a las existentes: si el proyecto lo usa otra app, no las publiques sin combinarlas.
5. En `.env` completa `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_PROJECT_ID` y `VITE_FIREBASE_DATABASE_URL`.
6. Reinicia `npm run dev` o vuelve a compilar.

La API key web de Firebase identifica al proyecto y queda visible en el IPK. La protección de los datos
depende de las reglas. No incluyas claves de cuenta de servicio.

**Comprueba las reglas** en el simulador de reglas o con dos cuentas: una no debe poder leer los datos de la otra.

### Qué se guarda y dónde
| Lugar | Datos |
|---|---|
| Authentication | Cuenta (la app no guarda la contraseña) |
| Firestore `users/{uid}` | Datos de la cuenta |
| Firestore `users/{uid}/profiles/{id}` | Nombre, color e idiomas preferidos |
| Realtime Database `users/{uid}/profiles/{id}` | `favorites`, `progress`, `history`, `settings` |
| Televisor (localStorage) | Sesión (token de renovación), copia de datos, cambios pendientes y búsquedas |

### Funcionamiento
- **Acceso:** iniciar sesión, crear cuenta, recuperar contraseña, sesión persistente y cierre. También "Continuar sin cuenta".
- **Perfiles:** hasta 5. "Principal" no se puede borrar. Borrar un perfil elimina sus datos. El límite de 5 lo aplica solo la app, no las reglas.
- **Sin conexión:** se guarda primero en el TV y se envía al volver la red, al volver a la app o con "Sincronizar ahora".
- **Varios televisores:** los cambios ajenos se ven al abrir, volver a la app o sincronizar, no al instante. Por cada dato gana el último envío.
- **Continuar viendo:** se guardan ID, tipo, temporada, episodio, posición, duración y fecha. Desde 10 segundos; al llegar al 95 % sale de la fila. Historial: 100 registros.
- **Cerrar sesión** borra del TV los datos de la cuenta; los cambios sin enviar se pierden (la app avisa). Si Firebase invalida la sesión, se conservan para el siguiente acceso.
- **Progreso:** lo guarda el reproductor cada 10 s, al pausar, al terminar y al salir. Con los videos de prueba, ese progreso también se sube a tu cuenta.

### Por qué REST y no el SDK de Firebase
La documentación del SDK web indica que se basa en estándares web recientes y no declara compatibilidad con
televisores antiguos. La app usa las APIs REST oficiales (`src/services/firebase/`), sin dependencias nuevas.
A cambio no hay actualizaciones en tiempo real.

## Reproductor (Fase 5)
**La fuente de video está pendiente.** El reproductor usa solo videos públicos de prueba, que **no corresponden
al título elegido** (la pantalla lo avisa). No está conectado a ningún catálogo de enlaces.

| Video de prueba (Configuración) | Sirve para probar |
|---|---|
| Automático | Películas: Big Buck Bunny. Series: tráiler de Sintel (corto) |
| Big Buck Bunny (HLS) | HLS y saltos |
| Tráiler de Sintel (MP4) | Final, episodio siguiente y subtítulos (texto de prueba propio) |
| Muestra de Apple (HLS) | Selección de pistas, si el TV las expone |

Big Buck Bunny y Sintel: © Blender Foundation, CC BY 3.0. La muestra de Apple es solo para pruebas.
Estas direcciones dependen de terceros y pueden cambiar.

### Controles
| Tecla | Controles ocultos | Controles visibles |
|---|---|---|
| OK | Pausar o reanudar | Pulsar el botón enfocado (en la barra: pausar o reanudar) |
| Izquierda / Derecha | Saltar 10 s | Moverse; en la barra, saltar 10 s |
| REW / FF | Saltar 30 s | Saltar 30 s |
| BACK | Salir | En reproducción los oculta; en pausa sale |
| STOP | Salir | Salir |

- Los controles se ocultan a los 5 s de reproducción. Las pulsaciones seguidas de salto se acumulan.
- Reanuda desde la posición guardada. En series permite anterior y siguiente, incluso entre temporadas, sin ofrecer episodios con fecha futura.
- Con reproducción automática hay una cuenta de 10 s. CANCELAR o BACK la detienen; pasar a segundo plano también.
- AUDIO y SUBTÍTULOS aplican los idiomas preferidos del perfil cuando el video tiene esas pistas.

### HLS y pistas
- Si el equipo reproduce HLS por sí mismo, se usa el `<video>` nativo. Si no, se carga HLS.js
  (`scripts/copy-hls.mjs` lo copia a `public/vendor` antes de `dev` y `build`; licencia Apache 2.0 incluida).
- LG indica soporte **parcial** de varios audios y subtítulos en HLS. La app muestra solo las pistas que el motor expone:
  si ves "AUDIO: ÚNICO" o "SIN SUBTÍTULOS", el equipo no está ofreciendo otras. Hay que probarlo en cada TV.
- Los subtítulos externos WebVTT los dibuja la app (texto y tiempos, sin estilos). Si van por URL, el servidor debe permitir CORS.

### Cuando definas la fuente
Se implementa `PlaybackProvider` (`src/services/playback/types.ts`) y se cambia en `services/playback/index.ts`.
Recibe `contentId`, `tmdbId`, `type`, `season` y `episode`, y devuelve `url` (https), `format` (`mp4` o `hls`)
y `subtitles`. Usa únicamente videos que tengas permiso de reproducir. No admite páginas ni reproductores incrustados.

## Pantallas de la Fase 3
- **Películas, Series, Anime, Doramas, Novelas y Estrenos:** banner y filas. "Géneros y filtros" abre una rejilla.
- **Explorar:** orden (popularidad, fecha, calificación), género y año. Doramas añade país; Novelas, idioma.
- **Géneros:** accesos a películas y series por género.
- **Detalles:** ficha, tráiler, reparto y recomendaciones. Las series tienen temporadas y episodios.
- **Actor:** biografía y filmografía.
- **Buscar:** teclado propio (también admite teclado físico), filtros y hasta 6 búsquedas recientes guardadas en el TV.
- **REPRODUCIR** abre el reproductor (ver "Reproductor").

### Categorías aproximadas
Anime, doramas y novelas no son categorías de TMDb. Aventura, fantasía, romance e histórico usan palabras clave
que se buscan por nombre; si no existen o no hay títulos, la fila lo indica. En Series, TMDb junta "Acción y aventura".

### Tráilers en el televisor
YouTube exige saber qué página inserta el video y una app abierta desde `file://` no lo envía (error 153).
1. Publica `hosting/trailer.html` en un servidor HTTPS tuyo.
2. Pon su dirección en `VITE_TRAILER_PLAYER_URL` y vuelve a compilar.

Con `npm run dev` el tráiler se inserta directamente. No se ha probado en un TV: confirma sonido,
reproducción automática y que BACK cierre el tráiler.

## Control remoto
| Tecla | Acción |
|---|---|
| Flechas | Mover el foco. IZQUIERDA en la primera columna abre el menú; DERECHA lo cierra |
| OK | Seleccionar |
| BACK | Cierra diálogo → pantalla anterior → Inicio → menú → confirma salida |
| PLAY / PAUSE / STOP | Reproducir, pausar y salir del reproductor |

## Compatibilidad y estabilidad (Fase 6)
**Versiones:** el objetivo es webOS TV 4.x o posterior (4.x usa Chromium 53, según LG). webOS 3.x usa Chromium 38 y no está contemplado.

**Corrección importante:** las entregas anteriores podían quedar en negro en webOS 4.x. La compilación genera, para
`{...objeto}`, código que usa `Object.getOwnPropertyDescriptors` (no existe en Chromium 53). El script en línea de
`index.html` lo repone antes del bundle. **No lo quites ni lo muevas al código de la app.** Las revisiones anteriores
solo buscaban en `src/`, por eso no lo detectaron.

- **Errores:** si el bundle no arranca se muestra el motivo; un error al dibujar ofrece REINICIAR o SALIR.
- **Sin conexión:** aviso en pantalla según lo que informe el equipo; al volver la red se reintentan filas y pantallas con error.
- **Reproductor:** una espera de 30 s sin avanzar muestra REINTENTAR y libera el video.
- **Almacenamiento lleno:** se borra la caché de TMDb para guardar sesión, listas y progreso.
- **Rendimiento:** la interfaz no se dibuja detrás del video y los marcadores de carga lejanos no se animan.

La lista de comprobación para el televisor está en `docs/PRUEBAS_TV.md`.

## Archivos
```
package.json, tsconfig.json, vite.config.ts, index.html, .env.example, .gitignore, firebase.json
public/, hosting/trailer.html
docs/                             PRUEBAS_TV.md
scripts/                          copy-hls.mjs, generate_assets.py
firebase/                         database.rules.json, firestore.rules
src/                              main.tsx, vite-env.d.ts
src/app/                          App.tsx, Gate.module.css, Gate.tsx, Root.tsx, routes.ts, screens.ts
src/app/layout/                   MainLayout.module.css, MainLayout.tsx
src/components/Carousel/          Carousel.module.css, Carousel.tsx, ContentRow.tsx, StatusRow.module.css, StatusRow.tsx
src/components/CastRow/           CastRow.module.css, CastRow.tsx
src/components/ChipRow/           ChipRow.module.css, ChipRow.tsx
src/components/Dialog/            Dialog.module.css, Dialog.tsx, OptionsDialog.module.css, OptionsDialog.tsx, TrailerDialog.module.css, TrailerDialog.tsx
src/components/ErrorBoundary/     ErrorBoundary.tsx, ErrorScreen.module.css, ErrorScreen.tsx
src/components/Focusable/         ButtonRow.module.css, ButtonRow.tsx, Focusable.tsx
src/components/Grid/              Grid.module.css, gridBlocks.tsx
src/components/HeroBanner/        HeroBanner.module.css, HeroBanner.tsx
src/components/Keyboard/          KeyboardRow.module.css, KeyboardRow.tsx, TextField.module.css, TextField.tsx, TextKeyboard.tsx
src/components/Layout/            VerticalScroller.module.css, VerticalScroller.tsx, blocks.module.css, blocks.tsx
src/components/Loading/           Loading.module.css, Loading.tsx
src/components/MovieCard/         MovieCard.tsx, PosterCard.module.css, PosterCard.tsx
src/components/OfflineBanner/     OfflineBanner.module.css, OfflineBanner.tsx
src/components/SeriesCard/        SeriesCard.tsx
src/components/Sidebar/           Sidebar.module.css, Sidebar.tsx, icons.tsx
src/hooks/                        useAsync.ts, useDetails.ts, useFavorites.ts, useFocus.ts, useHome.ts, useOnline.ts, useRemoteControl.ts, useRow.ts, useUserData.ts
src/pages/Anime/                  AnimePage.tsx
src/pages/Auth/                   AuthPage.module.css, AuthPage.tsx
src/pages/Details/                DetailsMain.tsx, DetailsPage.module.css, DetailsPage.tsx, EpisodeRow.module.css, EpisodeRow.tsx
src/pages/Doramas/                DoramasPage.tsx
src/pages/Explore/                ExplorePage.tsx
src/pages/Favorites/              FavoritesPage.module.css, FavoritesPage.tsx
src/pages/Genres/                 GenresPage.module.css, GenresPage.tsx
src/pages/Home/                   HomePage.module.css, HomePage.tsx
src/pages/Movies/                 MoviesPage.tsx
src/pages/Novelas/                NovelasPage.tsx
src/pages/Person/                 PersonPage.module.css, PersonPage.tsx
src/pages/Player/                 PlayerPage.module.css, PlayerPage.tsx, PlayerSession.tsx, ProgressBar.tsx, episodes.ts, useSubtitles.ts, useVideoPlayback.ts
src/pages/Profiles/               ProfileTiles.tsx, ProfilesPage.module.css, ProfilesPage.tsx
src/pages/Releases/               ReleasesPage.tsx
src/pages/Search/                 SearchPage.module.css, SearchPage.tsx
src/pages/Section/                SectionPage.module.css, SectionPage.tsx
src/pages/Series/                 SeriesPage.tsx
src/pages/Settings/               SettingsPage.module.css, SettingsPage.tsx
src/services/                     trailer.ts
src/services/catalog/             CatalogRepository.ts, demoCatalog.ts, filters.ts, index.ts, tmdbCatalog.ts, tmdbSections.ts
src/services/firebase/            authService.ts, config.ts, database.ts, errors.ts, firestore.ts, http.ts, index.ts
src/services/playback/            index.ts, playbackService.ts, testVideos.ts, types.ts
src/services/player/              hlsLoader.ts, languages.ts, subtitles.ts, videoEngine.ts
src/services/tmdb/                apiTypes.ts, cache.ts, client.ts, config.ts, errors.ts, images.ts, index.ts, mappers.ts, requestQueue.ts, tmdbApi.ts, transport.ts
src/services/userdata/            index.ts, models.ts, profileService.ts, userDataStore.ts
src/services/webos/               keys.ts, lifecycle.ts
src/store/                        exploreFilters.ts, favorites.ts, focusEngine.ts, rowStore.ts, searchStore.ts, seasonSelection.ts, session.ts
src/styles/                       global.css
src/types/                        content.ts
src/utils/                        artwork.ts, classNames.ts, storage.ts, text.ts, time.ts
```
La carpeta `assets/` se crea en su fase.

## Reglas para las siguientes fases
- **CSS (webOS 4.x, Chromium 53):** sin `gap` en flex, sin Grid, sin `inset`, `aspect-ratio`, `clamp()` ni `min()`.
- **APIs JS:** Vite convierte sintaxis, pero no agrega funciones que falten (`Object.entries`, `padStart`, `Promise.finally`, `AbortController`). Evitarlas o añadir polyfills.
- **Foco:** cada fila usa `useFocusRow(scope, id, orden, cantidad, onSelect)` y sus elementos usan `<Focusable>`.
- **Catálogo:** la interfaz usa `CatalogRepository`; las pantallas de la Fase 3 pueden usar `tmdbApi`.
- **Claves:** las variables `VITE_*` quedan dentro del IPK. Para ocultar la clave de TMDb se necesita un backend intermedio.
- **TMDb:** exige atribución visible; si la app es comercial, revisar sus condiciones de uso comercial.
- **Datos del usuario:** la interfaz y el reproductor usan `userData`.
- **Video:** el reproductor solo pide enlaces a `playbackService`; no depende de TMDb.
- **4K:** la interfaz web es 1920x1080; la resolución del video depende de la fuente y del TV.

## Estado de verificación
Probado con compilación alternativa (esbuild con destino Chrome 53, React 19), tipos de React provisionales y
Chromium actual **simulando la falta** de funciones posteriores a Chromium 53. Eso no es un motor Chromium 53.
Incluye 2400 pulsaciones aleatorias en demostración y una referencia de rendimiento con CPU ralentizada, que no
equivale a un TV. TMDb, Firebase y HLS.js fueron sustitutos. Falta: `npm install`, `npm run build` con Vite y
React 18, y un TV real o simulador de webOS.
