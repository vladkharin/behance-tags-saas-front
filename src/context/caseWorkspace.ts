import { useCaseReview, initialReview } from "./caseReview";
import { useCaseWriting, initialWriting } from "./caseWriting";
import type { Dispatch, SetStateAction } from "react";
import { initialSheet, type SheetSession } from "../utils/competitorAnalysis";
import { emptySession, type AuditSession } from "../utils/projectAudit";
import { createContext, useState } from "react";
import { useLocation } from "react-router-dom";
import type { TitleSelection } from "../utils/caseTitle";
import type { DescriptionTransfer } from "../utils/caseDescription";

// A history entry holds only a router key. Drafts never enter URLs, history
// state, telemetry, or any shared server store. One map per tool and mounted app.
type Workspace = {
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
  const { state } = useLocation();
  const [title, keepTitle] = useTransfers<TitleSelection>(state?.caseTitleKey);
  const [description, keepDescription] = useTransfers<DescriptionTransfer>(state?.caseDescriptionKey, !!state?.caseTitleKey);
  const [audit,setAudit]=useState<AuditSession>(emptySession);
  const [comparison,setComparison]=useState<SheetSession>(initialSheet);
  const review = useCaseReview();
  const writing = useCaseWriting();
  return { review, writing, title, keepTitle, description, keepDescription, audit, setAudit, comparison, setComparison };
}
