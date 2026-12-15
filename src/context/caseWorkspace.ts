import { createContext, useState } from "react";
import { useLocation } from "react-router-dom";
import type { TitleSelection } from "../utils/caseTitle";

// A history entry holds only a router key. Drafts never enter URLs, history
// state, telemetry, or any shared server store. One map per mounted app.
type Workspace = {
  title: TitleSelection | null;
  keepTitle: (value: TitleSelection | null) => void;
};
export const CaseWorkspace = createContext<Workspace>({ title: null, keepTitle: () => undefined });

export function useCaseWorkspace(): Workspace {
  const { key, state } = useLocation();
  const [titles, setTitles] = useState<Map<string, TitleSelection>>(() => new Map());
  const requested = state?.caseTitleKey;
  // A transfer, including Back/Forward, can only read its own entry. Once
  // cleared or evicted, never silently substitute a different project's title.
  const title = typeof requested === "string" ? titles.get(requested)
    : titles.get(key) ?? Array.from(titles.values()).at(-1);
  function keepTitle(value: TitleSelection | null) {
    setTitles(previous => {
      if (!value) return new Map();
      const next = new Map(previous);
      next.delete(key);
      next.set(key, value);
      if (next.size > 24) next.delete(next.keys().next().value!);
      return next;
    });
  }
  return { title: title ?? null, keepTitle };
}
