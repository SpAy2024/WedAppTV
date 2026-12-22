/** Las fuentes usan códigos de dos o tres letras. */
const ALIASES: Record<string, string[]> = {
  es: ['es', 'spa'],
  en: ['en', 'eng'],
  pt: ['pt', 'por'],
  ko: ['ko', 'kor'],
  ja: ['ja', 'jpn'],
};

const NAMES: Record<string, string> = {
  es: 'Español', en: 'Inglés', pt: 'Portugués', ko: 'Coreano', ja: 'Japonés', fr: 'Francés',
};

const base = (code: string): string => code.toLowerCase().split('-')[0];

export function sameLanguage(preferred: string, code: string): boolean {
  return !!preferred && (ALIASES[preferred] ?? [preferred]).indexOf(base(code || '')) >= 0;
}

export function trackName(track: { label: string; language: string }, index: number): string {
  return track.label || NAMES[base(track.language || '')] || track.language || `Pista ${index + 1}`;
}
