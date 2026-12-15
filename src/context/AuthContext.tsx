import React, { useState, useEffect, useCallback, useRef } from "react";
import type { AuthCredentials, AuthResponse, UserProfile, RegisterResponse, VerifyCodeCredentials } from "../types/auth.types";
import { authService } from "../api/auth.service";
import api from "../api/axios";
import { CaseOwner, useCaseOwner } from "./caseOwner";
import { AuthContext } from "./AuthContextInstance";
import {
  beginPendingProjectObservation,
  bindPendingProject,
  clearPendingProject,
  clearPendingProjectOnAccountChange,
  clearObservedPendingProjects,
  observeAccountPendingProject,
  readPendingProject,
} from "../services/pendingProject";
import { readLocalStorage, writeLocalStorage, removeLocalStorage } from "../utils/browserStorage";
import { getNetworkMessage } from "../utils/networkError";
import { normalizeLanguage } from "../utils/language";
import { useTranslation } from "react-i18next";

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { t, i18n } = useTranslation();
  const english = normalizeLanguage(i18n?.language) === "en";
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return !!readLocalStorage("token");
  });

  const [user, setUser] = useState<string | null>(() => {
    return readLocalStorage("userId");
  });

  // A stored token can be rechecked, but a stored role must never grant access.
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingProfile, setCheckingProfile] = useState(isAuthenticated);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const { scope, confirm, signedOut, recheck, unverified } = useCaseOwner(isAuthenticated);
  const activeSession = useRef({ user, authenticated: isAuthenticated });
  const authGeneration = useRef(0);
  // Page cache restores can retry the identical session without hiding the workspace.
  const confirmedToken = useRef<string | null>(null);
  const profileGeneration = useRef(0);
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
    clearObservedPendingProjects();
    activeSession.current = { user: null, authenticated: false };
    confirmedToken.current = null;
    signedOut();
    authService.logout();
    removeLocalStorage("userId");
    removeLocalStorage("token");
    removeLocalStorage("isAdmin");
    removeLocalStorage("userEmail");
    removeLocalStorage("userPlan");
    setUser(null);
    setProfile(null);
    setCheckingProfile(false);
    setProfileError(null);
    setIsAdmin(false);
    setIsAuthenticated(false);
    setIsLoading(false);
  }, [signedOut]);

  // Проверка профиля и прав администратора на бэкенде
  const verifyProfile = useCallback(async () => {
    const generation = authGeneration.current;
    const profileRequest = ++profileGeneration.current;
    const token = readLocalStorage("token");
    if (!mounted.current || !token) return;
    const current = () => mounted.current && generation === authGeneration.current
      && profileRequest === profileGeneration.current && readLocalStorage("token") === token;
    setCheckingProfile(true);

    try {
      const pendingObservation = beginPendingProjectObservation();
      const res = await api.get<UserProfile>("/auth/me");
      if (!current()) return;
      setProfileError(null);
      if (res.data.id) {
        confirmedToken.current = token;
        confirm(res.data.id);
        observeAccountPendingProject(res.data.id, res.data.isEmailVerified === true ? res.data.pendingProject : null, pendingObservation);
      }
      if (!res.data.id) { confirmedToken.current = null; unverified(); }
      setProfile(res.data);
      if (res.data.id) {
        clearPendingProjectOnAccountChange(res.data.id);
        activeSession.current = { user: res.data.id, authenticated: true };
        setUser(res.data.id);
        writeLocalStorage("userId", res.data.id);
      }
      const adminStatus = res.data.isAdmin === true;
      setIsAdmin(adminStatus);
      writeLocalStorage("isAdmin", String(adminStatus));
      if (res.data.plan) {
        writeLocalStorage("userPlan", res.data.plan);
      }
      if (res.data.email) {
        writeLocalStorage("userEmail", res.data.email);
      }
    } catch (error) {
      // The 401 interceptor owns logout. Never discard a session on a timeout.
      if (current()) { unverified(); setProfileError(getNetworkMessage(error)); }
    } finally {
      if (current()) setCheckingProfile(false);
    }
  }, [confirm, unverified]);

  useEffect(() => {
    // Login, OTP and cross-tab changes already check their own token once.
    if (activeSession.current.authenticated) {
      clearPendingProjectOnAccountChange(activeSession.current.user);
      void verifyProfile();
    }
  }, [verifyProfile]);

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
    const syncAccount = () => {
      const token = readLocalStorage("token");
      const nextUser = token ? readLocalStorage("userId") : null;
      if (token && token === confirmedToken.current && nextUser === activeSession.current.user) {
        void verifyProfile();
        return;
      }
      confirmedToken.current = null;
      ++authGeneration.current;
      clearPendingProjectOnAccountChange(nextUser);
      clearObservedPendingProjects();
      if (token) recheck(nextUser);
      else signedOut();
      activeSession.current = { user: nextUser, authenticated: !!token };
      setIsAuthenticated(!!token);
      setUser(nextUser);
      setIsAdmin(false);
      setProfile(null);
      setCheckingProfile(!!token);
      setProfileError(null);
      setIsLoading(false);
      if (token) void verifyProfile();
    };
    const storage = (event: StorageEvent) => {
      if (event.key === null || event.key === "token" || event.key === "userId") syncAccount();
    };
    const restore = (event: PageTransitionEvent) => {
      if (event.persisted) syncAccount();
    };
    window.addEventListener("storage", storage);
    window.addEventListener("pageshow", restore);
    return () => {
      window.removeEventListener("storage", storage);
      window.removeEventListener("pageshow", restore);
    };
  }, [verifyProfile, recheck, signedOut]);

  const handleAuthResponse = (res: AuthResponse) => {
    const fetchedUserId = res.user;
    const token = res.access_token;

    if (!fetchedUserId || !token) throw new Error("Некорректный ответ авторизации");
    // Keep authentication fail-closed when storage cannot persist credentials.
    // Only claim the pending project after both credentials are actually saved.
    if (!writeLocalStorage("userId", fetchedUserId) || !writeLocalStorage("token", token)) {
      logout();
      throw new Error(t("auth.storageUnavailable"));
    }
    // Only this successful authentication response can claim an unbound draft.
    // Existing tokens, profile refreshes and cross-tab account changes cannot.
    clearObservedPendingProjects();
    bindPendingProject(fetchedUserId);
    confirmedToken.current = token;
    confirm(fetchedUserId, true);
    activeSession.current = { user: fetchedUserId, authenticated: true };
    removeLocalStorage("userEmail");
    removeLocalStorage("userPlan");
    setProfile(null);
    setProfileError(null);

    if (fetchedUserId) {
      setUser(fetchedUserId);
    }

    if (token) {
      setIsAuthenticated(true);
    }

    setIsAdmin(false);
    removeLocalStorage("isAdmin");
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
      const draft = readPendingProject();
      const { email, password, name } = data;
      const res = await authService.register({
        email,
        ...(password !== undefined ? { password } : {}),
        ...(name !== undefined ? { name } : {}),
        ...(draft?.accountId === null ? { pendingProject: { url: draft.url } } : {}),
      });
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
        isLoading: isLoading || checkingProfile,
        login,
        register,
        verifyCode,
        resendCode,
        logout,
      }}
    >
      {isAuthenticated && profileError && (
        <div role="alert" className="flex flex-wrap items-center justify-center gap-3 bg-amber-50 px-4 py-3 text-center text-sm text-amber-950 dark:bg-amber-950 dark:text-amber-100">
          <span>{english ? "Couldn't load your profile." : "Не удалось загрузить профиль."} {profileError}</span>
          <button type="button" className="font-bold underline underline-offset-4 disabled:opacity-60"
            disabled={checkingProfile} onClick={() => void verifyProfile()}>
            {checkingProfile ? t("auth.loading") : english ? "Retry loading profile" : "Загрузить профиль ещё раз"}
          </button>
        </div>
      )}
      {scope.suspended && (
        <div role="status" className="p-6 text-center dark:text-white">
          {english ? "Checking your account…" : "Проверяем аккаунт…"}
        </div>
      )}
      <CaseOwner.Provider value={scope}>{children}</CaseOwner.Provider>
    </AuthContext.Provider>
  );
};
