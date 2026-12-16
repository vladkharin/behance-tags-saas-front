import { readLocalStorage, removeLocalStorage } from "../utils/browserStorage";
import axios, { AxiosError } from "axios";
import { beginRequest, finishRequest, requestTimeout } from "../services/networkMetrics";

// Production is pinned to the page origin, even for bundles built with the
// legacy VITE_API_URL. Dev, preview builds and SSR keep their configured host.
const site = typeof window !== "undefined" ? window.location : undefined;
const production = site?.hostname === "beranked.domcraft.digital";
const baseURL = production
  ? site.origin + "/api"
  : import.meta.env.VITE_API_URL || (site && !["localhost", "127.0.0.1", "[::1]"].includes(site.hostname)
    ? "https://behance-api.domcraft.digital" : "http://localhost:3000");

const api = axios.create({
  baseURL,
  allowAbsoluteUrls: false,
  // XHR follows redirects automatically, including 307/308 with a POST body.
  // Fetch defaults to same-origin, matching the document connection pool.
  // The site proxy strips Cookie and Set-Cookie. Only the bearer authenticates.
  ...(production && {
    adapter: "fetch",
    withXSRFToken: false,
    fetchOptions: {
      mode: "same-origin", redirect: "error", cache: "no-store", referrerPolicy: "origin",
    },
  }),
  headers: {
    "Content-Type": "application/json",
    "User-Agent": false, // Keep the browser's own user agent in the fetch adapter.
  },
});

// Перехватчик запросов: автоматически добавляем JWT-токен
api.interceptors.request.use(
  (config) => {
    const path = config.url ?? "";
    if (config.baseURL !== baseURL || !path.startsWith("/") || path.startsWith("//") ||
        /[\\\r\n\t]/.test(path) ||
        (production && (site.protocol !== "https:" || !new URL(baseURL + path).pathname.startsWith("/api/")))) {
      throw new AxiosError("Invalid API destination", AxiosError.ERR_INVALID_URL);
    }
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
    // A misrouted HTML page must not be accepted as a successful API result.
    if (/^text\/html\b/i.test(String(response.headers["content-type"] ?? ""))) {
      finishRequest(response.config, undefined, AxiosError.ERR_NETWORK);
      throw new AxiosError("Unexpected HTML instead of API data", AxiosError.ERR_NETWORK, response.config);
    }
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
