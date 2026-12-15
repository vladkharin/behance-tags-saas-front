import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { AdminDashboard } from "../pages/AdminDashboard";
import { ToastProvider } from "../context/ToastContext";
import { ToastContainer } from "../components/ui/ToastContainer";
import { adminService } from "../services/adminService";
import { AdminOverviewTab } from "../components/admin/AdminOverviewTab";
import { ThemeProvider } from "../context/ThemeContext";
import type { AdminSummaryResponse } from "../types/admin.types";

vi.mock("../services/adminService", () => ({ adminService: { getSummary: vi.fn() } }));
vi.mock("recharts", () => ({
  ResponsiveContainer: ({children}:{children:ReactNode}) => <div>{children}</div>,
  AreaChart: ({children, data}:{children:ReactNode; data:Array<{revenueEur:number}>}) => <div data-testid="chart" data-eur={data[0]?.revenueEur}>{children}</div>,
  Area: ({dataKey}:{dataKey:string}) => <span data-testid="series">{dataKey}</span>,
  XAxis: () => null, YAxis: () => null, CartesianGrid: () => null, Tooltip: () => null,
}));
const summary: AdminSummaryResponse = {
  users:{total:10,today:1,last7d:3,last30d:10,plans:{FREE:8,DAILY_FRESH:1,PRO_STREAM:1}},
  finance:{totalRevenueRub:390,totalRevenueUsd:3.99,totalRevenueEur:8.99,successfulCount:3,pendingCount:0,totalTransactions:3},
  scraper:{totalProjects:1,scheduledProjects:0,pendingJobs:0,processingJobs:0,totalTags:10},
  chartTimeline:[{date:"2026-12-07",users:1,revenueRub:390,revenueUsd:3.99,revenueEur:8.99}],
};
function view(data:AdminSummaryResponse) { return <ThemeProvider><AdminOverviewTab summary={data} loading={false} onNavigateTab={vi.fn()} /></ThemeProvider>; }

describe("Admin revenue currencies", () => {
  it("keeps RUB, USD and EUR separate and selects one graph metric at a time", () => {
    render(view(summary));
    expect(screen.getByText("390 ₽")).toBeInTheDocument();
    expect(screen.getByText("$3.99")).toBeInTheDocument();
    expect(screen.getByText("€8.99")).toBeInTheDocument();
    fireEvent.change(screen.getByRole("combobox", {name:"Показатель графика"}), {target:{value:"revenueEur"}});
    expect(screen.getByTestId("series")).toHaveTextContent("revenueEur");
    expect(screen.getByTestId("chart")).toHaveAttribute("data-eur", "8.99");
  });
  it("defaults missing EUR totals and timeline values to zero for an older API", () => {
    const old = {...summary, finance:{...summary.finance,totalRevenueEur:undefined},chartTimeline:[{...summary.chartTimeline[0],revenueEur:undefined}]};
    render(view(old));
    fireEvent.change(screen.getByRole("combobox", {name:"Показатель графика"}), {target:{value:"revenueEur"}});
    expect(screen.getByTestId("chart")).toHaveAttribute("data-eur", "0");
    expect(screen.queryByText(/€NaN/)).not.toBeInTheDocument();
    expect(screen.getByText("390 ₽")).toBeInTheDocument();
  });
});

it("keeps the previous admin summary on failure and only announces a successful refresh after retry", async () => {
  vi.mocked(adminService.getSummary)
    .mockResolvedValueOnce(summary)
    .mockRejectedValueOnce({ response: { status: 504 } })
    .mockResolvedValueOnce({ ...summary, finance: { ...summary.finance, totalRevenueRub: 890 } });
  render(<ThemeProvider><ToastProvider><AdminDashboard onBackToApp={vi.fn()} /><ToastContainer /></ToastProvider></ThemeProvider>);
  await screen.findByText("390 ₽");
  fireEvent.click(screen.getByTitle("Обновить данные"));
  expect(await screen.findByRole("alert")).toHaveTextContent("Сервер не ответил вовремя.");
  expect(screen.getByText("390 ₽")).toBeInTheDocument();
  expect(screen.queryByText("Данные успешно обновлены")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Повторить загрузку" }));
  expect(await screen.findByText("890 ₽")).toBeInTheDocument();
  expect(screen.queryByRole("alert")).toBeNull();
  expect(screen.getByText("Данные успешно обновлены")).toBeInTheDocument();
});
