import React, { useState, useEffect, useCallback, useRef } from "react";
import type { AuthCredentials, AuthResponse, UserProfile, RegisterResponse, VerifyCodeCredentials } from "../types/auth.types";
import { authService } from "../api/auth.service";
import api from "../api/axios";
import { AuthContext } from "./AuthContextInstance";
import { bindPendingProject, clearPendingProject, clearPendingProjectOnAccountChange } from "../services/pendingProject";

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
  const activeSession = useRef({ user, authenticated: isAuthenticated });
  const authGeneration = useRef(0);
  const mounted = useRef(false);
  const invalidateAuth = useCallback(() => { ++authGeneration.current; }, []);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; invalidateAuth(); };
  }, [invalidateAuth]);

  const assertActiveAuth = (generation: number) => {
    if (!mounted.current || generation !== authGeneration.current) throw new DOMException("Authentication attempt was superseded", "AbortError");
  };

  const logout = useCallback(() => {
    if (!mounted.current) return;
    ++authGeneration.current;
    // The 401 interceptor removes persisted credentials before it notifies us.
    // Preserve a guest's link after a failed login, but clear an active account's.
    if (activeSession.current.authenticated || activeSession.current.user) clearPendingProject();
    else clearPendingProjectOnAccountChange(null);
    activeSession.current = { user: null, authenticated: false };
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
    setIsLoading(false);
  }, []);

  // Проверка профиля и прав администратора на бэкенде
  const verifyProfile = useCallback(async () => {
    const generation = authGeneration.current;
    const token = localStorage.getItem("token");
    if (!mounted.current || !token) return;

    try {
      const res = await api.get<UserProfile>("/auth/me");
      if (!mounted.current || generation !== authGeneration.current || localStorage.getItem("token") !== token) return;
      setProfile(res.data);
      if (res.data.id) {
        clearPendingProjectOnAccountChange(res.data.id);
        activeSession.current = { user: res.data.id, authenticated: true };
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
      clearPendingProjectOnAccountChange(activeSession.current.user);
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
      const nextUser = token ? localStorage.getItem("userId") : null;
      ++authGeneration.current;
      clearPendingProjectOnAccountChange(nextUser);
      activeSession.current = { user: nextUser, authenticated: !!token };
      setIsAuthenticated(!!token);
      setUser(nextUser);
      setIsAdmin(false);
      setProfile(null);
      setIsLoading(false);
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
    // Only this successful authentication response can claim an unbound draft.
    // Existing tokens, profile refreshes and cross-tab account changes cannot.
    bindPendingProject(fetchedUserId);
    activeSession.current = { user: fetchedUserId, authenticated: true };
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
    const generation = ++authGeneration.current;
    assertActiveAuth(generation);
    setIsLoading(true);
    try {
      const res = await authService.login(data);
      assertActiveAuth(generation);
      handleAuthResponse(res);
      await verifyProfile();
      assertActiveAuth(generation);
    } finally {
      if (mounted.current && generation === authGeneration.current) setIsLoading(false);
    }
  };

  const register = async (data: AuthCredentials): Promise<RegisterResponse> => {
    const generation = ++authGeneration.current;
    assertActiveAuth(generation);
    setIsLoading(true);
    try {
      const res = await authService.register(data);
      assertActiveAuth(generation);
      if (res.access_token) {
        handleAuthResponse(res as AuthResponse);
        await verifyProfile();
        assertActiveAuth(generation);
      }
      return res;
    } finally {
      if (mounted.current && generation === authGeneration.current) setIsLoading(false);
    }
  };

  const verifyCode = async (data: VerifyCodeCredentials) => {
    const generation = ++authGeneration.current;
    assertActiveAuth(generation);
    setIsLoading(true);
    try {
      const res = await authService.verifyCode(data);
      assertActiveAuth(generation);
      handleAuthResponse(res);
      await verifyProfile();
      assertActiveAuth(generation);
    } finally {
      if (mounted.current && generation === authGeneration.current) setIsLoading(false);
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

