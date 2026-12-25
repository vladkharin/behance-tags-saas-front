import { googleAction, stopGoogle } from "./googleAnalytics";
import { observe, retireLegacyKeys } from "./anonymousCounts";
import {
  AUDIT_TOOL_PATH,
  CASE_TOOL_PATH,
  COMPETITOR_TOOL_PATH,
  COVER_TOOL_PATH,
  DESCRIPTION_TOOL_PATH,
  publicAcquisitionPath,
} from "./sourceAttribution";

const INTERNAL_KEY = "beranked:analytics-excluded";
let memoryInternal = false;
let memoryPreferenceOnly = false;
let qaApplied = false;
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
export {
  CASE_TOOL_PATH,
  DESCRIPTION_TOOL_PATH,
  COVER_TOOL_PATH,
  AUDIT_TOOL_PATH,
  COMPETITOR_TOOL_PATH,
};
const REVISIONS = [
  "revision_compare",
  "revision_copy",
  "revision_download",
] as const;
const COMMON_CASE_ACTIONS = [
  ...REVISIONS,
  "generate",
  "copy",
  "save",
  "to_tags",
] as const;
const CHECK_ACTIONS = [
  ...REVISIONS,
  "check",
  "recheck",
  "download",
  "copy",
] as const;
const CASE_TOOL_ACTIONS = {
  [CASE_TOOL_PATH]: [...COMMON_CASE_ACTIONS, "to_description"],
  [DESCRIPTION_TOOL_PATH]: [...COMMON_CASE_ACTIONS, "download"],
  [COVER_TOOL_PATH]: CHECK_ACTIONS,
  [AUDIT_TOOL_PATH]: CHECK_ACTIONS,
  [COMPETITOR_TOOL_PATH]: CHECK_ACTIONS,
} as const;
const CASE_TOOL_MODES = ["custom", "example"] as const;
export type CaseToolAction =
  (typeof CASE_TOOL_ACTIONS)[keyof typeof CASE_TOOL_ACTIONS][number];
export type CaseToolMode = (typeof CASE_TOOL_MODES)[number];

function validCtaPath(path: string, cta: CtaId): boolean {
  if (!publicAcquisitionPath(path) || !CTA_IDS.includes(cta)) return false;
  if (cta === "workshop_example" || cta === "workshop_pricing")
    return Object.hasOwn(CASE_TOOL_ACTIONS, path);
  if (cta === "generator_register") return path === TAG_GENERATOR_PATH;
  if (cta === "guide_tags_generator") return path === TAG_HELPER_PATH;
  if (
    cta === "guide_tags_project_submit" ||
    cta === "guide_stats_project_submit"
  ) {
    return GUIDE_PROJECT_CTAS[path as keyof typeof GUIDE_PROJECT_CTAS] === cta;
  }
  if (cta.startsWith("landing_")) return path === "/";
  if (cta.startsWith("guide_")) return /^\/guides\/[a-z0-9-]+$/.test(path);
  return (
    (cta === "demo_register" || cta === "demo_project_submit") &&
    path === "/demo"
  );
}

export function analyticsInternal(): boolean {
  try {
    // A test link may be opened after the initial SPA render.
    const qa =
      new URLSearchParams(window.location.search).get("beranked_qa") === "1";
    if (qa && !qaApplied) {
      memoryInternal = true;
      try {
        localStorage.setItem(INTERNAL_KEY, "1");
      } catch {
        memoryPreferenceOnly = true;
      }
    }
    qaApplied = qa;
    if (qa) return true;
    if (memoryPreferenceOnly) return memoryInternal;
    // Another tab can change this browser preference; the module cache is not authoritative.
    memoryInternal = localStorage.getItem(INTERNAL_KEY) === "1";
    return memoryInternal;
  } catch {
    return memoryInternal;
  }
}

export function acquisition() {
  return analyticsInternal() ? { analyticsInternal: true } : {};
}

export function recordVisit(path: string) {
  return observe(path, analyticsInternal());
}

export function recordDemoPreview() {
  if (window.location.pathname === "/demo")
    return observe("/demo", analyticsInternal(), "demo");
}

export async function recordCtaClick(path: string, cta: CtaId) {
  if (validCtaPath(path, cta))
    await observe(path, analyticsInternal(), "cta/" + cta, () =>
      googleAction(path, "cta_" + cta),
    );
}

/** Fixed utility observations; the entered tags never cross this boundary. */
export async function recordTagHelperAction(
  path: string,
  action: TagHelperAction,
): Promise<void> {
  if (path !== TAG_HELPER_PATH || !TAG_HELPER_ACTIONS.includes(action)) return;
  return recordToolAction("tag-helper", path, action);
}

export async function recordTagGeneratorAction(
  path: string,
  action: TagGeneratorAction,
  mode?: GeneratorMode,
): Promise<void> {
  if (mode !== undefined && !GENERATOR_MODES.includes(mode)) return;
  if (path !== TAG_GENERATOR_PATH || !TAG_GENERATOR_ACTIONS.includes(action))
    return;
  return recordToolAction("tag-generator", path, action, mode);
}

function isCaseToolPath(path: unknown): path is keyof typeof CASE_TOOL_ACTIONS {
  return typeof path === "string" && Object.hasOwn(CASE_TOOL_ACTIONS, path);
}

export async function recordCaseToolAction(
  path: string,
  action: CaseToolAction,
  mode: CaseToolMode,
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
) {
  await observe(
    path,
    analyticsInternal(),
    [tool, action, mode].filter(Boolean).join("/"),
    () => googleAction(path, tool.replace("-", "_") + "_" + action, mode),
  );
}

export async function setAnalyticsInternal(internal: boolean) {
  if (internal) stopGoogle();
  memoryInternal = internal;
  qaApplied = false;
  memoryPreferenceOnly = true;
  retireLegacyKeys();
  if (internal) localStorage.setItem(INTERNAL_KEY, "1");
  else {
    localStorage.removeItem(INTERNAL_KEY);
    const url = new URL(window.location.href);
    url.searchParams.delete("beranked_qa");
    window.history.replaceState(window.history.state, "", url);
  }
  memoryPreferenceOnly = false;
}
