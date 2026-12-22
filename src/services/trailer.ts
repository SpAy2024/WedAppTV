/**
 * YouTube exige saber qué página lo inserta (cabecera Referer). Una app abierta
 * desde file:// no la envía, así que en el TV conviene publicar
 * hosting/trailer.html en HTTPS y configurar VITE_TRAILER_PLAYER_URL.
 */
export function trailerUrl(key: string, playerUrl: string, protocol: string): string | null {
  if (!/^[\w-]{6,20}$/.test(key)) return null;
  if (/^https:\/\//.test(playerUrl)) {
    return `${playerUrl}${playerUrl.indexOf('?') < 0 ? '?' : '&'}v=${key}`;
  }
  if (protocol === 'http:' || protocol === 'https:') {
    return `https://www.youtube-nocookie.com/embed/${key}?autoplay=1&controls=0&rel=0&playsinline=1`;
  }
  return null;
}
