import type { WorkshopTool } from "../api/workshop";
import { workshopPaths } from "../data/workshopPaths";
import { useCaseReview, initialReview } from "./caseReview";
import { useCaseWriting, initialWriting } from "./caseWriting";
import type { Dispatch, SetStateAction } from "react";
import { initialSheet, type SheetSession } from "../utils/competitorAnalysis";
import { emptySession, type AuditSession } from "../utils/projectAudit";
import { createContext, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import type { TitleSelection } from "../utils/caseTitle";
import type { DescriptionTransfer } from "../utils/caseDescription";

// A history entry holds only a router key. Drafts never enter URLs, history
// state, telemetry, or any shared server store. One map per tool and mounted app.
type Carry = { tool: WorkshopTool; content: string; origin: string };
export type GuideTagDraft = {
  input: string;
  delimiter: import("../utils/projectTagHelper").ProjectTagDelimiter;
  selected: string[];
};
export type ReportCase = Pick<import("../types/analytics.types").BehanceProject,
  "id" | "userId" | "behanceId" | "title" | "tags">;
type Workspace = {
  reportCase?: ReportCase;
  reportExpired?: boolean;
  reportReturnId?: string;
  openReportAudit?: (project: ReportCase) => void;
  guideTags: GuideTagDraft | null;
  keepGuideTags: (draft: GuideTagDraft | null) => void;
  carry: Carry | null;
  carryToLogin?: (tool: WorkshopTool, content: string) => void;
  dismissCarry: () => void;
  review: ReturnType<typeof useCaseReview>;
  writing: ReturnType<typeof useCaseWriting>;
  comparison: SheetSession;
  setComparison: Dispatch<SetStateAction<SheetSession>>;
  audit: AuditSession;
  setAudit: Dispatch<SetStateAction<AuditSession>>;
  title: TitleSelection | null;
  keepTitle: (value: TitleSelection | null) => void;
  description: DescriptionTransfer | null;
  keepDescription: (value: DescriptionTransfer | null) => void;
};
export const CaseWorkspace = createContext<Workspace>({
  guideTags:null, keepGuideTags:()=>undefined,
  carry:null, dismissCarry:()=>undefined,
  review:initialReview, writing:initialWriting,
  comparison:initialSheet, setComparison:()=>undefined,
  audit:emptySession, setAudit:()=>undefined,
  title: null, keepTitle: () => undefined, description: null, keepDescription: () => undefined,
});

function useTransfers<T>(requested: unknown, fresh = false) {
  const { key } = useLocation();
  const [values, setValues] = useState<Map<string, T>>(() => new Map());
  // If an explicit transfer has been cleared or evicted, never silently
  // substitute a different project. An incoming title starts a fresh description.
  const value = typeof requested === "string" ? values.get(requested)
    : values.get(key) ?? (fresh ? undefined : Array.from(values.values()).at(-1));
  function keep(item: T | null) {
    setValues(previous => {
      if (!item) return new Map();
      const next = new Map(previous);
      next.delete(key);
      next.set(key, item);
      if (next.size > 24) next.delete(next.keys().next().value!);
      return next;
    });
  }
  return [value ?? null, keep] as const;
}

export function useCaseWorkspace(): Workspace {
  const { state, key, pathname } = useLocation();
  const navigate = useNavigate();
  // Only a deliberate sign-in within this WorkspaceRoutes epoch can keep a
  // result. A reload, sign-out or another tab changing accounts unmounts it.
  const [carry, setCarry] = useState<Carry | null>(null);
  const atLogin = pathname === "/auth" && state?.workshopLogin === true;
  const onReturn = carry && state?.workshopReturn === true && pathname === workshopPaths[carry.tool];
  if (carry && atLogin && carry.origin !== key) {
    // Drop the originating page exception once navigation has committed.
    // Back or Forward must never resurrect the copy, even on the same path.
    setCarry({ ...carry, origin:key });
  } else if (carry && key !== carry.origin && !onReturn) {
    setCarry(null);
  }
  function carryToLogin(tool: WorkshopTool, content: string) {
    if (pathname !== workshopPaths[tool] || !content.trim() || Array.from(content).length > 12000) return;
    setCarry({ tool, content, origin:key });
    navigate("/auth", { state:{ workshopLogin:true } });
  }
  // Back to this exact guide entry only. A new visit must start empty.
  const [guideTags, keepGuideTags] = useTransfers<GuideTagDraft>(undefined, true);
  const [title, keepTitle] = useTransfers<TitleSelection>(state?.caseTitleKey);
  const [description, keepDescription] = useTransfers<DescriptionTransfer>(state?.caseDescriptionKey, !!state?.caseTitleKey);
  const [audit,setAudit]=useState<AuditSession>(emptySession);
  // Keep the source in this account epoch only, for one trip to the audit.
  // Back remembers the report id, Forward cannot replay a stale selection.
  const [report, setReport] = useState<{origin:string; destination?:string; project:ReportCase} | null>(null);
  const [reportReturnId, rememberReport] = useTransfers<string>(undefined, true);
  const fromReport = pathname === workshopPaths.audit && report && state?.reportKey === report.origin;
  if (report && fromReport && !report.destination) setReport({...report,destination:key});
  else if (report && key !== (report.destination ?? report.origin)) setReport(null);
  function openReportAudit({id,userId,behanceId,title,tags}:ReportCase) {
    if (pathname !== "/") return;
    rememberReport(id);
    setReport({origin:key,project:{id,userId,behanceId,title,tags}});
    navigate(workshopPaths.audit, {state:{reportKey:key}});
  }
  const [comparison,setComparison]=useState<SheetSession>(initialSheet);
  const review = useCaseReview();
  const writing = useCaseWriting();
  const reportExpired = pathname === workshopPaths.audit && typeof state?.reportKey === "string" && !fromReport;
  return { reportExpired, reportCase:fromReport ? report.project : undefined, reportReturnId:reportReturnId ?? undefined,
    openReportAudit, guideTags, keepGuideTags, carry, carryToLogin, dismissCarry:() => setCarry(null), review, writing, title, keepTitle, description, keepDescription, audit, setAudit, comparison, setComparison };
}
