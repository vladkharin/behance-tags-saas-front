import type { ServerPendingProject, UserProfile } from "../types/auth.types";
import { readLocalStorage } from "../utils/browserStorage";
import { isBehanceProjectUrl } from "../utils/behanceUrl";

const STORAGE_KEY = "beranked:pending-project:v1";
const TTL = 24 * 60 * 60 * 1000;
const MAX_URL = 2048;
const MAX_RECORD = 4096;

export interface PendingProject {
  readonly url: string;
  readonly createdAt: number;
  readonly expiresAt: number;
  readonly accountId: string | null;
  /** Per-save compare token, not an authentication secret or analytics ID. */
  readonly draftId: string;
}
interface StoredProject extends PendingProject {
  version: 1;
}
let memory: StoredProject | null = null;
// A failed write/erase must not let an older readable storage value win over
// this document's newer intent or tombstone.
let memoryOnly = false;
let sequence = 0;
const browser = () => typeof window !== "undefined";
const validAccountId = (value: unknown): value is string =>
  typeof value === "string" && /^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(value);
const validDraftId = (value: unknown): value is string =>
  typeof value === "string" &&
  value.length <= 128 &&
  /^[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*$/.test(value);

export function normalizeBehanceProjectUrl(value: string): string | null {
  if (
    typeof value !== "string" ||
    value.length > MAX_URL ||
    // Reject raw control characters before WHATWG URL parsing can remove them.
    // eslint-disable-next-line no-control-regex
    /[\u0000-\u001f\u007f\\]/.test(value) ||
    !isBehanceProjectUrl(value)
  )
    return null;
  try {
    const parsed = new URL(value.trim());
    // Keep the entire validated pathname: a bare project ID is not a substitute
    // for the original public project link.
    const url = `https://www.behance.net${parsed.pathname}`;
    return url.length <= MAX_URL && isBehanceProjectUrl(url) ? url : null;
  } catch {
    return null;
  }
}

function validRecord(value: unknown): value is StoredProject {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const item = value as Partial<StoredProject>;
  const allowed = [
    "version",
    "url",
    "createdAt",
    "expiresAt",
    "accountId",
    "draftId",
  ];
  const now = Date.now();
  return (
    Object.keys(value).length === allowed.length &&
    Object.keys(value).every((key) => allowed.includes(key)) &&
    item.version === 1 &&
    validDraftId(item.draftId) &&
    typeof item.url === "string" &&
    normalizeBehanceProjectUrl(item.url) === item.url &&
    typeof item.createdAt === "number" &&
    Number.isSafeInteger(item.createdAt) &&
    item.createdAt >= 0 &&
    item.createdAt <= now &&
    typeof item.expiresAt === "number" &&
    Number.isSafeInteger(item.expiresAt) &&
    item.expiresAt === item.createdAt + TTL &&
    item.expiresAt > now &&
    (item.accountId === null || validAccountId(item.accountId))
  );
}

function erase(): void {
  memory = null;
  memoryOnly = true;
  if (!browser()) return;
  try {
    const area = window.sessionStorage;
    try {
      area.removeItem(STORAGE_KEY);
      if (area.getItem(STORAGE_KEY) === null) {
        memoryOnly = false;
        return;
      }
    } catch {
      /* Try a replacement even if removal was denied. */
    }
    // Some environments deny removal but still permit a replacement. A null
    // tombstone contains no URL and also survives a reload in that case.
    try {
      area.setItem(STORAGE_KEY, "null");
      if (area.getItem(STORAGE_KEY) === "null") memoryOnly = false;
    } catch {
      /* Memory tombstone remains authoritative. */
    }
  } catch {
    /* Browser denied access; never resurrect its stale value in this SPA. */
  }
}
function readRecord(): StoredProject | null {
  if (!browser()) return null;
  if (memoryOnly) {
    if (validRecord(memory)) return memory;
    erase();
    return null;
  }
  let raw: string | null;
  try {
    raw = window.sessionStorage.getItem(STORAGE_KEY);
  } catch {
    memoryOnly = true;
    if (validRecord(memory)) return memory;
    erase();
    return null;
  }
  if (raw === null) {
    memory = null;
    return null;
  }
  let value: unknown;
  try {
    value = raw.length <= MAX_RECORD ? JSON.parse(raw) : null;
  } catch {
    value = null;
  }
  if (!validRecord(value)) {
    erase();
    return null;
  }
  memory = value;
  return value;
}
function persist(value: StoredProject): boolean {
  memory = value;
  memoryOnly = true;
  try {
    const area = window.sessionStorage;
    const serialized = JSON.stringify(value);
    area.setItem(STORAGE_KEY, serialized);
    if (area.getItem(STORAGE_KEY) !== serialized) return false;
    memoryOnly = false;
    return true;
  } catch {
    return false;
  }
}
function nextDraftId(previous?: string): string {
  let entropy = "";
  try {
    entropy = window.crypto.randomUUID();
  } catch {
    /* Compare token only: secure randomness is not an access boundary. */
  }
  if (!/^[A-Za-z0-9_-]{1,80}$/.test(entropy))
    entropy = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2) || "fallback"}`;
  let id = `${entropy}.${(++sequence).toString(36)}`;
  if (id === previous) id += `.${(++sequence).toString(36)}`;
  return id;
}

export function savePendingProject(value: string): {
  saved: boolean;
  persisted: boolean;
} {
  const url = normalizeBehanceProjectUrl(value);
  if (!browser() || !url) return { saved: false, persisted: false };
  const previous = readRecord();
  const now = Date.now();
  const draft: StoredProject = {
    version: 1,
    url,
    createdAt: now,
    expiresAt: now + TTL,
    accountId: null,
    draftId: nextDraftId(previous?.draftId),
  };
  return { saved: true, persisted: persist(draft) };
}
export function readPendingProject(): PendingProject | null {
  const record = readRecord();
  if (!record) return null;
  return {
    url: record.url,
    createdAt: record.createdAt,
    expiresAt: record.expiresAt,
    accountId: record.accountId,
    draftId: record.draftId,
  };
}
export function isPendingProjectPersisted(): boolean {
  return readRecord() !== null && !memoryOnly;
}
export function bindPendingProject(accountId: string): void {
  if (!browser()) return;
  const record = readRecord();
  if (!record) return;
  if (
    !validAccountId(accountId) ||
    (record.accountId !== null && record.accountId !== accountId)
  ) {
    erase();
    return;
  }
  // The intent, generation and expiry remain unchanged across verification.
  if (record.accountId === null || memoryOnly)
    persist({ ...record, accountId });
}
export function getPendingProjectForAccount(accountId: string): string | null {
  if (!validAccountId(accountId)) return null;
  const record = readRecord();
  return record?.accountId === accountId ? record.url : null;
}
export function clearPendingProject(): void {
  if (browser()) erase();
}
export function clearPendingProjectOnAccountChange(
  nextAccountId: string | null,
): void {
  const record = readRecord();
  if (!record) return;
  if (nextAccountId === null) {
    if (record.accountId !== null) erase();
    return;
  }
  if (
    !validAccountId(nextAccountId) ||
    record.accountId === null ||
    record.accountId !== nextAccountId
  )
    erase();
}
export function clearPendingProjectIfMatches(
  url: string,
  accountId: string,
  expectedDraftId: string | undefined,
): boolean {
  if (!validAccountId(accountId) || !validDraftId(expectedDraftId))
    return false;
  const normalized = normalizeBehanceProjectUrl(url);
  if (!normalized) return false;
  const record = readRecord();
  if (
    !record ||
    record.url !== normalized ||
    record.accountId !== accountId ||
    record.draftId !== expectedDraftId
  )
    return false;
  erase();
  return true;
}

/** A view of the current intent. Local and server generations are independent. */
export interface AccountPendingProject extends PendingProject {
  readonly localDraftId?: string;
  readonly serverDraftId?: string;
}

interface ObservedServerProject {
  url: string;
  draftId: string;
  expiresAt: number;
}
const observedServerProjects = new Map<string, ObservedServerProject>();
let observationRequest = 0;
let observationVersion = 0;
let sessionEpoch = 0;

/** Share ordering between AuthContext profile loads and a failed-CAS refresh. */
export function beginPendingProjectObservation(): number {
  return ++observationRequest;
}
// Ignore a stale in-flight profile response after its generation was resolved.
const resolvedServerProjects = new Set<string>();
const serverKey = (accountId: string, draftId: string) => `${accountId}:${draftId}`;

/** Call only after a profile response has passed the active-session guards. */
export function observeAccountPendingProject(
  accountId: string,
  value: ServerPendingProject | null | undefined,
  request?: number,
): void {
  if (request !== undefined && request !== observationRequest) return;
  if (!validAccountId(accountId)) return;
  if (request === undefined) ++observationRequest;
  ++observationVersion;
  const record = validatedServerDraft(accountId, value);
  if (record) observedServerProjects.set(accountId, record);
  else observedServerProjects.delete(accountId);
}

function validatedServerDraft(accountId: string, value: ServerPendingProject | null | undefined) {
  if (!value) return null;
  if (
    typeof value !== "object" || Array.isArray(value) ||
    Object.keys(value).length !== 3 ||
    !Object.keys(value).every(key => ["url", "draftId", "expiresAt"].includes(key))
  ) return null;
  const expiresAt = typeof value.expiresAt === "string" ? Date.parse(value.expiresAt) : NaN;
  if (
    !validDraftId(value.draftId) ||
    normalizeBehanceProjectUrl(value.url) !== value.url ||
    !Number.isSafeInteger(expiresAt) ||
    new Date(expiresAt).toISOString() !== value.expiresAt ||
    expiresAt <= Date.now() ||
    resolvedServerProjects.has(serverKey(accountId, value.draftId))
  ) return null;
  return { url: value.url, draftId: value.draftId, expiresAt };
}

// A registration draft can disappear in a different tab. Only an explicit
// null from the same verified account releases a previously observed draft.
export function beginTransferRefresh(accountId: string) {
  const token = readLocalStorage("token");
  const request = beginPendingProjectObservation();
  const version = observationVersion;
  const epoch = sessionEpoch;
  return (profile: UserProfile): boolean => {
    if (!token || epoch !== sessionEpoch || version !== observationVersion ||
        request !== observationRequest || token !== readLocalStorage("token") ||
        accountId !== readLocalStorage("userId") || profile?.id !== accountId ||
        profile.isEmailVerified !== true || !validAccountId(accountId)) return false;
    const value = profile.pendingProject;
    if (value !== null && !validatedServerDraft(accountId, value)) return false;
    observeAccountPendingProject(accountId, value, request);
    return true;
  };
}

export function clearObservedPendingProjects(): void {
  ++sessionEpoch;
  ++observationRequest;
  ++observationVersion;
  observedServerProjects.clear();
  resolvedServerProjects.clear();
}

export function readAccountPendingProject(accountId: string | null): AccountPendingProject | null {
  if (!accountId || !validAccountId(accountId)) return null;
  let server = observedServerProjects.get(accountId);
  if (server && server.expiresAt <= Date.now()) {
    observedServerProjects.delete(accountId);
    server = undefined;
  }
  const local = readPendingProject();
  if (local?.accountId === accountId) {
    return {
      ...local,
      localDraftId: local.draftId,
      ...(server ? { serverDraftId: server.draftId } : {}),
    };
  }
  if (!server) return null;
  return {
    url: server.url,
    accountId,
    draftId: `server.${server.draftId}`,
    serverDraftId: server.draftId,
    createdAt: server.expiresAt - TTL,
    expiresAt: server.expiresAt,
  };
}

/** Resolve only the captured owner and generations; a replacement always survives. */
export async function resolvePendingProject(
  snapshot: AccountPendingProject,
  accountId: string,
): Promise<{ cleared: boolean }> {
  const captured = { ...snapshot };
  const epoch = sessionEpoch;
  const token = readLocalStorage("token");
  const isCurrent = () => epoch === sessionEpoch && !!token &&
    readLocalStorage("token") === token && readLocalStorage("userId") === accountId;
  if (!validAccountId(accountId) || captured.accountId !== accountId || !isCurrent()) return { cleared: false };
  const current = readAccountPendingProject(accountId);
  if (
    !current || current.draftId !== captured.draftId || current.url !== captured.url ||
    current.localDraftId !== captured.localDraftId || current.serverDraftId !== captured.serverDraftId
  ) return { cleared: false };
  if (captured.serverDraftId) {
    if (observedServerProjects.get(accountId)?.draftId !== captured.serverDraftId) return { cleared: false };
    const { authService } = await import("../api/auth.service");
    if (!isCurrent()) return { cleared: false };
    const result = await authService.clearPendingProjectServer(captured.serverDraftId);
    if (!isCurrent()) return { cleared: false };
    if (result.cleared !== true) {
      // Another tab may already have resolved or replaced this generation.
      // Refresh only the observed server side; explicit local intent survives.
      const version = observationVersion;
      const request = beginPendingProjectObservation();
      const profile = await authService.getProfile();
      if (
        isCurrent() && observationVersion === version &&
        profile.id === accountId && profile.isEmailVerified === true
      ) {
        observeAccountPendingProject(accountId, profile.pendingProject, request);
      }
      return { cleared: false };
    }
    resolvedServerProjects.add(serverKey(accountId, captured.serverDraftId));
    if (observedServerProjects.get(accountId)?.draftId === captured.serverDraftId) {
      observedServerProjects.delete(accountId);
    }
  }
  if (!isCurrent()) return { cleared: false };
  if (captured.localDraftId) {
    return { cleared: clearPendingProjectIfMatches(captured.url, accountId, captured.localDraftId) };
  }
  return { cleared: !!captured.serverDraftId };
}
