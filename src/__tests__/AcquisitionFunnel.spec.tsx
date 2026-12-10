import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import {
  AcquisitionFunnel,
  type AcquisitionReport,
} from "../components/admin/AcquisitionFunnel";
const metrics = {
  visitors: 10,
  registered: 4,
  emailVerified: 3,
  projectAdded: 2,
  firstScan: 2,
  paidAfterFirstScan: 1,
  paidUsers: 2,
  visitToRegistrationPct: 40,
  registrationToFirstScanPct: 50,
  firstScanToPaymentPct: 50,
};
const report: AcquisitionReport = {
  model: "first-touch-30d",
  since: "2026-11-08T00:00:00Z",
  trackingSince: "2026-12-08T00:00:00Z",
  totals: metrics,
  groups: [{ source: "google", landingPath: "/guides/test", ...metrics }],
  unattributedRegistrations: 3,
  internalExcludedVisitors: 2,
  internalExcludedUsers: 1,
};
function view(data?: AcquisitionReport) {
  return (
    <MemoryRouter>
      <AcquisitionFunnel report={data} />
    </MemoryRouter>
  );
}
describe("A coherent first-touch funnel", () => {
  it("identifies the marked Dsgners cohort and keeps conversion counts visible", () => {
    render(view({ ...report, groups: [{ ...metrics, source: "dsgners", landingPath: "/demo" }] }));
    const row = screen.getByRole("row", { name: /Dsgners: статья о статистике Behance/ });
    expect(within(row).getByRole("link", { name: "/demo" })).toHaveAttribute("href", "/demo");
    expect(within(row).getByText("40%")).toBeInTheDocument();
    expect(screen.getByText(/возврат через неё не меняет прежний источник/)).toBeInTheDocument();
  });
  it("renders one source/landing cohort, percentages and separately paid users", () => {
    render(view(report));
    const row = screen.getByRole("row", { name: /Google: поисковый переход/ });
    expect(
      within(row).getByRole("link", { name: "/guides/test" }),
    ).toHaveAttribute("href", "/guides/test");
    expect(within(row).getByText("40%")).toBeInTheDocument();
    expect(within(row).getAllByText("50%")).toHaveLength(2);
    expect(
      screen.getByText(
        /Аккаунтов этой когорты с успешной оплатой в любом порядке/,
      ),
    ).toHaveTextContent("2");
    expect(
      screen.getByText(/Регистраций без подтверждённой связи/),
    ).toHaveTextContent("3");
    expect(
      screen.getByText(/Идентификатор относится к браузеру, а не к человеку/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Порядок шагов определяется временем серверных событий/),
    ).toBeInTheDocument();
  });
  it("shows null conversion as unknown and does not invent a funnel for an older API", () => {
    const empty = {
      ...report,
      groups: [
        {
          ...report.groups[0],
          source: "campaign",
          visitToRegistrationPct: null,
          registrationToFirstScanPct: null,
          firstScanToPaymentPct: null,
        },
      ],
    };
    const { rerender } = render(view(empty));
    expect(screen.getAllByText("—")).toHaveLength(3);
    expect(
      screen.getByText("Кампания / размеченный переход"),
    ).toBeInTheDocument();
    rerender(view());
    expect(
      screen.getByText(/Сквозная атрибуция пока недоступна/),
    ).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });
  it("explains a truly empty first-visit cohort", () => {
    render(view({ ...report, groups: [], trackingSince: null }));
    expect(
      screen.getByText("Измеряемых первых посещений пока нет."),
    ).toBeInTheDocument();
    expect(screen.getByText(/событий ещё нет/)).toBeInTheDocument();
  });
});
