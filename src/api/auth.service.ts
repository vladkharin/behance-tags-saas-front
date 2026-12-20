import { registrationEntry } from "../services/entry";
import { removeLocalStorage } from "../utils/browserStorage";
import { acquisition } from "../services/acquisition";
import api from "./axios";
import type {
  AuthCredentials,
  AuthResponse,
  RegisterResponse,
  RegisterCredentials,
  VerifyCodeCredentials,
  UserProfile,
} from "../types/auth.types";

// Only a pre-controller DTO rejection of attribution fields permits one retry.
// Business/auth/rate-limit/network errors must never resend a registration.
function rejectsOnlyAttribution(error: unknown): boolean {
  const response = (
    error as { response?: { status?: number; data?: { message?: unknown } } }
  )?.response;
  const messages = response?.data?.message;
  return (
    response?.status === 400 &&
    Array.isArray(messages) &&
    messages.length > 0 &&
    messages.every(
      (message: unknown) =>
        typeof message === "string" &&
        (/^property (?:acquisitionLandingPath|analyticsInternal) should not exist$/.test(
          message,
        ) ||
          /^acquisitionSource must be one of the following values:/.test(
            message,
          )),
    )
  );
}

export const authService = {
  async getProfile(): Promise<UserProfile> {
    const response = await api.get<UserProfile>("/auth/me");
    return response.data;
  },
  async register(data: RegisterCredentials): Promise<RegisterResponse> {
    try {
      const touch = acquisition();
      const response = await api.post<RegisterResponse>("/auth/register", {
        ...data,
        ...touch,
        ...registrationEntry(touch.visitorId),
      });
      return response.data;
    } catch (error) {
      if (!rejectsOnlyAttribution(error)) throw error;
      const response = await api.post<RegisterResponse>("/auth/register", data);
      return response.data;
    }
  },

  async login(data: AuthCredentials): Promise<AuthResponse> {
    const response = await api.post<AuthResponse>("/auth/login", data);
    return response.data;
  },

  async verifyCode(data: VerifyCodeCredentials): Promise<AuthResponse> {
    const response = await api.post<AuthResponse>("/auth/verify-code", data);
    return response.data;
  },

  async resendCode(
    email: string,
  ): Promise<{ success: boolean; message: string }> {
    const response = await api.post<{ success: boolean; message: string }>(
      "/auth/resend-code",
      { email },
    );
    return response.data;
  },

  async clearPendingProjectServer(draftId: string): Promise<{ cleared: boolean }> {
    const response = await api.delete<{ cleared: boolean }>("/auth/pending-project", { data: { draftId } });
    return response.data;
  },

  logout() {
    removeLocalStorage("token");
    removeLocalStorage("userId");
    removeLocalStorage("isAdmin");
    removeLocalStorage("userEmail");
    removeLocalStorage("userPlan");
  },
};
