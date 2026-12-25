// Frozen v1 client for compatibility tests only. Never import from the app.
import { googleAction, stopGoogle } from "../../services/googleAnalytics";
import { entryFor } from "./entry";
import api from "../../api/axios";
import {
  ACQUISITION_SOURCES,
  AUDIT_TOOL_PATH,
  CASE_TOOL_PATH,
  COMPETITOR_TOOL_PATH,
  COVER_TOOL_PATH,
  DESCRIPTION_TOOL_PATH,
  classifyAcquisition,
  publicAcquisitionPath,
  type AcquisitionSource,
} from "../../services/sourceAttribution";

const STORAGE_KEY = "beranked:acquisition:v2";
const INTERNAL_KEY = "beranked:analytics-excluded";
const TTL = 30 * 86400000;
interface FirstTouch {
  version: 2;
  visitorId: string;
  source: AcquisitionSource;
  landingPath: string;
  createdAt: number;
  expiresAt: number;
}
let documentTouch: FirstTouch | undefined;
let capturedDocument = false;
let memoryInternal = false;
let memoryPreferenceOnly = false;
let memoryTouchOnly = false;
let ignoreSharedTouch = false;
let qaApplied = false;
const sent = new Set<string>();
const sources = new Set<string>(ACQUISITION_SOURCES);
export const CTA_IDS = [
  "workshop_example",
  "workshop_pricing",
  "landing_register",
  "landing_project_submit",
  "landing_demo",
  "landing_compare",
  "landing_list_saved",
  "landing_list_plans",
  "generator_register",
  "guide_register",
  "guide_demo",
  "guide_tags_generator",
  "guide_tags_project_submit",
  "guide_stats_project_submit",
  "demo_register",
  "demo_project_submit",
] as const;
export type CtaId = (typeof CTA_IDS)[number];
export const TAG_HELPER_PATH = "/guides/kak-pravilno-podbirat-tegi-na-behance";
export const GUIDE_PROJECT_CTAS = {
  [TAG_HELPER_PATH]: "guide_tags_project_submit",
  "/guides/statistika-behance-i-pozicii-po-tegam": "guide_stats_project_submit",
} as const;
export const TAG_HELPER_ACTIONS = ["prepare", "copy"] as const;
export type TagHelperAction = (typeof TAG_HELPER_ACTIONS)[number];
export const TAG_GENERATOR_PATH = "/behance-tag-generator";
const TAG_GENERATOR_ACTIONS = ["edit", "copy", "csv"] as const;
const GENERATOR_MODES = ["manual", "description", "example"] as const;
export type GeneratorMode = (typeof GENERATOR_MODES)[number];
export type TagGeneratorAction = (typeof TAG_GENERATOR_ACTIONS)[number];
export { CASE_TOOL_PATH, DESCRIPTION_TOOL_PATH, COVER_TOOL_PATH, AUDIT_TOOL_PATH, COMPETITOR_TOOL_PATH };
const REVISIONS = ["revision_compare", "revision_copy", "revision_download"] as const;
const COMMON_CASE_ACTIONS = [...REVISIONS, "generate", "copy", "save", "to_tags"] as const;
const CHECK_ACTIONS = [...REVISIONS, "check", "recheck", "download", "copy"] as const;
const CASE_TOOL_ACTIONS = {
  [CASE_TOOL_PATH]: [...COMMON_CASE_ACTIONS, "to_description"],
  [DESCRIPTION_TOOL_PATH]: [...COMMON_CASE_ACTIONS, "download"],
  [COVER_TOOL_PATH]: CHECK_ACTIONS,
  [AUDIT_TOOL_PATH]: CHECK_ACTIONS,
  [COMPETITOR_TOOL_PATH]: CHECK_ACTIONS,
} as const;
const CASE_TOOL_MODES = ["custom", "example"] as const;
export type CaseToolAction = (typeof CASE_TOOL_ACTIONS)[keyof typeof CASE_TOOL_ACTIONS][number];
export type CaseToolMode = (typeof CASE_TOOL_MODES)[number];

function validCtaPath(path: string, cta: CtaId): boolean {
  if (!publicAcquisitionPath(path) || !CTA_IDS.includes(cta)) return false;
  if (cta === "workshop_example" || cta === "workshop_pricing") return Object.hasOwn(CASE_TOOL_ACTIONS, path);
  if (cta === "generator_register") return path === TAG_GENERATOR_PATH;
  if (cta === "guide_tags_generator") return path === TAG_HELPER_PATH;
  if (cta === "guide_tags_project_submit" || cta === "guide_stats_project_submit") {
    return GUIDE_PROJECT_CTAS[path as keyof typeof GUIDE_PROJECT_CTAS] === cta;
  }
  if (cta.startsWith("landing_")) return path === "/";
  if (cta.startsWith("guide_")) return /^\/guides\/[a-z0-9-]+$/.test(path);
  return (cta === "demo_register" || cta === "demo_project_submit") && path === "/demo";
}

