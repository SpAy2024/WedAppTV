/** Formas de respuesta de TMDb (solo los campos que se usan). */
export interface ApiPage<T> {
  page: number;
  total_pages: number;
  total_results: number;
  results: T[];
}

export interface ApiMedia {
  id: number;
  media_type?: string;
  original_language?: string;
  title?: string;
  name?: string;
  original_title?: string;
  original_name?: string;
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  release_date?: string;
  first_air_date?: string;
  genre_ids?: number[];
  vote_average?: number;
}

export interface ApiGenre {
  id: number;
  name: string;
}

export interface ApiCast {
  id: number;
  name: string;
  profile_path?: string | null;
  character?: string;
  /** Solo en aggregate_credits (series). */
  roles?: Array<{ character: string }>;
}

export interface ApiCrew {
  id: number;
  name: string;
  job?: string;
}

export interface ApiVideo {
  key: string;
  name: string;
  site: string;
  type: string;
  official?: boolean;
  iso_639_1?: string;
}

export interface ApiImage {
  file_path: string;
  iso_639_1?: string | null;
}

export interface ApiDetails extends ApiMedia {
  genres?: ApiGenre[];
  runtime?: number | null;
  episode_run_time?: number[];
  created_by?: Array<{ id: number; name: string }>;
  seasons?: ApiSeasonSummary[];
  credits?: { cast: ApiCast[]; crew: ApiCrew[] };
  aggregate_credits?: { cast: ApiCast[] };
  videos?: { results: ApiVideo[] };
  recommendations?: ApiPage<ApiMedia>;
  images?: { posters: ApiImage[]; backdrops: ApiImage[] };
  release_dates?: { results: Array<{ iso_3166_1: string; release_dates: Array<{ certification: string }> }> };
  content_ratings?: { results: Array<{ iso_3166_1: string; rating: string }> };
}

export interface ApiSeasonSummary {
  id: number;
  season_number: number;
  name: string;
  episode_count?: number;
  poster_path?: string | null;
}

export interface ApiEpisode {
  id: number;
  season_number: number;
  episode_number: number;
  name: string;
  overview?: string;
  still_path?: string | null;
  runtime?: number | null;
  air_date?: string | null;
}

export interface ApiSeason {
  season_number: number;
  name: string;
  episodes?: ApiEpisode[];
}

export interface ApiPerson {
  id: number;
  name: string;
  biography?: string;
  profile_path?: string | null;
  combined_credits?: { cast: ApiMedia[] };
}

export interface ApiConfiguration {
  images: {
    secure_base_url: string;
    poster_sizes: string[];
    backdrop_sizes: string[];
    still_sizes: string[];
    profile_sizes: string[];
  };
}
