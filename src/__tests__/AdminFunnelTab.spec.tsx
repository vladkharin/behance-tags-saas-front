import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AdminFunnelTab } from "../components/admin/AdminFunnelTab";
import api from "../api/axios";
import { setAnalyticsInternal } from "../services/acquisition";
vi.mock("../api/axios", () => ({ default: { get: vi.fn() } }));
vi.mock("../services/acquisition", () => ({
  analyticsInternal: () => false,
  setAnalyticsInternal: vi.fn(),
}));
const oldFunnel = {
  traffic: [],
  since: "2026-11-08",
  trackingSince: null,
  stages: [],
  paidUsers: 0,
};
beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  vi.mocked(api.get).mockImplementation((path) =>
    path === "/admin/funnel"
      ? Promise.resolve({ data: oldFunnel })
      : Promise.reject(new Error("unavailable")),
  );
});
describe("Admin browser exclusions", () => {
  it.each([
    ["dsgners-schedule", "Dsgners · описание редизайна расписания"],
    ["dsgners-slot", "Dsgners · название кейса Slot"],
    ["dprofile-slot", "Dprofile · название кейса Slot"],
    ["behance-slot", "Behance · название кейса Slot"],
    ["dsgners-lookbook", "Dsgners · лукбук"],
    ["dprofile-lookbook", "Dprofile · лукбук"],
    ["behance-lookbook", "Behance · лукбук"],
    ["cyrillicdesign-lookbook", "дизайнерс.сайты · лукбук"],
  ])("labels %s separately from earlier publications", async (source, label) => {
    vi.mocked(api.get).mockResolvedValueOnce({ data: { ...oldFunnel, traffic: [{ source, sessions: 1 }] } });
    render(<MemoryRouter><AdminFunnelTab /></MemoryRouter>);
    expect(await screen.findByText(text => text.includes(label))).toBeInTheDocument();
  });

  it.each([["dsgners-coffee-tags", "Dsgners: теги для упаковки кофе"], ["dsgners-case-presentation", "Dsgners: оформление SaaS-кейса"], ["dsgners-uiux-query-selection", "Dsgners: подбор UI/UX-фраз"], ["behance", "Behance: UI/UX-кейс BeRanked"], ["dprofile", "Dprofile: UI/UX-кейс BeRanked"]])("recognizes the %s case label in the separate legacy observation slice", async (source, label) => {
    vi.mocked(api.get).mockImplementation(path => path === "/admin/funnel"
      ? Promise.resolve({ data: { ...oldFunnel, traffic: [{ source, sessions: 2 }] } })
      : Promise.reject(new Error("unavailable")));
    render(<MemoryRouter><AdminFunnelTab /></MemoryRouter>);
    expect(await screen.findByText(new RegExp(label))).toHaveTextContent("2");
  });
  it("distinguishes local opt-out from server failure and allows a retry", async () => {
    vi.mocked(setAnalyticsInternal)
      .mockRejectedValueOnce(new Error("blocked"))
      .mockResolvedValueOnce();
    render(
      <MemoryRouter>
        <AdminFunnelTab />
      </MemoryRouter>,
    );
    await screen.findByText(/Сквозная атрибуция пока недоступна/);
    fireEvent.click(
      screen.getByRole("button", { name: "Исключить этот браузер" }),
    );
    await screen.findByText(
      /Локальное исключение включено, но настройка сохранена не полностью/,
    );
    expect(
      screen.getByText("Локальное исключение этого браузера включено."),
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Повторить отправку исключения" }),
    );
    await screen.findByText(
      /Его текущий идентификатор помечен внутренним на сервере/,
    );
    expect(setAnalyticsInternal).toHaveBeenNthCalledWith(1, true);
    expect(setAnalyticsInternal).toHaveBeenNthCalledWith(2, true);
    expect(
      screen.queryByRole("button", { name: "Повторить отправку исключения" }),
    ).not.toBeInTheDocument();
    await waitFor(() => expect(api.get).toHaveBeenCalledWith("/admin/funnel"));
  });
});

