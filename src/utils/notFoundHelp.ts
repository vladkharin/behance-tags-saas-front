import type { AnalysisStatus, TagMatrixItem } from "../types/analytics.types";

export interface NotFoundHelpContext {
  isDemoMode: boolean;
  isBusy: boolean;
  isResultLoading?: boolean;
  analysisStatus?: AnalysisStatus;
  analysisError?: string | null;
  lastAnalyzedAt?: string | null;
}

export interface NotFoundHelpResult {
  count: number;
  isDemo: boolean;
  lastSuccessfulProjectScan: string | null;
}

/** The API matrix contains active phrases, not chart-selection state or history. */
export function getNotFoundHelp(
  displayedTags: readonly TagMatrixItem[],
  context: NotFoundHelpContext,
): NotFoundHelpResult | null {
  if (
    context.isBusy || context.isResultLoading ||
    context.analysisStatus !== "IDLE" || context.analysisError
  ) return null;

  // Only -1 represents a completed search with no matching project. Missing
  // values and zero must not become an absence result through truthiness.
  const count = displayedTags.filter(item => item.currentRank === -1).length;
  if (count === 0) return null;

  if (context.isDemoMode) {
    return { count, isDemo: true, lastSuccessfulProjectScan: null };
  }

  if (!context.lastAnalyzedAt) return null;
  const completedAt = Date.parse(context.lastAnalyzedAt);
  if (!Number.isFinite(completedAt)) return null;

  // The endpoint has a project completion time but no per-phrase timestamp.
  // Label this as the project's successful scan, never as a phrase check time.
  return {
    count,
    isDemo: false,
    lastSuccessfulProjectScan: new Date(completedAt).toISOString(),
  };
}
