export interface Cue {
  /** Segundos. */
  start: number;
  end: number;
  text: string;
}

const TIMING = /^\s*(?:(\d+):)?(\d{1,2}):(\d{2})[.,](\d{3})\s*-->\s*(?:(\d+):)?(\d{1,2}):(\d{2})[.,](\d{3})/;

const seconds = (h: string | undefined, m: string, s: string, ms: string): number =>
  Number(h || 0) * 3600 + Number(m) * 60 + Number(s) + Number(ms) / 1000;

const ENTITIES: Record<string, string> = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&nbsp;': ' ' };

/** WebVTT básico: tiempos y texto. Ignora estilos y posiciones. */
export function parseVtt(source: string): Cue[] {
  const cues: Cue[] = [];
  source
    .replace(/\r\n?/g, '\n')
    .split(/\n{2,}/)
    .forEach((block) => {
      const lines = block.split('\n');
      for (let i = 0; i < lines.length; i++) {
        const match = TIMING.exec(lines[i]);
        if (!match) continue;
        const text = lines
          .slice(i + 1)
          .join('\n')
          .replace(/<[^>]*>/g, '')
          .replace(/&(amp|lt|gt|nbsp);/g, (entity) => ENTITIES[entity])
          .trim();
        if (text) {
          cues.push({
            start: seconds(match[1], match[2], match[3], match[4]),
            end: seconds(match[5], match[6], match[7], match[8]),
            text,
          });
        }
        break;
      }
    });
  return cues;
}

export function textAt(cues: Cue[], time: number): string {
  return cues
    .filter((c) => time >= c.start && time < c.end)
    .map((c) => c.text)
    .join('\n');
}
