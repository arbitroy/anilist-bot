// Matches your Spring Boot AnimeDTO
export interface AnimeDTO {
    id: number;
    romaji: string | null;
    english: string | null;
    native_: string | null;
    description: string | null;
    episodes: number | null;
    status: string | null;
    averageScore: number | null;
    popularity: number | null;
    coverImage: string | null;
    bannerImage: string | null;
    startDate: string | null;
    endDate: string | null;
    season: string | null;
    seasonYear: number | null;
    genres: string[];
    studios: string[];
    source: string | null;
    format: string | null;
    displayTitle: string;
}

// Matches your Spring Boot AnimeSearchResponse
export interface AnimeSearchResponse {
    pageInfo: number | null;
    media: AnimeDTO[];
    totalResults: number | null;
}

// News item from your news endpoints
export interface NewsItem {
    title: string;
    link?: string;
    url?: string;
    description?: string;
    pubDate?: string;
    createdUtc?: number;
    upvotes?: number;
    comments?: number;
    source: string;
    image?: string;
    author?: string;
}