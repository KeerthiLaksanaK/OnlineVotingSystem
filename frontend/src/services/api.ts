import axios, { type InternalAxiosRequestConfig } from 'axios';

type RetryConfig = InternalAxiosRequestConfig & { _retry?: boolean };

const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
});

let accessToken: string | null = null;
let refreshPromise: Promise<string> | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

export function getAccessToken() {
  return accessToken;
}

async function doRefresh(): Promise<string> {
  const { data } = await axios.post<{ accessToken: string }>(
    '/api/auth/refresh',
    {},
    { withCredentials: true }
  );
  const t = data.accessToken;
  setAccessToken(t);
  return t;
}

api.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

api.interceptors.response.use(
  (r) => r,
  async (err) => {
    const original = err.config as RetryConfig | undefined;
    if (!original || original._retry) return Promise.reject(err);
    if (err.response?.status === 401 && !original.url?.includes('/auth/login')) {
      original._retry = true;
      try {
        if (!refreshPromise) refreshPromise = doRefresh();
        const newToken = await refreshPromise;
        refreshPromise = null;
        original.headers.Authorization = `Bearer ${newToken}`;
        return api(original);
      } catch {
        refreshPromise = null;
        setAccessToken(null);
        return Promise.reject(err);
      }
    }
    return Promise.reject(err);
  }
);

export default api;
