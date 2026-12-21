export type PlanType = "FREE" | "DAILY_FRESH" | "PRO_STREAM";

export type AnalysisStatus = "IDLE" | "PENDING" | "PROCESSING" | "FAILED";

export interface TagAnalytics {
  tag: string;
  totalViews?: number;
  totalAppreciations?: number;
  totalComments?: number;
  count?: number;
  currentRank: number | null;
  onChart?: boolean;
}

export interface TagMatrixItem {
  checkedAt?: string;
  tag: string;
  currentRank: number | null;
  bestRank?: number | null;
  previousRank?: number | null;
  previousCheckedAt?: string;
  rankDelta?: number | null;
  onChart: boolean;
}

export interface BehanceProject {
  id: string;
  behanceId: string;
  isCompetitor?: boolean;
  publicTags?: string[];
  publicTagsAt?: string | null;
  savedIdeas?: {phrase:string}[];
  thumbnail?: string;
  authorName?: string;
  title: string;
  url: string;
  views: number;
  appreciations: number;
  comments: number;
  userId: string;
  lastAnalyzedAt: string | null;
  isScheduled: boolean;
  analysisStatus: AnalysisStatus;
  createdAt: string;
  updatedAt: string;
  tags?: {
    projectId: string;
    tagId: string;
    currentRank: number | null;
    onChart: boolean;
    tag: {
      id: string;
      name: string;
    };
  }[];
}

export interface HistoryPoint {
  date: string;
  rank: number;
}

export interface ProjectDetailsResponse {
  activeProject: BehanceProject;
  plan: PlanType;
  tagBalance: number;
  lastAnalyzedAt: string | null;
  tagsMatrix: TagMatrixItem[];
  suggestedTags?: string[];
  status: AnalysisStatus;
  analysisError?: string | null;
}

export interface DashboardData {
  user: {
    id: string;
    email?: string;
  };
  activeProject: BehanceProject | null;
  tagsMatrix: TagAnalytics[];
}

export interface DashboardSummaryResponse {
  user: {
    id: string;
    email: string;
    name?: string | null;
    plan: PlanType;
    tagBalance: number;
    planExpiresAt?: string | null;
  } | null;
  totalProjects: number;
  totalTags: number;
  totalViews: number;
  totalAppreciations: number;
  totalComments: number;
  rankDistribution: {
    top10: number;
    top50: number;
    top100: number;
    unranked: number;
  };
  averageRank: number | null;
  bestRank: number | null;
  bestPerformingTags: Array<{
    tag: string;
    rank: number;
    projectTitle: string;
  }>;
}

export interface ProjectOverviewItem {
  id: string;
  behanceId: string;
  isCompetitor?: boolean;
  title: string;
  url: string;
  views: number;
  appreciations: number;
  comments: number;
  isScheduled: boolean;
  lastAnalyzedAt: string | null;
  analysisStatus: AnalysisStatus;
  createdAt: string;
  totalTags: number;
  top10Count: number;
  top50Count: number;
  bestRank: number | null;
  averageRank: number | null;
}

export type UsdFuelTarget = "FUEL_USD_2000" | "FUEL_USD_4000";

export type BillingAvailability = {
  usdFuel: UsdFuelTarget[];
  workshop?: { rub: 249 | null; usd: 5 | null; days: 30 };
};

export type PaymentSelection =
  | { type: "WORKSHOP"; target: "WORKSHOP_30D"; currency: "RUB" | "USD" }
  | { type: "PLAN"; currency: "RUB"; target: "DAILY_FRESH" | "PRO_STREAM" }
  | { type: "FUEL"; currency: "RUB"; target: "500" | "2000" }
  | { type: "FUEL"; currency: "USD"; target: UsdFuelTarget };

export type CreatePaymentDto = PaymentSelection & { expectedUserId: string };

export interface CreatePaymentResponse {
  url: string;
}

export interface HistoryResponse {
  success: boolean;
  analytics: Record<string, HistoryPoint[]>;
}
