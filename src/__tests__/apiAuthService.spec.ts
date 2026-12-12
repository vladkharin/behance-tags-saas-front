import { describe, it, expect, vi, beforeEach } from "vitest";
import { authService } from "../api/auth.service";
import api from "../api/axios";

vi.mock("../api/axios", () => ({
  default: {
    post: vi.fn(),
    delete: vi.fn(),
  },
}));

describe("Frontend authService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it("register calls /auth/register with credentials", async () => {
    const mockData = {
      requiresVerification: true,
      email: "test@example.com",
      message: "Code sent",
    };
    vi.mocked(api.post).mockResolvedValueOnce({ data: mockData });

    const res = await authService.register({
      email: "test@example.com",
      password: "Password123",
    });

    expect(api.post).toHaveBeenCalledWith("/auth/register", {
      email: "test@example.com",
      password: "Password123",
      visitorId: expect.any(String),
      acquisitionSource: "direct",
      acquisitionLandingPath: "/",
      analyticsInternal: false,
    });
    expect(res).toEqual(mockData);
  });

  it("sends only the dedicated URL draft field with registration and no client generation metadata", async () => {
    vi.mocked(api.post).mockResolvedValueOnce({ data: { requiresVerification: true } });
    const pendingProject = { url: "https://www.behance.net/gallery/123456/Case" };
    await authService.register({ email: "test@example.com", password: "Password123", pendingProject });
    expect(vi.mocked(api.post).mock.calls[0][1]).toMatchObject({ pendingProject });
    expect(JSON.stringify(vi.mocked(api.post).mock.calls[0][1])).not.toMatch(/draftId|expiresAt|createdAt/);
  });

  it("clears only the captured server generation without a caller-controlled owner", async () => {
    vi.mocked(api.delete).mockResolvedValueOnce({ data: { cleared: false } });
    await expect(authService.clearPendingProjectServer("server-generation")).resolves.toEqual({ cleared: false });
    expect(api.delete).toHaveBeenCalledWith("/auth/pending-project", { data: { draftId: "server-generation" } });
  });

  it("login calls /auth/login with credentials", async () => {
    const mockData = { access_token: "jwt_123", user: "u_1", isAdmin: false };
    vi.mocked(api.post).mockResolvedValueOnce({ data: mockData });

    const res = await authService.login({
      email: "test@example.com",
      password: "Password123",
    });

    expect(api.post).toHaveBeenCalledWith("/auth/login", {
      email: "test@example.com",
      password: "Password123",
    });
    expect(res).toEqual(mockData);
  });

  it("verifyCode calls /auth/verify-code with credentials", async () => {
    const mockData = { access_token: "jwt_123", user: "u_1", isAdmin: false };
    vi.mocked(api.post).mockResolvedValueOnce({ data: mockData });

    const res = await authService.verifyCode({
      email: "test@example.com",
      code: "123456",
    });

    expect(api.post).toHaveBeenCalledWith("/auth/verify-code", {
      email: "test@example.com",
      code: "123456",
    });
    expect(res).toEqual(mockData);
  });

  it("resendCode calls /auth/resend-code with email", async () => {
    const mockData = { success: true, message: "Code resent" };
    vi.mocked(api.post).mockResolvedValueOnce({ data: mockData });

    const res = await authService.resendCode("test@example.com");

    expect(api.post).toHaveBeenCalledWith("/auth/resend-code", {
      email: "test@example.com",
    });
    expect(res).toEqual(mockData);
  });

  it("logout removes token, userId, and isAdmin from localStorage", () => {
    localStorage.setItem("token", "sample_token");
    localStorage.setItem("userId", "user_123");
    localStorage.setItem("isAdmin", "true");

    authService.logout();

    expect(localStorage.getItem("token")).toBeNull();
    expect(localStorage.getItem("userId")).toBeNull();
    expect(localStorage.getItem("isAdmin")).toBeNull();
  });
});

describe("Registration during a backend-first rollout", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });
  it("retries exactly once without analytics when an old DTO rejects only attribution", async () => {
    vi.mocked(api.post)
      .mockRejectedValueOnce({
        response: {
          status: 400,
          data: {
            message: [
              "property acquisitionLandingPath should not exist",
              "property analyticsInternal should not exist",
              "acquisitionSource must be one of the following values: direct, google, yandex, referral",
            ],
          },
        },
      })
      .mockResolvedValueOnce({ data: { requiresVerification: true } });
    const credentials = {
      email: "fixture@example.test",
      password: "fixture-password",
    };
    await expect(authService.register(credentials)).resolves.toEqual({
      requiresVerification: true,
    });
    expect(api.post).toHaveBeenCalledTimes(2);
    expect(vi.mocked(api.post).mock.calls[0][1]).toHaveProperty("visitorId");
    expect(api.post).toHaveBeenNthCalledWith(2, "/auth/register", credentials);
  });
  it("preserves the dedicated draft during attribution-only compatibility retry", async () => {
    vi.mocked(api.post).mockRejectedValueOnce({ response: { status: 400, data: { message: ["property analyticsInternal should not exist"] } } }).mockResolvedValueOnce({ data: { requiresVerification: true } });
    const data = { email: "fixture@example.test", password: "fixture-password", pendingProject: { url: "https://www.behance.net/gallery/123456/Case" } };
    await authService.register(data);
    expect(api.post).toHaveBeenNthCalledWith(2, "/auth/register", data);
  });
  it.each([
    {
      response: {
        status: 400,
        data: {
          message: [
            "property analyticsInternal should not exist",
            "email must be an email",
          ],
        },
      },
    },
    { response: { status: 400, data: { message: "Invalid credentials" } } },
    { response: { status: 400, data: { message: [] } } },
    {
      response: {
        status: 409,
        data: { message: ["property analyticsInternal should not exist"] },
      },
    },
    {
      response: {
        status: 429,
        data: { message: ["property analyticsInternal should not exist"] },
      },
    },
    new Error("network unavailable"),
  ])(
    "never retries unrelated, mixed, rate-limit or network failures: %j",
    async (error) => {
      vi.mocked(api.post).mockRejectedValueOnce(error);
      await expect(
        authService.register({
          email: "fixture@example.test",
          password: "fixture-password",
        }),
      ).rejects.toEqual(error);
      expect(api.post).toHaveBeenCalledTimes(1);
    },
  );
});
