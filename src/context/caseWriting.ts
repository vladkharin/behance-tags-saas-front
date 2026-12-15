import { useState } from "react";
import type { Description, Facts, Language } from "../utils/caseDescription";

export type DescriptionEntry = { facts: Facts; draft: Description | null; language: Language };

// Only the router key crosses pages. A cleared entry must stay empty on Back.
type Snapshot = DescriptionEntry | null;
type Writing = {
  read: (key: unknown) => Snapshot | undefined;
  remember: (key: string, entry: Snapshot) => void;
  clear: (key: string) => void;
};

export const initialWriting: Writing = {
  read: () => undefined,
  remember: () => undefined,
  clear: () => undefined,
};

export function useCaseWriting(): Writing {
  const [entries, setEntries] = useState(() => new Map<string, Snapshot>());
  return {
    read: key => typeof key === "string" ? entries.get(key) : undefined,
    remember(key, entry) {
      setEntries(previous => {
        const next = new Map(previous);
        next.delete(key);
        next.set(key, entry);
        if (next.size > 24) next.delete(next.keys().next().value!);
        return next;
      });
    },
    clear: key => setEntries(new Map([[key, null]])),
  };
}
