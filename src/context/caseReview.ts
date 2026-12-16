import { useState } from "react";
import { useLocation } from "react-router-dom";
import type { describeProject } from "../utils/describeProject";
import type { AuditSession } from "../utils/projectAudit";

export type TagResult = ReturnType<typeof describeProject> & {
  description: string;
  selected: string[];
  mode: "description" | "example";
};

// Keep only the selection explicitly sent to the audit, not alternative projects
// or the text waiting in the custom tag input. Never fall back to another entry.
type TagDraft =
  | { manual: true; slug: string; type: number; selected?: string[] }
  | { manual: false; description: string; result: TagResult };

export function useCaseReview() {
  const { key } = useLocation();
  const [backup, setBackup] = useState<AuditSession>();
  const [tags, setTags] = useState(() => new Map<string, TagDraft>());

  function keepTagDraft(draft?: TagDraft) {
    setTags(previous => {
      if (!draft && !previous.has(key)) return previous;
      const next = new Map(previous);
      next.delete(key);
      if (draft) next.set(key, draft);
      if (next.size > 24) next.delete(next.keys().next().value!);
      return next;
    });
  }

  return { backup, setBackup, tagDraft: tags.get(key), keepTagDraft };
}

export const initialReview: ReturnType<typeof useCaseReview> = {
  backup: undefined, setBackup: () => undefined,
  tagDraft: undefined, keepTagDraft: () => undefined,
};
