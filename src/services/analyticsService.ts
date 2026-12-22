import { browserCredentials } from "../api/browserCredentials";
import api from "../api/axios";
import type {
  BehanceProject,
  CreatePaymentDto,
  CreatePaymentResponse,
  DashboardData,
  DashboardSummaryResponse,
  HistoryPoint,
  HistoryResponse,
  ProjectDetailsResponse,
  ProjectOverviewItem,
  TagAnalytics,
  UsdFuelTarget,
  BillingAvailability,
} from "../types/analytics.types";

export type {
  BehanceProject,
  CreatePaymentDto,
  CreatePaymentResponse,
  DashboardData,
  DashboardSummaryResponse,
  HistoryPoint,
  HistoryResponse,
  ProjectDetailsResponse,
  ProjectOverviewItem,
  TagAnalytics,
};

export const analyticsService = {
  // 1. Получить общую статистику (Матрица тегов + Активный проект)
  getAnalytics: async (): Promise<DashboardData> => {
    const response = await api.get<DashboardData>("/scraper/analytics");
    return response.data;
  },

  // 1.1 Получить расширенную сводку дашборда (KPI, распределение рангов, топ теги)
  getDashboardSummary: async (): Promise<DashboardSummaryResponse> => {
    const response = await api.get<DashboardSummaryResponse>(
      "/scraper/analytics/summary",
    );
    return response.data;
  },

  // 1.2 Получить расширенный список всех проектов с показателями
  getProjectsOverview: async (): Promise<ProjectOverviewItem[]> => {
    const response = await api.get<ProjectOverviewItem[]>(
      "/scraper/projects/overview",
    );
    return response.data || [];
  },

  // 2. Импорт кейса
  previewImport: async (url: string, tags: string[] | undefined, signal: AbortSignal, isCompetitor = false): Promise<ImportQuote> => {
    const {data:{id}} = await api.post<{id:string}>("/scraper/import-preview", { url, ...(isCompetitor ? {isCompetitor} : {}), ...(tags?.length ? {tags} : {}) }, {signal});
    if (!id) throw new Error("Missing preview");
    const until = Date.now()+150000;
    while (!signal.aborted && Date.now()<until) {
      const {data} = await api.post<ImportQuote | {state:"pending"|"failed"}>("/scraper/import-preview/status", {id}, {signal});
      if (data.state==="ready" && data.id===id) return data;
      if (data.state!=="pending") break;
      await new Promise(resolve=>setTimeout(resolve,2000));
    }
    throw new Error("Preview unavailable");
  },

  updateIdeas: async (id:string,action:"save"|"remove",phrases:string[]) => {
    const {data} = await api.patch<{projectId:string;savedIdeas:string[]}>(`/scraper/projects/${id}/ideas`, {action,phrases});
    if (data.projectId!==id || !Array.isArray(data.savedIdeas) || !data.savedIdeas.every(p=>typeof p==="string")) throw new Error("Invalid saved list");
    return data.savedIdeas;
  },

  setProjectLabel: async (id: string, isCompetitor: boolean) => {
    const response = await api.patch<{id:string; isCompetitor:boolean}>(`/scraper/projects/${id}/label`, {isCompetitor});
    if (response.data.id !== id || response.data.isCompetitor !== isCompetitor) throw new Error("Invalid label response");
    return response.data;
  },

  importCase: async (id: string, cost: number, selected?:string[],oneTime?:boolean): Promise<BehanceProject> => {
    const response = await api.post<BehanceProject>("/scraper/import-case", {id,cost,...(oneTime?{oneTime:true}:{}),...(selected ? {selected} : {})});
    return response.data;
  },

  // 3. Запустить анализ (может принимать кастомные теги)
  analyzeProject: async (
    projectId: string,
    tags?: string[],
  ): Promise<{ success: boolean; message: string }> => {
    const response = await api.post<{ success: boolean; message: string }>(
      `/scraper/${projectId}/analyze`,
      {
        tags,
      },
    );
    return response.data;
  },

  analyzeSelected: async (projectId: string, selected: string[], revision: string) => {
    const response = await api.post<{ success: boolean }>(
      `/scraper/${projectId}/analyze-selected`, { selected, revision },
    );
    return response.data;
  },

  // 4. Получить историю позиций для графиков
  getProjectHistory: async (
    projectId: string,
  ): Promise<Record<string, HistoryPoint[]>> => {
    const response = await api.get<HistoryResponse>(
      `/scraper/${projectId}/history`,
    );
    return response.data.analytics || {};
  },

  // 5. Получить список всех проектов пользователя
  getUserProjects: async (): Promise<BehanceProject[]> => {
    const response = await api.get<BehanceProject[]>("/scraper/projects");
    return response.data || [];
  },

  // 6. Удалить проект
  deleteProject: async (projectId: string): Promise<BehanceProject> => {
    const response = await api.delete<BehanceProject>(
      `/scraper/projects/${projectId}`,
    );
    return response.data;
  },

  // 6.1 Удалить тег из активного мониторинга проекта (мягкое отключение)
  removeTagFromProject: async (
    projectId: string,
    tagName: string,
  ): Promise<{ success: boolean; message: string }> => {
    const response = await api.delete<{ success: boolean; message: string }>(
      `/scraper/projects/${projectId}/tags/${encodeURIComponent(tagName)}`,
    );
    return response.data;
  },

  // 7. Получить детальную информацию по проекту (матрица, статус, баланс)
  getProjectDetails: async (
    projectId: string,
  ): Promise<ProjectDetailsResponse> => {
    const response = await api.get<ProjectDetailsResponse>(
      `/scraper/project/${projectId}`,
    );
    return response.data;
  },

  // 8. Переключить конкретный тег на графике
  toggleTagOnChart: async (
    projectId: string,
    tagName: string,
    state: boolean,
  ): Promise<void> => {
    await api.patch(`/scraper/${projectId}/tags/chart`, { tagName, state });
  },

  // 9. Массово переключить все теги на графике
  toggleAllTagsOnChart: async (
    projectId: string,
    state: boolean,
  ): Promise<{ count: number }> => {
    const response = await api.patch<{ count: number }>(
      `/scraper/projects/${projectId}/tags/chart/bulk`,
      { state },
    );
    return response.data;
  },

  // 10. Переключить авто-обновление по расписанию (робот)
  toggleAutoUpdate: async (
    projectId: string,
    state: boolean,
  ): Promise<BehanceProject> => {
    const response = await api.patch<BehanceProject>(
      `/scraper/projects/${projectId}/schedule`,
      { isScheduled: state },
    );
    return response.data;
  },

  // This public read must not attach an account token or log the user out on a 401.
  getBillingAvailability: async (): Promise<BillingAvailability> => {
    const url = api.getUri({ url: "/billing/availability" });
    // This public GET alone may retry once. Never retry a refusal, an empty
    // catalogue, a malformed response or a checkout POST.
    for (const limit of [8_000, 12_000]) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), limit);
      try {
        const response = await fetch(url, {
          credentials: browserCredentials(url), cache: "no-store", redirect: "manual", referrerPolicy: "origin",
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Cannot verify Fuel availability");
        const data: unknown = await response.json();
        if (!data || typeof data !== "object" || !("usdFuel" in data) || !Array.isArray(data.usdFuel)) {
          throw new Error("Invalid Fuel availability");
        }
        const usdFuel = data.usdFuel.filter((id): id is UsdFuelTarget =>
          id === "FUEL_USD_2000" || id === "FUEL_USD_4000"
        );
        // Each currency has a separate, fixed price. An older server may
        // supply Fuel alone, or withdraw one Workshop currency independently.
        const offer = "workshop" in data && data.workshop;
        if (!offer || typeof offer !== "object" || !("days" in offer) || offer.days !== 30) return { usdFuel };
        return { usdFuel, workshop: {
          days: 30,
          rub: "rub" in offer && offer.rub === 249 ? 249 : null,
          usd: "usd" in offer && offer.usd === 5 ? 5 : null,
        } };
      } catch (error) {
        if (!controller.signal.aborted && !(error instanceof TypeError)) throw error;
      } finally {
        clearTimeout(timeout);
      }
    }
    throw new Error("Cannot reach billing availability");
  },

  // 11. Создание ссылки на оплату
  createPayment: async (
    data: CreatePaymentDto,
  ): Promise<CreatePaymentResponse> => {
    const response = await api.post<CreatePaymentResponse>(
      "/billing/create-payment",
      data,
    );
    return response.data;
  },

  // 12. Получить демо-проект
  getDemoProject: async (): Promise<BehanceProject> => {
    const response = await api.get<BehanceProject>("/scraper/demo");
    return response.data;
  },
};

export type ImportQuote = {
  isCompetitor?: boolean; existing?: boolean; canSelect?: boolean;
  state:"ready"; scheduled:boolean; id:string; owner:string; title:string; behanceId:string;
  url:string; phrases:string[]; cost:number; balance:number; expiresAt:number;
};
