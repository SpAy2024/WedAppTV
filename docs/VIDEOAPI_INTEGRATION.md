# Integración VideoAPI en SPAY TV

## Configuración

En el archivo `.env` local:

```env
VITE_VIDEOAPI_BASE_URL=https://videoapi.la
VITE_VIDEOAPI_API_PROXY=/videoapi
```

La consulta `exists` se hace contra `/videoapi/...` en el mismo origen de SPAY TV.
En desarrollo, Vite reenvía esa ruta a `https://videoapi.la` para evitar CORS.
**En producción**, Vite ya no está ejecutándose: el hosting o backend debe configurar
un reverse proxy equivalente que reenvíe `/videoapi/*` a `https://videoapi.la/*`
quitando el prefijo `/videoapi`. No basta con subir una compilación estática para
tener ese proxy automáticamente.

No se necesita una clave privada en el frontend. Esta variable solo define el host público del reproductor.

## Flujo de reproducción

1. SPAY TV toma el `tmdbId` del contenido seleccionado.
2. Para películas consulta `GET /api/v1/public/exists/movie/{tmdb}`.
3. Para episodios consulta `GET /api/v1/public/exists/{tv|anime|novel}/{tmdb}/{season}/{episode}`.
4. Si la respuesta contiene `exists: true` y una ruta `/e/...`, se carga esa ruta en un iframe.
5. Se envían `autoplay=1`, `subtitles=1`, `quality_selector=1` y, si existe progreso local, `start_at={segundos}`.

El iframe usa `allow="autoplay; fullscreen; encrypted-media; picture-in-picture"`,
`allowfullscreen` y `referrerpolicy="origin"`.

## Clasificación de episodios

- Películas: `movie`.
- Series normales: `tv`.
- Series TMDb con género Animation (16) e idioma original japonés (`ja`): `anime`.
- Series TMDb con género Soap (10766): `novel`.

La clasificación anime/novela se deriva de los metadatos de TMDb. Si un título está clasificado incorrectamente en TMDb, puede necesitarse una clasificación manual en el catálogo.

## Limitaciones

- VideoAPI sirve un reproductor iframe, no un archivo HLS/MP4. Por eso el iframe no se conecta al motor HLS interno de SPAY TV.
- La documentación pública compartida no permite `postMessage` ni comunicación del player. SPAY TV puede enviar `start_at` para reanudar, pero no puede leer el tiempo actual del iframe para guardar automáticamente el progreso durante la reproducción.
- El parámetro `auto_next=1` se solicita cuando hay un siguiente episodio; el comportamiento final depende del reproductor VideoAPI.
- El dominio/origen de SPAY TV debe estar autorizado en el panel de VideoAPI. La validación de origen se realiza en el servidor.
- La comprobación `exists` confirma que existe una ruta de embed; no garantiza que todos los proveedores de video externos estén disponibles en ese momento.

## Verificación

En desarrollo local, comprueba el proxy con:

```text
http://localhost:5173/videoapi/api/v1/public/exists/movie/550
http://localhost:5173/videoapi/api/v1/public/exists/series/1399/1/1
```

Estas rutas deben responder desde el mismo origen. En producción deben existir las
mismas rutas en el servidor/hosting mediante reverse proxy.

La aplicación muestra un mensaje de no disponibilidad si `exists` es falso o si la consulta falla.