function validTouch(value: unknown): value is FirstTouch {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<FirstTouch>;
  return (
    item.version === 2 &&
    typeof item.visitorId === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      item.visitorId,
    ) &&
    typeof item.source === "string" &&
    sources.has(item.source) &&
    typeof item.landingPath === "string" &&
    !!publicAcquisitionPath(item.landingPath) &&
    typeof item.createdAt === "number" &&
    typeof item.expiresAt === "number" &&
    item.expiresAt === item.createdAt + TTL &&
    item.expiresAt > Date.now() &&
    item.expiresAt <= Date.now() + TTL
  );
}

export function analyticsInternal(): boolean {
  try {
    if (!qaApplied) {
      qaApplied = true;
      if (
        new URL(window.location.href).searchParams.get("beranked_qa") === "1"
      ) {
        memoryInternal = true;
        try {
          localStorage.setItem(INTERNAL_KEY, "1");
        } catch {
          memoryPreferenceOnly = true;
        }
      }
    }
    if (memoryPreferenceOnly) return memoryInternal;
    // Another tab can change this browser preference; the module cache is not authoritative.
    memoryInternal = localStorage.getItem(INTERNAL_KEY) === "1";
    return memoryInternal;
  } catch {
    return memoryInternal;
  }
}

function firstTouch(): FirstTouch | undefined {
  if (typeof window === "undefined") return undefined;
  if (!ignoreSharedTouch) {
    try {
      const stored: unknown = JSON.parse(
        localStorage.getItem(STORAGE_KEY) || "null",
      );
      if (validTouch(stored)) {
        documentTouch = stored;
        capturedDocument = true;
        memoryTouchOnly = false;
        return stored;
      }
      if (memoryTouchOnly && documentTouch && validTouch(documentTouch))
        return documentTouch;
    } catch {
      if (documentTouch && validTouch(documentTouch)) return documentTouch;
    }
  } else if (documentTouch && validTouch(documentTouch)) return documentTouch;
  const landingPath = publicAcquisitionPath(window.location.pathname);
  if (!landingPath && !analyticsInternal()) return undefined;
  try {
    const now = Date.now();
    const touch: FirstTouch = {
      version: 2,
      visitorId: crypto.randomUUID(),
      // An expired, long-open SPA must not reuse its old document referrer.
      source: capturedDocument
        ? "direct"
        : classifyAcquisition(window.location.href, document.referrer),
      landingPath: landingPath || "/",
      createdAt: now,
      expiresAt: now + TTL,
    };
    capturedDocument = true;
    documentTouch = touch;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(touch));
      memoryTouchOnly = false;
      ignoreSharedTouch = false;
    } catch {
      memoryTouchOnly = true;
    }
    return touch;
  } catch {
    return undefined;
  }
}

/** Registration fallback: server distinguishes this from an observed visit. */
export function acquisition(): {
  visitorId?: string;
  acquisitionSource?: AcquisitionSource;
  acquisitionLandingPath?: string;
  analyticsInternal?: boolean;
} {
  const internal = analyticsInternal();
  const touch = firstTouch();
  return touch
    ? {
        visitorId: touch.visitorId,
        acquisitionSource: touch.source,
        acquisitionLandingPath: touch.landingPath,
        analyticsInternal: internal,
      }
    : internal
      ? { analyticsInternal: true }
      : {};
}

export async function recordVisit(path: string): Promise<void> {
  return observePage(path, "visit");
}

export async function recordDemoPreview(): Promise<void> {
  if (window.location.pathname === "/demo") return observePage("/demo", "demo-preview");
}

async function observePage(path: string, event: "visit" | "demo-preview"): Promise<void> {
  try {
    if (!publicAcquisitionPath(path)) return;
    const internal = analyticsInternal();
    if (!internal && localStorage.getItem("token")) return;
    // Capture an anonymous document entry even if reporting waits for visibility.
    const touch = firstTouch();
    if (!touch || document.visibilityState !== "visible") return;
    const entry = entryFor(touch);
    const key = `${event}:${entry.entryId}:${touch.visitorId}:${path}:${internal}`;
    if (sent.has(key)) return;
    sent.add(key);
    try {
      await api.post("/events/" + event, {
        ...entry,
        visitorId: touch.visitorId,
        path,
        source: touch.source,
        landingPath: touch.landingPath,
        internal,
      });
    } catch {
      sent.delete(key);
    }
  } catch {
    /* Navigation must never depend on analytics. */
  }
}

