import axios, { AxiosError, InternalAxiosRequestConfig, AxiosResponse } from "axios";
import { handleMockRequest } from "./mockAdapter";

// ======= Memory Storage for Access Token =======
let accessToken: string | null = null;

export const setAccessToken = (token: string | null) => {
  accessToken = token;
};

export const getAccessToken = () => accessToken;

// ======= Mock Mode Controller =======
let mockModeEnabled = true;

/**
 * Check if mock mode is active.
 * Default is TRUE in mobile development to allow smooth UI work when backend is unreachable.
 */
export const isMockModeEnabled = (): boolean => {
  return mockModeEnabled;
};

export const setMockMode = (enabled: boolean) => {
  mockModeEnabled = enabled;
};

// ======= Token Refresh Logic =======
let isRefreshing = false;
let refreshSubscribers: ((token: string) => void)[] = [];

const subscribeTokenRefresh = (cb: (token: string) => void) => {
  refreshSubscribers.push(cb);
};

const onRefreshed = (token: string) => {
  refreshSubscribers.forEach((cb) => cb(token));
  refreshSubscribers = [];
};

// ======= Secure Storage for Refresh Token (Mobile Keychain/Keystore) =======
export type RefreshTokenHandler = {
  get: () => Promise<string | null>;
  set: (token: string) => Promise<void>;
  clear: () => Promise<void>;
};

let refreshTokenHandler: RefreshTokenHandler = {
  get: async () => null,
  set: async () => {},
  clear: async () => {},
};

export const setRefreshTokenHandler = (handler: RefreshTokenHandler) => {
  refreshTokenHandler = handler;
};

export const getRefreshToken = () => refreshTokenHandler.get();
export const setRefreshToken = (token: string) => refreshTokenHandler.set(token);
export const clearRefreshToken = () => refreshTokenHandler.clear();

// ======= Base URL & Axios Instance =======
const API_BASE_URL =
  (typeof process !== "undefined" && process.env?.EXPO_PUBLIC_API_URL) ||
  "https://eatzy-be.hoanduong.net";

export const http = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
    "X-Client-Platform": "mobile",
  },
});

// Request Interceptor: Attach Token & Handle Mock Adapter
http.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }

    // If Mock Mode is enabled, route through Mock Adapter
    if (isMockModeEnabled() && config.url) {
      config.adapter = async (cfg) => {
        let parsedData = cfg.data;
        if (typeof cfg.data === "string") {
          try {
            parsedData = JSON.parse(cfg.data);
          } catch {
            parsedData = cfg.data;
          }
        }
        const mockResult = await handleMockRequest(cfg.url || "", cfg.method || "GET", parsedData, cfg.params);

        const response: AxiosResponse = {
          data: mockResult,
          status: 200,
          statusText: "OK",
          headers: {},
          config: cfg,
        };
        return response;
      };
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Handle 401, Refresh Token & Mock Fallback
http.interceptors.response.use(
  (response) => {
    return response.data ?? response;
  },
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    // If network failed (backend is down / unreachable), attempt seamless fallback to mock data
    if (error.code === "ERR_NETWORK" || !error.response || (error.response.status >= 500 && error.response.status <= 504)) {
      if (originalRequest?.url) {
        console.warn(`[Eatzy Mock Fallback] Backend unreachable at ${originalRequest.url}. Serving mock data.`);
        let parsedData = originalRequest.data;
        if (typeof originalRequest.data === "string") {
          try {
            parsedData = JSON.parse(originalRequest.data);
          } catch {
            parsedData = originalRequest.data;
          }
        }
        const mockData = await handleMockRequest(originalRequest.url, originalRequest.method, parsedData, originalRequest.params);
        return mockData;
      }
    }

    // If 401 Unauthorized and we haven't retried yet
    if (error.response?.status === 401 && !originalRequest._retry) {
      // Prevent infinite loops if the refresh endpoint itself fails
      if (originalRequest.url?.includes("/auth/refresh")) {
        return Promise.reject(error);
      }

      if (isRefreshing) {
        return new Promise((resolve) => {
          subscribeTokenRefresh((token) => {
            if (originalRequest.headers) {
              originalRequest.headers.Authorization = `Bearer ${token}`;
            }
            resolve(http(originalRequest));
          });
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const currentRt = await refreshTokenHandler.get();
        // In mobile, pass refresh token in payload and headers
        const refreshResponse = await axios.post(
          `${API_BASE_URL}/api/v1/auth/refresh`,
          { refreshToken: currentRt },
          {
            headers: {
              "Content-Type": "application/json",
              "X-Client-Platform": "mobile",
              ...(currentRt ? { Authorization: `Bearer ${currentRt}` } : {}),
            },
          }
        );

        const resData: any = refreshResponse?.data;
        const newAccessToken = resData?.access_token || resData?.data?.access_token;
        const newRefreshToken = resData?.refresh_token || resData?.data?.refresh_token;

        if (newAccessToken) {
          setAccessToken(newAccessToken);
          if (newRefreshToken) {
            await refreshTokenHandler.set(newRefreshToken);
          }
          isRefreshing = false;
          onRefreshed(newAccessToken);

          if (originalRequest.headers) {
            originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
          }
          return http(originalRequest);
        } else {
          isRefreshing = false;
          setAccessToken(null);
          await refreshTokenHandler.clear();
          return Promise.reject(error);
        }
      } catch (refreshError) {
        isRefreshing = false;
        setAccessToken(null);
        await refreshTokenHandler.clear();
        refreshSubscribers = [];
        return Promise.reject(refreshError);
      }
    }

    // Return specific error data if available
    if (error?.response?.data) {
      return Promise.reject(error.response.data);
    }
    return Promise.reject(error);
  }
);