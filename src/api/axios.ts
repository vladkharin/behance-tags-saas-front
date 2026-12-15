import { readLocalStorage, removeLocalStorage } from "../utils/browserStorage";
import axios from "axios";
import { beginRequest, finishRequest, requestTimeout } from "../services/networkMetrics";

const getBaseUrl = () => {
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL;
  }
  if (
    typeof window !== "undefined" &&
    window.location.hostname !== "localhost" &&
    window.location.hostname !== "127.0.0.1"
  ) {
    return "https://behance-api.domcraft.digital";
  }
  return "http://localhost:3000";
};

// Создаем инстанс с динамическим базовым URL
const api = axios.create({
  baseURL: getBaseUrl(),
  headers: {
    "Content-Type": "application/json",
  },
});

// Перехватчик запросов: автоматически добавляем JWT-токен
api.interceptors.request.use(
  (config) => {
    if (!config.timeout) config.timeout = requestTimeout(config);
    beginRequest(config);
    const token = readLocalStorage("token");
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

// Перехватчик ответов: при 401 сбрасываем авторизацию
api.interceptors.response.use(
  (response) => {
    finishRequest(response.config, response.status);
    return response;
  },
  (error) => {
    finishRequest(error?.config, error?.response?.status, error?.code);
    const failedToken = error.config?.headers?.Authorization;
    const currentToken = readLocalStorage("token");
    // A late guest request must not log out a newer authenticated session.
    const belongsToCurrentSession = failedToken
      ? failedToken === `Bearer ${currentToken}`
      : !currentToken;
    if (error.response && error.response.status === 401 && belongsToCurrentSession) {
      removeLocalStorage("token");
      removeLocalStorage("userId");
      removeLocalStorage("userEmail");
      removeLocalStorage("userPlan");
      removeLocalStorage("isAdmin");
      window.dispatchEvent(new CustomEvent("auth:unauthorized"));
    }
    return Promise.reject(error);
  },
);

export default api;