/** Unique browser/placement observations, separate from visits and signup. */
export async function recordCtaClick(path: string, cta: CtaId): Promise<void> {
  try {
    if (!validCtaPath(path, cta)) return;
    const internal = analyticsInternal();
    if (!internal && localStorage.getItem("token")) return;
    const touch = firstTouch();
    if (!touch || document.visibilityState !== "visible") return;
    const entry = entryFor(touch);
    const key = `cta:${entry.entryId}:${touch.visitorId}:${path}:${cta}:${internal}`;
    if (sent.has(key)) return;
    sent.add(key);
    try {
      if (!internal) googleAction(path, "cta_"+cta);
      await api.post("/events/cta", {
        ...entry,
        visitorId: touch.visitorId,
        path,
        cta,
        source: touch.source,
        landingPath: touch.landingPath,
        internal,
      });
    } catch {
      sent.delete(key);
    }
  } catch {
    /* A blocked browser API or telemetry request must never block the CTA. */
  }
}

/** Fixed utility observations; the entered tags never cross this boundary. */
export async function recordTagHelperAction(path: string, action: TagHelperAction): Promise<void> {
  if (path !== TAG_HELPER_PATH || !TAG_HELPER_ACTIONS.includes(action)) return;
  return recordToolAction("tag-helper", path, action);
}

export async function recordTagGeneratorAction(
  path: string, action: TagGeneratorAction, mode?: GeneratorMode,
): Promise<void> {
  if (mode !== undefined && !GENERATOR_MODES.includes(mode)) return;
  if (path !== TAG_GENERATOR_PATH || !TAG_GENERATOR_ACTIONS.includes(action)) return;
  return recordToolAction("tag-generator", path, action, mode);
}

function isCaseToolPath(path: unknown): path is keyof typeof CASE_TOOL_ACTIONS {
  return typeof path === "string" && Object.hasOwn(CASE_TOOL_ACTIONS, path);
}

export async function recordCaseToolAction(
  path: string, action: CaseToolAction, mode: CaseToolMode,
): Promise<void> {
  if (!isCaseToolPath(path)) return;
  const allowed: readonly CaseToolAction[] = CASE_TOOL_ACTIONS[path];
  if (!allowed.includes(action) || !CASE_TOOL_MODES.includes(mode)) return;
  return recordToolAction("case-tool", path, action, mode);
}

async function recordToolAction(
  tool: "tag-helper" | "tag-generator" | "case-tool",
  path: string,
  action: TagHelperAction | TagGeneratorAction | CaseToolAction,
  mode?: GeneratorMode | CaseToolMode,
): Promise<void> {
  try {
    const internal = analyticsInternal();
    if (!internal && localStorage.getItem("token")) return;
    const touch = firstTouch();
    if (!touch || document.visibilityState !== "visible") return;
    const entry = entryFor(touch);
    const key = [entry.entryId, tool, touch.visitorId, path, action, mode, internal].join(":");
    if (sent.has(key)) return;
    sent.add(key);
    try {
      // Fixed mode only. Neither project text nor tag values belong in this request.
      const endpoint = "/events/" + tool + (mode ? "?mode=" + mode : "");
      if (!internal) googleAction(path, tool.replace("-", "_")+"_"+action, mode);
      await api.post(endpoint, {
        ...entry,
        visitorId: touch.visitorId,
        path,
        action,
        source: touch.source,
        landingPath: touch.landingPath,
        internal,
      });
    } catch {
      sent.delete(key);
    }
  } catch {
    /* Local preparation and copying must work when telemetry is blocked. */
  }
}

export async function setAnalyticsInternal(internal: boolean): Promise<void> {
  if (internal) stopGoogle();
  memoryInternal = internal;
  qaApplied = true;
  let storageFailed = false;
  try {
    if (internal) localStorage.setItem(INTERNAL_KEY, "1");
    else {
      localStorage.removeItem(INTERNAL_KEY);
      // Server exclusions are sticky for an old visitor. Opt-in starts a new ID.
      localStorage.removeItem(STORAGE_KEY);
    }
    memoryPreferenceOnly = false;
  } catch {
    memoryPreferenceOnly = true;
    storageFailed = true;
  }
  if (!internal) {
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete("beranked_qa");
      window.history.replaceState(window.history.state, "", url);
    } catch {
      /* The preference still applies inside this document. */
    }
  }
  if (internal) {
    const touch = firstTouch();
    if (!touch) throw new Error("Browser analytics identifier is unavailable");
    // Explicit exclusion must also reach the server for an authenticated admin.
    await api.post("/events/visit", {
      visitorId: touch.visitorId,
      path: touch.landingPath,
      source: touch.source,
      landingPath: touch.landingPath,
      internal: true,
    });
  } else {
    documentTouch = undefined;
    capturedDocument = true;
    memoryTouchOnly = false;
    ignoreSharedTouch = storageFailed;
    sent.clear();
  }
  if (storageFailed)
    throw new Error("Browser preference could not be persisted");
}