describe("Filtered traffic and tag generator", () => {
  function showFunnel(fields: object) {
    vi.mocked(api.get).mockResolvedValueOnce({ data: { ...oldFunnel, ...fields } });
    render(<MemoryRouter><AdminFunnelTab /></MemoryRouter>);
  }

  it("reports title generation, copy, save and tag handoffs separately for custom text and examples", async () => {
    showFunnel({
      caseTools: [
        { path: "/future-tool", visitors: 99, modes: [] },
        { path: "/behance-title-generator", visitors: 7, modes: [
          { mode: "example", generated: 5, copied: 2, saved: 0, toTags: 1 },
          { mode: "custom", generated: 6, copied: 4, saved: 3, toTags: 2 },
        ] },
      ],
    });
    const panel = await screen.findByRole("region", { name: "Подбор названия для Behance" });
    expect(panel).toHaveTextContent("Уникальные браузеры за 30 дней — 7");
    const table = within(panel).getByRole("table", { name: "Действия при подборе названия" });
    const cells = (name: RegExp) => within(within(table).getByRole("row", { name }))
      .getAllByRole("cell").map(el => el.textContent);
    expect(cells(/Свой проект/)).toEqual(["6", "4", "3", "2"]);
    expect(cells(/Готовый пример/)).toEqual(["5", "2", "0", "1"]);
    expect(panel).toHaveTextContent("Введённый текст и названия в аналитику не передаются");
    expect(panel).not.toHaveTextContent("future-tool");
    expect(panel).not.toHaveTextContent("Любое действие");
    expect(screen.queryByRole("region", { name: "Описание проекта для Behance" })).not.toBeInTheDocument();
  });

  it("distinguishes browser totals, handoff clicks and TXT starts without mixing the two tools", async () => {
    showFunnel({
      caseTools: [
        { path: "/behance-description-generator", visitors: 9, modes: [
          { mode: "custom", activeVisitors: 8, generated: 7, copied: 6, saved: 5, toTags: 4, downloadStarted: 3 },
          { mode: "example", activeVisitors: 2, generated: 2, copied: 1, saved: 0, toTags: 1, downloadStarted: 0 },
        ] },
        { path: "/behance-title-generator", visitors: 11, modes: [
          { mode: "custom", activeVisitors: 8, generated: 7, copied: 4, saved: 3, toTags: 2, toDescription: 5 },
        ] },
      ],
    });
    const panel = await screen.findByRole("region", { name: "Описание проекта для Behance" });
    const titles = screen.getByRole("region", { name: "Подбор названия для Behance" });
    expect(panel).toHaveTextContent("Уникальные браузеры за 30 дней — 9");
    expect(titles).toHaveTextContent("Уникальные браузеры за 30 дней — 11");
    expect(panel).toHaveTextContent("Запустили выгрузку TXT");
    expect(panel).not.toHaveTextContent("Выбрали перенос в описание");
    expect(titles).not.toHaveTextContent("TXT");
    expect(titles).toHaveTextContent("Выбрали перенос в описание");
    const cells = (region: HTMLElement, name: RegExp) => within(within(region).getByRole("row", { name }))
      .getAllByRole("cell").map(el => el.textContent);
    expect(cells(panel, /Свой проект/)).toEqual(["8", "7", "6", "5", "4", "3"]);
    expect(cells(panel, /Готовый пример/)).toEqual(["2", "2", "1", "0", "1", "0"]);
    expect(cells(titles, /Свой проект/)).toEqual(["8", "7", "4", "3", "2", "5"]);
  });

  it("reports covers independently with only checks, rechecks, report copies and PNG starts", async () => {
    showFunnel({
      caseTools: [
        { path: "/behance-cover-checker", visitors: 8, modes: [
          { mode: "custom", activeVisitors: 7, checked: 6, rechecked: 5, copied: 4, downloadStarted: 3, saved: 99 },
          { mode: "example", activeVisitors: 2, checked: 2, rechecked: 0, copied: 1, downloadStarted: 0 },
        ] },
      ],
    });
    const panel = await screen.findByRole("region", { name: "Проверка обложки для Behance" });
    const table = within(panel).getByRole("table", { name: "Действия при проверке обложки" });
    expect(panel).toHaveTextContent("Уникальные браузеры за 30 дней — 8");
    expect(within(table).getAllByRole("columnheader").map(el => el.textContent)).toEqual([
      "Режим", "Любое действие", "Получили результат проверки", "Проверили повторно", "Скопировали отчёт", "Запустили выгрузку PNG",
    ]);
    const cells = (name: RegExp) => within(within(table).getByRole("row", { name }))
      .getAllByRole("cell").map(el => el.textContent);
    expect(cells(/Свой проект/)).toEqual(["7", "6", "5", "4", "3"]);
    expect(cells(/Готовый пример/)).toEqual(["2", "2", "0", "1", "0"]);
    expect(panel).not.toHaveTextContent(/TXT|99|тегам/);
    expect(panel).toHaveTextContent("Браузер не подтверждает сохранение PNG");
  });

  it("labels audit downloads separately from cover PNG exports and keeps sample results separate", async () => {
    showFunnel({
      caseTools: [
        { path: "/behance-project-audit", visitors: 15, modes: [
          { mode: "custom", activeVisitors: 10, checked: 9, rechecked: 4, copied: 3, downloadStarted: 2, generated: 98 },
          { mode: "example", activeVisitors: 7, checked: 7, rechecked: 1, copied: 0, downloadStarted: 0 },
        ] },
        { path: "/behance-cover-checker", visitors: 17, modes: [
          { mode: "custom", activeVisitors: 11, checked: 11, rechecked: 6, copied: 2, downloadStarted: 1 },
        ] },
      ],
    });
    const audit = await screen.findByRole("region", { name: "Аудит кейса на Behance" });
    const cover = screen.getByRole("region", { name: "Проверка обложки для Behance" });
    const table = within(audit).getByRole("table", { name: "Действия при аудите кейса" });
    expect(audit).toHaveTextContent("Уникальные браузеры за 30 дней — 15");
    expect(cover).toHaveTextContent("Уникальные браузеры за 30 дней — 17");
    expect(within(table).getAllByRole("columnheader").map(el => el.textContent)).toEqual([
      "Режим", "Любое действие", "Получили результат аудита", "Проверили повторно", "Скопировали отчёт", "Запустили выгрузку отчёта",
    ]);
    const cells = (name: RegExp) => within(within(table).getByRole("row", { name }))
      .getAllByRole("cell").map(el => el.textContent);
    expect(cells(/Свой проект/)).toEqual(["10", "9", "4", "3", "2"]);
    expect(cells(/Готовый пример/)).toEqual(["7", "7", "1", "0", "0"]);
    expect(audit).not.toHaveTextContent(/PNG|98/);
    expect(cover).toHaveTextContent("Запустили выгрузку PNG");
  });

  it("reports project comparisons and sample usage independently from project audits", async () => {
    showFunnel({
      caseTools: [
        { path: "/behance-competitor-analysis", visitors: 13, modes: [
          { mode: "custom", activeVisitors: 10, checked: 8, rechecked: 4, copied: 3, downloadStarted: 2, toTags: 99 },
          { mode: "example", activeVisitors: 6, checked: 6, rechecked: 0, copied: 1, downloadStarted: 0 },
        ] },
        { path: "/behance-project-audit", visitors: 17, modes: [
          { mode: "custom", activeVisitors: 11, checked: 11, rechecked: 6, copied: 2, downloadStarted: 1 },
        ] },
      ],
    });
    const panel = await screen.findByRole("region", { name: "Сравнение проектов Behance" });
    const table = within(panel).getByRole("table", { name: "Действия при сравнении проектов" });
    expect(panel).toHaveTextContent("Уникальные браузеры за 30 дней — 13");
    expect(within(table).getAllByRole("columnheader").map(el => el.textContent)).toEqual([
      "Режим", "Любое действие", "Сравнили проекты", "Сравнили повторно", "Скопировали отчёт", "Запустили выгрузку отчёта",
    ]);
    const cells = (name: RegExp) => within(within(table).getByRole("row", { name }))
      .getAllByRole("cell").map(el => el.textContent);
    expect(cells(/Свой проект/)).toEqual(["10", "8", "4", "3", "2"]);
    expect(cells(/Готовый пример/)).toEqual(["6", "6", "0", "1", "0"]);
    expect(panel).not.toHaveTextContent(/аудит|мониторинг|99/i);
    expect(screen.getByRole("region", { name: "Аудит кейса на Behance" })).toHaveTextContent("Уникальные браузеры за 30 дней — 17");
  });

  it.each([{}, { caseTools: [] }, { caseTools: [{ path: "/future-tool", visitors: 2, modes: [] }] }])(
    "keeps the existing funnel without an available title report", async fields => {
      showFunnel(fields);
      await screen.findByText(/Сквозная атрибуция пока недоступна/);
      expect(screen.queryByRole("region", { name: "Подбор названия для Behance" })).not.toBeInTheDocument();
    },
  );

  it("keeps historical events and each excluded class separate from browser observations", async () => {
    showFunnel({
      trafficQuality: { browser: 15, bot: 47, probe: 4, internal: 6, unknown: 2, legacy: 63 },
    });
    const panel = await screen.findByRole("region", { name: "Фильтрация трафика" });
    for (const [label, count] of [
      ["Учтено в отчётах", "15"],
      ["Боты", "47"],
      ["Автопроверки", "4"],
      ["Внутренние проверки", "6"],
      ["Не удалось определить", "2"],
      ["До включения фильтра", "63"],
    ]) {
      expect(within(panel).getByText(label).nextElementSibling).toHaveTextContent(count);
    }
    expect(panel).toHaveTextContent("События посещения страниц за 30 дней");
    expect(screen.queryByRole("region", { name: "Бесплатный подборщик тегов" })).not.toBeInTheDocument();
  });

  it("displays independent unique picker actions and actual registrations by article", async () => {
    const totals = { visitors: 15, edited: 4, copied: 8, csvStarted: 3, registerClicks: 2, registered: 1 };
    showFunnel({
      tagGenerator: {
        totals,
        groups: [
          { ...totals, visitors: 12, copied: 7, source: "dsgners-coffee-tags" },
          { visitors: 3, edited: 0, copied: 1, csvStarted: 0, registerClicks: 0, registered: 0, source: "google" },
        ],
      },
    });
    const panel = await screen.findByRole("region", { name: "Бесплатный подборщик тегов" });
    expect(within(panel).getAllByRole("definition").map((el) => el.textContent))
      .toEqual(["15", "4", "8", "3", "2", "1"]);
    expect(panel).toHaveTextContent("Для CSV виден только запуск выгрузки");
    expect(within(panel).queryByRole("table", { name: "Действия по способу подбора тегов" })).not.toBeInTheDocument();
    fireEvent.click(within(panel).getByText("По первому источнику перехода на сайт"));
    const row = within(panel).getByRole("row", { name: /Dsgners: теги для упаковки кофе/ });
    expect(within(row).getAllByRole("cell").map((el) => el.textContent))
      .toEqual(["12", "4", "7", "3", "2", "1"]);
  });

  it("shows all picker modes without adding overlapping browser counts to overall totals", async () => {
    showFunnel({
      tagGenerator: {
        totals: { visitors: 5, edited: 4, copied: 3, csvStarted: 1, registerClicks: 0, registered: 0 },
        groups: [],
        modes: [
          { mode: "manual", edited: 2, copied: 1, csvStarted: 0 },
          { mode: "example", edited: 1, copied: 0, csvStarted: 0 },
          { mode: "description", edited: 4, copied: 3, csvStarted: 1 },
        ],
      },
    });
    const panel = await screen.findByRole("region", { name: "Бесплатный подборщик тегов" });
    const table = within(panel).getByRole("table", { name: "Действия по способу подбора тегов" });
    const cells = (name: RegExp) => within(within(table).getByRole("row", { name }))
      .getAllByRole("cell").map(el => el.textContent);
    expect(cells(/Своё описание/)).toEqual(["4", "3", "1"]);
    expect(cells(/Ручной подбор/)).toEqual(["2", "1", "0"]);
    expect(cells(/Готовый пример описания/)).toEqual(["1", "0", "0"]);
    expect(within(panel).getAllByRole("definition").map(el => el.textContent)).toEqual(["5", "4", "3", "1", "0", "0"]);
    expect(panel).toHaveTextContent("Один браузер может попасть в несколько строк");
    expect(panel).toHaveTextContent("Введённый текст и теги в аналитику не передаются");
  });

  it("measures picker openings from search against guide visits, including a zero denominator", async () => {
    showFunnel({
      tagGenerator: {
        totals: { visitors: 1, edited: 0, copied: 0, csvStarted: 0, registerClicks: 0, registered: 0 },
        groups: [],
        guideSearch: [
          { source: "google", visitors: 3, clicked: 2, opened: 1 },
          { source: "yandex", visitors: 0, clicked: 0, opened: 0 },
        ],
      },
    });
    const table = await screen.findByRole("table", { name: "Переходы из поиска через гайд по тегам" });
    const cells = (name: RegExp) => within(within(table).getByRole("row", { name }))
      .getAllByRole("cell").map((el) => el.textContent);
    expect(cells(/Google/)).toEqual(["3", "2", "1", "33,3%"]);
    expect(cells(/Яндекс/)).toEqual(["0", "0", "0", "—"]);
  });

  it("distinguishes no data after filtering from a missing report", async () => {
    showFunnel({
      tagGenerator: {
        totals: { visitors: 0, edited: 0, copied: 0, csvStarted: 0, registerClicks: 0, registered: 0 },
        groups: [],
      },
    });
    const panel = await screen.findByRole("region", { name: "Бесплатный подборщик тегов" });
    expect(within(panel).getAllByText("0")).toHaveLength(6);
    expect(panel).toHaveTextContent("Пока нет посещений подборщика после фильтрации.");
    expect(within(panel).queryByRole("table", { hidden: true })).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Фильтрация трафика" })).not.toBeInTheDocument();
  });
});
