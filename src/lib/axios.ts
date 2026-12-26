import axios from 'axios';
import type { AxiosError, InternalAxiosRequestConfig } from 'axios';
import type { AuthTokens } from '../modules/auth';

export const BASE_URL = import.meta.env.VITE_API_URL || 'https://ruby-backend.runasp.net';

/**
 * Normalizes media/image URLs returned from the API.
 * If the path is relative (e.g. "/uploads/products/..."), prefixes it with the API base URL.
 */
export const getApiMediaUrl = (urlPath?: string | null): string | null => {
  if (!urlPath) return null;
  if (urlPath.startsWith('http://') || urlPath.startsWith('https://')) {
    return urlPath;
  }
  const cleanBase = BASE_URL.replace(/\/+$/, '');
  const cleanPath = urlPath.startsWith('/') ? urlPath : `/${urlPath}`;
  return `${cleanBase}${cleanPath}`;
};

export const apiClient = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    'Accept-Language': 'ar',
  },
  timeout: 60000,
});

export const getStoredTokens = (): AuthTokens | null => {
  try {
    const raw = localStorage.getItem('ruby_auth_tokens');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const setStoredTokens = (tokens: AuthTokens | null) => {
  if (tokens) {
    localStorage.setItem('ruby_auth_tokens', JSON.stringify(tokens));
  } else {
    localStorage.removeItem('ruby_auth_tokens');
  }
};

/**
 * Force logout and redirect user to login screen when refresh token fails or is missing.
 */
export const redirectToLogin = () => {
  setStoredTokens(null);
  if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
    window.location.replace('/login');
  }
};

apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const tokens = getStoredTokens();
    if (tokens?.accessToken && config.headers) {
      config.headers.Authorization = `Bearer ${tokens.accessToken}`;
    }

    // When sending FormData, delete Content-Type so Axios/browser sets multipart/form-data with the correct boundary
    if (config.data instanceof FormData && config.headers) {
      delete config.headers['Content-Type'];
    }

    return config;
  },
  (error) => Promise.reject(error)
);

let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value?: unknown) => void;
  reject: (reason?: unknown) => void;
}> = [];

const processQueue = (error: unknown, token: string | null = null) => {
  failedQueue.forEach((promise) => {
    if (error) {
      promise.reject(error);
    } else {
      promise.resolve(token);
    }
  });
  failedQueue = [];
};

const MAX_TRANSIENT_RETRIES = 2;

const isTransientNetworkError = (error: AxiosError): boolean => {
  if (axios.isCancel(error) || error.code === 'ERR_CANCELED') {
    return false;
  }
  const status = error.response?.status;
  if (!error.response) {
    return true;
  }
  return status === 502 || status === 503 || status === 504;
};

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as
      | (InternalAxiosRequestConfig & { _retry?: boolean; _networkRetryCount?: number })
      | undefined;

    if (!originalRequest) {
      return Promise.reject(error);
    }

    // Automatically retry safe GET requests on transient network drops / IIS cold-start timeouts
    const method = originalRequest.method?.toLowerCase();
    const retryCount = originalRequest._networkRetryCount ?? 0;
    if (
      method === 'get' &&
      isTransientNetworkError(error) &&
      retryCount < MAX_TRANSIENT_RETRIES
    ) {
      originalRequest._networkRetryCount = retryCount + 1;
      const delayMs = retryCount === 0 ? 700 : 1500;
      await new Promise((resolve) => setTimeout(resolve, delayMs));
      return apiClient(originalRequest);
    }

    if (error.response?.status === 401 && !originalRequest._retry) {
      // Don't intercept 401 for login/refresh requests themselves
      const reqUrl = originalRequest.url || '';
      if (reqUrl.includes('/api/auth/login') || reqUrl.includes('/api/auth/refresh')) {
        return Promise.reject(error);
      }

      const tokens = getStoredTokens();

      if (!tokens?.refreshToken) {
        redirectToLogin();
        return Promise.reject(error);
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            if (originalRequest.headers && token) {
              originalRequest.headers.Authorization = `Bearer ${token}`;
            }
            return apiClient(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const response = await axios.post<AuthTokens>(
          `${BASE_URL}/api/auth/refresh`,
          { refreshToken: tokens.refreshToken },
          { headers: { 'Content-Type': 'application/json' }, timeout: 30000 }
        );

        const newTokens = response.data;
        setStoredTokens(newTokens);

        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${newTokens.accessToken}`;
        }

        processQueue(null, newTokens.accessToken);
        return apiClient(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        // Only force logout when the refresh token is actually rejected by the server (400/401/403),
        // not when a temporary network glitch interrupts the refresh call.
        const refreshStatus = (refreshError as AxiosError)?.response?.status;
        if (refreshStatus === 400 || refreshStatus === 401 || refreshStatus === 403) {
          redirectToLogin();
        }
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);
