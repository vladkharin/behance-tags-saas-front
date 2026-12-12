export interface AuthCredentials {
  email: string;
  password?: string;
  name?: string;
}

export interface VerifyCodeCredentials {
  email: string;
  code: string;
}

export interface RegisterCredentials extends AuthCredentials {
  pendingProject?: { url: string };
}

export interface ServerPendingProject {
  url: string;
  draftId: string;
  expiresAt: string;
}

export interface RegisterResponse {
  requiresVerification?: boolean;
  email?: string;
  message?: string;
  access_token?: string;
  user?: string;
  isAdmin?: boolean;
}

export interface AuthResponse {
  access_token: string;
  user: string;
  isAdmin?: boolean;
}

export interface UserProfile {
  id: string;
  email: string;
  name?: string | null;
  plan?: string;
  planExpiresAt?: string | null;
  tagBalance?: number;
  isAdmin?: boolean;
  isEmailVerified?: boolean;
  pendingProject?: ServerPendingProject | null;
}
