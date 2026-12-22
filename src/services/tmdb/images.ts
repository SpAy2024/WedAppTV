import type { ApiConfiguration } from './apiTypes';
import type { TmdbClient } from './client';

export type ImageKind = 'poster' | 'backdrop' | 'still' | 'profile';

/** Anchos objetivo para una interfaz de 1920x1080. */
const TARGET_WIDTH: Record<ImageKind, number> = { poster: 342, backdrop: 1280, still: 300, profile: 185 };

const DAY_MS = 24 * 60 * 60 * 1000;

export function pickSize(sizes: string[], target: number): string {
  const widths = sizes
    .filter((s) => /^w\d+$/.test(s))
    .map((s) => Number(s.slice(1)))
    .sort((a, b) => a - b);
  if (!widths.length) return `w${target}`;
  return `w${widths.find((w) => w >= target) ?? widths[widths.length - 1]}`;
}

export class ImageResolver {
  private baseUrl: string;
  private sizes: Record<ImageKind, string>;
  private loading: Promise<void> | null = null;

  constructor(private readonly client: TmdbClient, fallbackBaseUrl: string) {
    this.baseUrl = fallbackBaseUrl;
    this.sizes = { poster: 'w342', backdrop: 'w1280', still: 'w300', profile: 'w185' };
  }

  /** Si /configuration falla se usan los valores de respaldo; no bloquea la app. */
  load(): Promise<void> {
    if (!this.loading) {
      this.loading = this.client
        .get<ApiConfiguration>('/configuration', {}, { ttlMs: DAY_MS, persist: true })
        .then(({ images }) => {
          this.baseUrl = images.secure_base_url;
          this.sizes = {
            poster: pickSize(images.poster_sizes, TARGET_WIDTH.poster),
            backdrop: pickSize(images.backdrop_sizes, TARGET_WIDTH.backdrop),
            still: pickSize(images.still_sizes, TARGET_WIDTH.still),
            profile: pickSize(images.profile_sizes, TARGET_WIDTH.profile),
          };
        })
        .catch(() => {
          this.loading = null;
        });
    }
    return this.loading;
  }

  url(path: string | null | undefined, kind: ImageKind): string | undefined {
    return path ? `${this.baseUrl}${this.sizes[kind]}${path}` : undefined;
  }
}
