import axios, { AxiosInstance } from 'axios';
import { AnimeDTO, AnimeSearchResponse, NewsItem } from '../types/api';

class AniListApiClient {
    private client: AxiosInstance;

    constructor(baseUrl: string) {
        this.client = axios.create({
            baseURL: baseUrl,
            timeout: 15000,
            headers: { 'Content-Type': 'application/json' },
        });

        // Log errors in dev
        this.client.interceptors.response.use(
            (res) => res,
            (err) => {
                console.error(`[API Error] ${err.config?.url}: ${err.message}`);
                return Promise.reject(err);
            }
        );
    }

    async searchAnime(query: string, page = 1): Promise<AnimeSearchResponse> {
        const res = await this.client.get<AnimeSearchResponse>('/anime/search', {
            params: { query, page },
        });
        return res.data;
    }

    async getAnimeById(id: number): Promise<AnimeDTO> {
        const res = await this.client.get<AnimeDTO>(`/anime/${id}`);
        return res.data;
    }

    async getTrendingAnime(page = 1): Promise<AnimeSearchResponse> {
        const res = await this.client.get<AnimeSearchResponse>('/anime/trending', {
            params: { page },
        });
        return res.data;
    }

    async getAiringAnime(page = 1): Promise<AnimeSearchResponse> {
        const res = await this.client.get<AnimeSearchResponse>('/anime/airing', {
            params: { page },
        });
        return res.data;
    }

    async getANNNews(): Promise<NewsItem[]> {
        const res = await this.client.get<NewsItem[]>('/anime/news/ann');
        return res.data;
    }

    async getRedditNews(): Promise<NewsItem[]> {
        const res = await this.client.get<NewsItem[]>('/anime/news/reddit');
        return res.data;
    }

    async getCombinedNews(): Promise<NewsItem[]> {
        const res = await this.client.get<NewsItem[]>('/anime/news/combined');
        return res.data;
    }
}

// Singleton instance
export const api = new AniListApiClient(
    process.env.API_BASE_URL ?? 'http://localhost:8080/api'
);