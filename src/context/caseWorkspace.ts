import { createContext } from "react";
import type { TitleSelection } from "../utils/caseTitle";

// Opt-in, in-memory transfer between public tools. Never pass draft text in a
// query string, the location state, telemetry, or any shared server store.
type Workspace = {
  title: TitleSelection | null;
  keepTitle: (value: TitleSelection | null) => void;
};
export const CaseWorkspace = createContext<Workspace>({ title: null, keepTitle: () => undefined });
