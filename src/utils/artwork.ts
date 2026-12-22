/** Fondo generado cuando no hay imagen (compatible con Chromium 53). */
export function artwork(hue: number, angle = 160): string {
  return `linear-gradient(${angle}deg, hsl(${hue}, 55%, 38%) 0%, hsl(${(hue + 40) % 360}, 45%, 16%) 55%, #0a0a0c 100%)`;
}
