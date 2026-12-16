import { browserCredentials } from "./browserCredentials";
import api from "./axios";
import { readLocalStorage } from "../utils/browserStorage";

export type WorkshopTool = "title" | "description" | "cover" | "audit" | "competitor";
export type Owner = { id: string; email: string };
export type VersionInput = { caseName: string; tool: WorkshopTool; content: string };
export type Version = VersionInput & { id: string; createdAt: string };
export type WorkshopData = { activeUntil: string | null; versions: Version[] };
export class WorkshopFailure extends Error {
  status: number;
  constructor(status: number) {
    super("Workshop request failed");
    this.status = status;
  }
}

// The shared request interceptor picks up the newest token. Bind this entire
// operation to the session that confirmed the displayed recipient instead.
export function openWorkshop(owner: Owner) {
  const token = readLocalStorage("token");
  const current = () => !!token && readLocalStorage("token") === token &&
    readLocalStorage("userId") === owner.id;
  const server = api.defaults.baseURL?.replace(/\/+$/, "");
  let verified = false;
  let pending: AbortController | undefined;

  async function request<T>(path: string, method = "GET", body?: VersionInput & { requestId: string }): Promise<T> {
    if (!current() || (path !== "/auth/me" && !verified)) throw new WorkshopFailure(401);
    if (!server || pending) throw new WorkshopFailure(0);
    const controller = new AbortController();
    pending = controller;
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch(server + path, {
        method, signal: controller.signal, credentials: browserCredentials(server + path), redirect: "error", cache: "no-store", referrerPolicy: "origin",
        headers: { Authorization: "Bearer " + token, ...(body ? { "Content-Type": "application/json" } : {}) },
        body: body && JSON.stringify(body),
      });
      if (!response.ok) throw new WorkshopFailure(response.status);
      const data = await response.json();
      if (!current() || controller.signal.aborted) throw new WorkshopFailure(401);
      return data;
    } finally {
      clearTimeout(timeout);
      pending = undefined;
    }
  }

  return {
    current,
    close() { verified = false; pending?.abort(); },
    async load() {
      verified = false;
      const profile = await request<Owner>("/auth/me");
      if (profile.id !== owner.id || profile.email !== owner.email) throw new WorkshopFailure(401);
      verified = true;
      const data = await request<WorkshopData>("/workshop");
      if (!Array.isArray(data?.versions) || !data.versions.every(isVersion) ||
          (data.activeUntil !== null && !isDate(data.activeUntil))) throw new WorkshopFailure(0);
      return data;
    },
    async save(input: VersionInput & { requestId: string }) {
      const saved = await request<Version>("/workshop/versions", "POST", input);
      if (!isVersion(saved) || saved.caseName !== input.caseName ||
          saved.content !== input.content || saved.tool !== input.tool) throw new WorkshopFailure(0);
      return saved;
    },
    async remove(id: string) {
      const result = await request<{ success: boolean }>("/workshop/versions/" + encodeURIComponent(id), "DELETE");
      if (result?.success !== true) throw new WorkshopFailure(0);
    },
  };
}

function isDate(value: unknown) {
  return typeof value === "string" && Number.isFinite(Date.parse(value));
}

function isVersion(item: Version) {
  return typeof item?.id === "string" && /^[a-zA-Z0-9_-]+$/.test(item.id) &&
    typeof item.caseName === "string" && typeof item.content === "string" &&
    ["title", "description", "cover", "audit", "competitor"].includes(item.tool) && isDate(item.createdAt);
}
