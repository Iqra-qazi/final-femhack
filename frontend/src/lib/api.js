import axios from "axios";

export const AUTH_TOKEN_KEY = "sahulat_token";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(AUTH_TOKEN_KEY);
  if (token) {
    config.headers = config.headers ?? {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const requestUrl = error?.config?.url ?? "";
    const isPublicAuthRequest = /\/api\/auth\/(?:login|register)\/?$/.test(requestUrl);
    const isCurrentUserRequest = /\/api\/auth\/me\/?$/.test(requestUrl);

    if (error?.response?.status === 401) {
      localStorage.removeItem(AUTH_TOKEN_KEY);
      window.dispatchEvent(new Event("sahulat:auth-expired"));
      if (!isPublicAuthRequest && !isCurrentUserRequest && window.location.pathname !== "/login") {
        window.location.assign("/login");
      }
    }

    return Promise.reject(error);
  }
);

export default api;
