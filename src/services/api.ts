import axios, { AxiosResponse } from "axios";
import {
  Bird,
  BirdListParams,
  PaginatedResponse,
  ClassifyResponse,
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
