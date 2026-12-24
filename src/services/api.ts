import axios, { AxiosResponse } from "axios";
import {
  Bird,
  BirdListParams,
  PaginatedResponse,
  ClassifyResponse,
  SearchByDescriptionResponse,
} from "types/bird";
import { API_BASE_URL } from "settings";

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// ==================== Bird Endpoints ====================

export const birdApi = {

  list: (params?: BirdListParams): Promise<AxiosResponse<PaginatedResponse<Bird>|Bird[]>> =>
    apiClient.get("/birds/", { params }),

};

// ==================== Semantic Search Endpoints ====================

export const searchApi = {
  byDescription: (
    query: string,
    topK: number = 4,
    threshold: number = 0.45,
  ): Promise<AxiosResponse<SearchByDescriptionResponse>> =>
    apiClient.get("/search-by-description/", {
      params: { q: query, top_k: topK, threshold },
    }),
};

// ==================== Classify Endpoints ====================
// Sends raw audio bytes (no multipart). Extension goes as ?ext=flac.
export const classifyApi = {
  classify: (audioFile: File): Promise<AxiosResponse<ClassifyResponse>> => {
    const ext = audioFile.name.split(".").pop()?.toLowerCase() || "";
    return apiClient.post("/classify/", audioFile, {
      params: { ext },
      headers: { "Content-Type": "application/octet-stream" },
    });
  },
};

export default apiClient;
