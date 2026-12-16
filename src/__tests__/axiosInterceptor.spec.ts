import { describe, it, expect, vi, beforeEach } from "vitest";
import api from "../api/axios";
import { AxiosError } from 'axios';

describe("Axios API Client & Interceptors", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('keeps the new session when an old request returns 401', async () => {
    localStorage.setItem('token', 'old-token');
    await expect(api.get('/protected', { adapter: async config => {
      localStorage.setItem('token', 'new-token');
      throw new AxiosError('Unauthorized', 'ERR_BAD_REQUEST', config, undefined, {
        status: 401, statusText: 'Unauthorized', config, data: {}, headers: {},
      });
    } })).rejects.toThrow('Unauthorized');
    expect(localStorage.getItem('token')).toBe('new-token');
  });

  it.each([null, "fake-jwt-token-123"])("sets Bearer only for an active session (%s)", async token => {
    if (token) localStorage.setItem("token", token);
    const result = await api.get("/auth/me", { adapter: async config => ({
      status: 200, statusText: "OK", data: {}, config, headers: {},
    }) });
    expect(result.config.headers.Authorization).toBe(token ? "Bearer " + token : undefined);
  });

  it("removes token and dispatches auth:unauthorized event on 401 response", async () => {
    localStorage.setItem("token", "expired-token");
    localStorage.setItem("userId", "user-123");

    const dispatchEventSpy = vi.spyOn(window, "dispatchEvent");

    const interceptor = (api.interceptors.response as unknown as { handlers: { fulfilled: (config: { headers: Record<string, string> }) => Promise<{ headers: Record<string, string> }>; rejected: (error: unknown) => Promise<never> }[] }).handlers[0];
    const error = {
      response: { status: 401 },
      config: { headers: { Authorization: "Bearer expired-token" } },
    };

    await expect(interceptor.rejected(error)).rejects.toEqual(error);

    expect(localStorage.getItem("token")).toBeNull();
    expect(localStorage.getItem("userId")).toBeNull();
    expect(dispatchEventSpy).toHaveBeenCalled();
  });
});
