import React, { useState, useEffect, useCallback } from "react";
import type { AuthCredentials, AuthResponse, UserProfile, RegisterResponse, VerifyCodeCredentials } from "../types/auth.types";
import { authService } from "../api/auth.service";
import api from "../api/axios";
import { AuthContext } from "./AuthContextInstance";

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return typeof localStorage !== "undefined" && !!localStorage.getItem("token");
  });

  const [user, setUser] = useState<string | null>(() => {
    return typeof localStorage !== "undefined" ? localStorage.getItem("userId") : null;
  });

  const [isAdmin, setIsAdmin] = useState<boolean>(() => {
    return typeof localStorage !== "undefined" && localStorage.getItem("isAdmin") === "true";
  });

  const [isLoading, setIsLoading] = useState<boolean>(false);

  const logout = useCallback(() => {
    authService.logout();
    localStorage.removeItem("userId");
    localStorage.removeItem("token");
    localStorage.removeItem("isAdmin");
    localStorage.removeItem("userEmail");
    localStorage.removeItem("userPlan");
    setUser(null);
    setProfile(null);
    setIsAdmin(false);
    setIsAuthenticated(false);
  }, []);

  // Проверка профиля и прав администратора на бэкенде
  const verifyProfile = useCallback(async () => {
    const token = localStorage.getItem("token");
    if (!token) return;

    try {
      const res = await api.get<UserProfile>("/auth/me");
      if (localStorage.getItem("token") !== token) return;
      setProfile(res.data);
      if (res.data.id) {
        setUser(res.data.id);
        localStorage.setItem("userId", res.data.id);
      }
      const adminStatus = !!res.data.isAdmin;
      setIsAdmin(adminStatus);
      localStorage.setItem("isAdmin", String(adminStatus));
      if (res.data.plan) {
        localStorage.setItem("userPlan", res.data.plan);
      }
      if (res.data.email) {
        localStorage.setItem("userEmail", res.data.email);
      }
    } catch {
      // Игнорируем ошибки фоновой проверки
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      // Refresh the persisted session on mount.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      void verifyProfile();
    }
  }, [isAuthenticated, verifyProfile]);

  // Слушаем событие разлогина из axios interceptor (401)
  useEffect(() => {
    const handleUnauthorized = () => {
      logout();
    };

    window.addEventListener("auth:unauthorized", handleUnauthorized);
    return () => {
      window.removeEventListener("auth:unauthorized", handleUnauthorized);
    };
  }, [logout]);

  useEffect(() => {
    const syncAccount = (event: StorageEvent) => {
      if (event.key !== null && event.key !== "token" && event.key !== "userId") return;
      const token = localStorage.getItem("token");
      setIsAuthenticated(!!token);
      setUser(token ? localStorage.getItem("userId") : null);
      setIsAdmin(false);
      setProfile(null);
      if (token) void verifyProfile();
    };
    window.addEventListener("storage", syncAccount);
    return () => window.removeEventListener("storage", syncAccount);
  }, [verifyProfile]);

  const handleAuthResponse = (res: AuthResponse) => {
    const fetchedUserId = res.user;
    const token = res.access_token;
    const adminStatus = !!res.isAdmin;

    if (!fetchedUserId || !token) throw new Error("Некорректный ответ авторизации");
    localStorage.removeItem("userEmail");
    localStorage.removeItem("userPlan");
    setProfile(null);

    if (fetchedUserId) {
      localStorage.setItem("userId", fetchedUserId);
      setUser(fetchedUserId);
    }

    if (token) {
      localStorage.setItem("token", token);
      setIsAuthenticated(true);
    }

    setIsAdmin(adminStatus);
    localStorage.setItem("isAdmin", String(adminStatus));
  };

  const login = async (data: AuthCredentials) => {
    setIsLoading(true);
    try {
      const res = await authService.login(data);
      handleAuthResponse(res);
      await verifyProfile();
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (data: AuthCredentials): Promise<RegisterResponse> => {
    setIsLoading(true);
    try {
      const res = await authService.register(data);
      if (res.access_token) {
        handleAuthResponse(res as AuthResponse);
        await verifyProfile();
      }
      return res;
    } finally {
      setIsLoading(false);
    }
  };

  const verifyCode = async (data: VerifyCodeCredentials) => {
    setIsLoading(true);
    try {
      const res = await authService.verifyCode(data);
      handleAuthResponse(res);
      await verifyProfile();
    } finally {
      setIsLoading(false);
    }
  };

  const resendCode = async (email: string) => {
    return await authService.resendCode(email);
  };

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated,
        user,
        profile,
        isAdmin,
        isLoading,
        login,
        register,
        verifyCode,
        resendCode,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

