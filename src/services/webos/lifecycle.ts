/** Suspensión y reanudación: webOS lo notifica con el evento estándar visibilitychange. */
export function onVisibilityChange(listener: (visible: boolean) => void): () => void {
  const handler = () => listener(!document.hidden);
  document.addEventListener('visibilitychange', handler);
  return () => document.removeEventListener('visibilitychange', handler);
}

/** Cierre desde un diálogo de salida propio. En un navegador de PC puede no hacer nada. */
export function exitApp(): void {
  window.close();
}
