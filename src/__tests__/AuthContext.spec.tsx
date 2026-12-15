import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, act, fireEvent, waitFor } from "@testing-library/react";
import React from "react";
import { AuthProvider } from "../context/AuthContext";
import { useAuth } from "../hooks/useAuth";
import api from "../api/axios";
import { authService } from "../api/auth.service";

vi.mock("../api/auth.service", () => ({
  authService: {
    logout: vi.fn(),
    login: vi.fn(),
  },
}));

vi.mock("../api/axios", () => ({
  default: {
    get: vi.fn().mockResolvedValue({
      data: {
        userId: "user-123",
        email: "test@example.com",
        plan: "PRO_STREAM",
        isAdmin: true,
      },
    }),
  },
}));

const TestConsumer: React.FC = () => {
  const { isAuthenticated, user, isAdmin, login, logout } = useAuth();
  return (
    <div>
      <span data-testid="auth-status">{isAuthenticated ? "logged-in" : "guest"}</span>
      <span data-testid="user-id">{user || "none"}</span>
      <span data-testid="admin-status">{isAdmin ? "admin" : "regular"}</span>
      <button onClick={logout}>Log out</button>
      <button onClick={() => void login({ email: "fixture@example.com", password: "example" })}>Log in</button>
    </div>
  );
};

describe("AuthContext & useAuth", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it("initializes as unauthenticated when localStorage is empty", () => {
    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>
    );

    expect(screen.getByTestId("auth-status").textContent).toBe("guest");
    expect(screen.getByTestId("user-id").textContent).toBe("none");
    expect(screen.getByTestId("admin-status").textContent).toBe("regular");
  });

  it("initializes as authenticated when token exists and fetches user profile", async () => {
    localStorage.setItem("token", "valid-jwt");
    localStorage.setItem("userId", "user-123");
    localStorage.setItem("isAdmin", "true");

    await act(async () => {
      render(
        <AuthProvider>
          <TestConsumer />
        </AuthProvider>
      );
    });

    expect(screen.getByTestId("auth-status").textContent).toBe("logged-in");
    expect(screen.getByTestId("user-id").textContent).toBe("user-123");
    expect(screen.getByTestId("admin-status").textContent).toBe("admin");
  });

  it("clears storage and sets unauthenticated on logout", async () => {
    localStorage.setItem("token", "valid-jwt");
    localStorage.setItem("userId", "user-123");

    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>
    );

    const logoutBtn = screen.getByText("Log out");
    act(() => {
      logoutBtn.click();
    });

    expect(screen.getByTestId("auth-status").textContent).toBe("guest");
    expect(localStorage.getItem("token")).toBeNull();
    expect(localStorage.getItem("userId")).toBeNull();
  });

  it("keeps the session on timeout but grants no cached role until the manual profile check succeeds", async () => {
    localStorage.setItem("token", "valid-jwt");
    localStorage.setItem("userId", "user-123");
    localStorage.setItem("isAdmin", "true");
    vi.mocked(api.get).mockRejectedValueOnce({ code: "ECONNABORTED" });
    render(<AuthProvider><TestConsumer /></AuthProvider>);
    expect(await screen.findByRole("alert")).toHaveTextContent("Сервер не ответил вовремя");
    expect(screen.getByTestId("auth-status")).toHaveTextContent("logged-in");
    expect(screen.getByTestId("admin-status")).toHaveTextContent("regular");
    expect(localStorage.getItem("token")).toBe("valid-jwt");
    expect(api.get).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Загрузить профиль ещё раз" }));
    await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
    expect(api.get).toHaveBeenCalledTimes(2);
    expect(api.get).toHaveBeenLastCalledWith("/auth/me");
    expect(screen.getByTestId("admin-status")).toHaveTextContent("admin");
    expect(authService.login).not.toHaveBeenCalled();
    expect(authService.logout).not.toHaveBeenCalled();
  });

  it("does not automatically repeat login or profile requests on a temporary API error", async () => {
    vi.mocked(authService.login).mockResolvedValueOnce({ user: "user-123", access_token: "new-jwt" });
    vi.mocked(api.get).mockRejectedValueOnce({ response: { status: 503 } });
    render(<AuthProvider><TestConsumer /></AuthProvider>);
    fireEvent.click(screen.getByRole("button", { name: "Log in" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("временно недоступен");
    expect(localStorage.getItem("token")).toBe("new-jwt");
    expect(api.get).toHaveBeenCalledTimes(1);
    expect(authService.login).toHaveBeenCalledTimes(1);
    act(() => { window.dispatchEvent(new CustomEvent("auth:unauthorized")); });
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByTestId("auth-status")).toHaveTextContent("guest");
    expect(localStorage.getItem("token")).toBeNull();
  });

  it("ignores a late profile failure after changing accounts", async () => {
    localStorage.setItem("token", "old-jwt");
    let rejectOld!: (reason: unknown) => void;
    vi.mocked(api.get).mockImplementationOnce(() => new Promise((_resolve, reject) => { rejectOld = reject; }));
    render(<AuthProvider><TestConsumer /></AuthProvider>);
    await act(async () => {
      localStorage.setItem("token", "new-jwt");
      localStorage.setItem("userId", "user-123");
      window.dispatchEvent(new StorageEvent("storage", { key: "token" }));
    });
    await act(async () => rejectOld({ code: "ERR_NETWORK" }));
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByTestId("admin-status")).toHaveTextContent("admin");
    expect(localStorage.getItem("token")).toBe("new-jwt");
  });
});
