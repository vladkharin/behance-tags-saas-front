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
  it("shows helper use separately without adding funnel stages or changing conversions", () => {
    const withHelper = { ...metrics, tagHelperPrepared: 7, tagHelperCopied: 2 };
    render(view({ ...report, totals: withHelper, groups: [{ source: "dsgners", landingPath: "/demo", ...withHelper }] }));
    const helper = screen.getByRole("region", { name: "Использование помощника тегов" });
    expect(within(helper).getByText("Подготовили непустой список").parentElement).toHaveTextContent("7");
    expect(within(helper).getByText("Скопировали результат").parentElement).toHaveTextContent("2");
    const table = within(helper).getByRole("table", { hidden: true });
    expect(within(table).getByText("Dsgners · статистика, дневник и контрольный поиск")).toBeInTheDocument();
    expect(within(table).getByText("7")).toBeInTheDocument();
    expect(within(table).getByText("2")).toBeInTheDocument();
    expect(within(helper).getByText(/Списки тегов не сохраняются/)).toBeInTheDocument();
    const stages = screen.getByRole("list");
    expect(within(stages).getAllByRole("listitem")).toHaveLength(6);
    expect(within(stages).getByText("10")).toBeInTheDocument();
    expect(within(stages).queryByText("7")).not.toBeInTheDocument();
  });

  it("does not present missing helper counters from an older API as zero", () => {
    render(view(report));
    expect(screen.queryByRole("region", { name: "Использование помощника тегов" })).not.toBeInTheDocument();
  });

  it("can show measured zero helper use without inventing a source cohort", () => {
    render(view({ ...report, groups: [], totals: { ...metrics, visitors: 0, tagHelperPrepared: 0, tagHelperCopied: 0 } }));
    const helper = screen.getByRole("region", { name: "Использование помощника тегов" });
    expect(within(helper).getByText("Подготовили непустой список").parentElement).toHaveTextContent("0");
    expect(within(helper).getByText("Скопировали результат").parentElement).toHaveTextContent("0");
    expect(within(helper).queryByText("Dsgners · статистика, дневник и контрольный поиск")).not.toBeInTheDocument();
  });

  it.each([
    ["dsgners", "Dsgners · статистика, дневник и контрольный поиск"],
    ["dsgners-case-presentation", "Dsgners: оформление SaaS-кейса"], ["dsgners-uiux-query-selection", "Dsgners: подбор UI/UX-фраз"], ["behance", "Behance: UI/UX-кейс BeRanked"],
    ["dprofile", "Dprofile: UI/UX-кейс BeRanked"],
  ])("identifies the marked %s cohort and keeps conversion counts visible", (source, label) => {
    render(view({ ...report, groups: [{ ...metrics, source, landingPath: "/demo" }] }));
    const row = screen.getByRole("row", { name: new RegExp(label) });
    expect(within(row).getByRole("link", { name: "/demo" })).toHaveAttribute("href", "/demo");
    expect(within(row).getByText("40%")).toBeInTheDocument();
    expect(screen.getByText(/возврат по размеченной ссылке не меняет прежний источник/)).toBeInTheDocument();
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
