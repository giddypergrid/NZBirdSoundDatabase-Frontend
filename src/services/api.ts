import axios, { AxiosResponse } from "axios";
import {
  Bird,
  BirdListParams,
  PaginatedResponse,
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

export default apiClient;
