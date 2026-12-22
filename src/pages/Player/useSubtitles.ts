import { useEffect, useState } from 'react';
import type { ExternalSubtitle } from '../../services/playback/types';
import { parseVtt, textAt, type Cue } from '../../services/player/subtitles';

function download(url: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('GET', url);
    xhr.timeout = 12000;
    xhr.onload = () => (xhr.status === 200 ? resolve(xhr.responseText) : reject(new Error('subtitle')));
    xhr.onerror = xhr.ontimeout = () => reject(new Error('subtitle'));
    xhr.send();
  });
}

/**
 * Subtítulos externos dibujados por la app: se ven igual en todos los
 * televisores y no exigen CORS en el video.
 */
export function useSubtitles(subtitle: ExternalSubtitle | null, time: number) {
  const [cues, setCues] = useState<Cue[]>([]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    setCues([]);
    setFailed(false);
    if (!subtitle) return;
    const text = subtitle.content !== undefined ? Promise.resolve(subtitle.content) : download(subtitle.url ?? '');
    text.then(
      (value) => alive && setCues(parseVtt(value)),
      () => alive && setFailed(true),
    );
    return () => {
      alive = false;
    };
  }, [subtitle]);

  return { text: cues.length ? textAt(cues, time) : '', failed };
}
