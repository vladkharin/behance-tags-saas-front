import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { CaseWorkspace, useCaseWorkspace } from "../context/caseWorkspace";
import { CompetitorAnalysisPage } from "../pages/CompetitorAnalysisPage";
import { ProjectAuditPage } from "../pages/ProjectAuditPage";
import { recordCaseToolAction } from "../services/acquisition";
import { i18n } from "../test/setup";
import { copyText } from "../utils/clipboard";
import { downloadDescription } from "../utils/descriptionSession";

vi.mock("../context/ThemeContextInstance", () => ({
  useTheme: () => ({ theme: "light", toggleTheme: vi.fn() }),
}));
vi.mock("../hooks/useAuth", () => ({ useAuth: () => ({ isAuthenticated: false }) }));
vi.mock("../services/acquisition", async original => ({
  ...await original<typeof import("../services/acquisition")>(),
  recordCaseToolAction: vi.fn(),
}));
vi.mock("../utils/clipboard", () => ({ copyText: vi.fn() }));
vi.mock("../utils/descriptionSession", () => ({ downloadDescription: vi.fn() }));

const comparison = "/behance-competitor-analysis";
const audit = "/behance-project-audit";
const ownTitle = "Tandem — дизайн упаковки";
const ownTags = "coffee, packaging design, tandem label";
const otherTitle = "Zinnia — seasonal packaging";
const otherTags = "coffee, zinnia collection, COFFEE";
const source = "https://www.behance.net/gallery/123456789/Zinnia";
const observed = "2024-02-29";
const submit = "Сравнить проекты";
const repeat = "Сравнить ещё раз";
const send = "В аудит с моим названием, направлением и тегами";

function WorkspaceRoutes() {
  const workspace = useCaseWorkspace();
  const { pathname, search, hash, state } = useLocation();
  return <CaseWorkspace.Provider value={workspace}>
    <Routes>
      <Route path={comparison} element={<CompetitorAnalysisPage />} />
      <Route path={audit} element={<ProjectAuditPage />} />
    </Routes>
    <code data-testid="location">{JSON.stringify([pathname, search, hash, state])}</code>
  </CaseWorkspace.Provider>;
}

const view = (path = comparison) => render(<MemoryRouter initialEntries={[path]}><WorkspaceRoutes /></MemoryRouter>);
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const click = (name: string | RegExp) => fireEvent.click(button(name));
const events = () => vi.mocked(recordCaseToolAction).mock.calls;
const my = "Мой кейс";
const first = "Работа 1";
const field = (group: string, label: RegExp) => within(screen.getByRole("group", { name: group }))
  .getByLabelText<HTMLInputElement | HTMLTextAreaElement>(label);
const enter = (group: string, label: RegExp, value: string) =>
  fireEvent.change(field(group, label), { target: { value } });
function fillOwn() {
  enter(my, /^Название/, ownTitle);
  enter(my, /^Направления/, "Packaging");
  enter(my, /^Теги/, ownTags);
}
function fillOther() {
  enter(first, /^Название/, otherTitle);
  enter(first, /^Направления/, "Упаковка");
  enter(first, /^Теги/, otherTags);
  enter(first, /^Ссылка/, source + "?tracking=private");
  enter(first, /^Дата/, observed);
}
function expectPrivate(path: string) {
  expect(screen.getByTestId("location").textContent).toBe(JSON.stringify([path, "", "", null]));
  expect(JSON.stringify([events(), sessionStorage, localStorage])).not.toMatch(
    /Tandem|Zinnia|coffee|packaging|123456789|2024-02-29|tracking=private/i,
  );
}

beforeEach(async () => {
  vi.resetAllMocks();
  vi.mocked(recordCaseToolAction).mockResolvedValue(undefined);
  vi.mocked(copyText).mockResolvedValue(true);
  await i18n.changeLanguage("ru");
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  sessionStorage.clear();
  localStorage.clear();
});

describe("CompetitorAnalysisPage", () => {
  it("adds the supported sample tag, invalidates the old report and compares the edited draft", () => {
    view();
    expect(events()).toEqual([]);
    click("Сравнить пример");
    expect(screen.getByText(/Сопоставимых работ · 3 \/ 3/)).toHaveTextContent("из них с тегами · 3");
    expect(screen.getByText("Встречается в работах №1, №2")).toBeInTheDocument();
    expect(screen.getByText(/Тег «coffee packaging» есть в 2 из 3/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Добавить работу" })).toBeNull();
    click("В черновик · coffee packaging");
    expect(field(my, /^Теги/)).toHaveValue("packaging design, coffee, label design, coffee packaging");
    expect(field(first, /^Теги/)).toHaveValue("coffee packaging, coffee, illustration");
    expect(button("Скопировать отчёт")).toBeDisabled();
    expect(button("Скачать TXT")).toBeDisabled();
    expect(screen.queryByRole("button", { name: send })).toBeNull();
    click(repeat);
    expect(screen.getByText("Ваши теги до правки")).toBeInTheDocument();
    expect(screen.getByText("packaging design, coffee, label design, coffee packaging", { selector: "p" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /В черновик/ })).toBeNull();
    click("К результатам");
    expect(events()).toEqual([[comparison, "check", "example"], [comparison, "recheck", "example"]]);
    click(send);
    expect(screen.getByLabelText(/^Название/)).toHaveValue("Linea — упаковка кофе");
    expect(screen.getByLabelText(/^Теги/)).toHaveValue("packaging design, coffee, label design, coffee packaging");
    expect(screen.getByText(/Есть учебные данные/)).toBeInTheDocument();
    expectPrivate(audit);
  });

  it("requires the author to select a replacement when all ten slots are filled", async () => {
    await i18n.changeLanguage("en");
    view();
    click("Compare example");
    const list = "coffee, packaging design, label design, bags, roast, beans, stickers, craft, print, old tag";
    enter("My project", /^Tags/, list);
    click("Compare again");
    const replace = "Replace with coffee packaging";
    expect(button(replace)).toBeDisabled();
    fireEvent.change(screen.getByRole("combobox", { name: /Replace a tag/ }), { target: { value: "9" } });
    click(replace);
    expect(field("My project", /^Tags/)).toHaveValue(list.replace("old tag", "coffee packaging"));
    click("Compare again");
    expect(screen.queryByRole("button", { name: replace })).toBeNull();
    expect(events().every(([, , mode]) => mode === "example")).toBe(true);
    click("Use my projects");
    expect(field("My project", /^Title/)).toHaveValue("");
  });

  it("identifies the first invalid field, including an invalid reference URL, observation date or tag list", () => {
    view();
    function invalid(group: string, label: RegExp, message: RegExp) {
      click(submit);
      expect(screen.getByRole("alert")).toHaveTextContent(message);
      expect(field(group, label)).toHaveFocus();
      expect(field(group, label)).toHaveAttribute("aria-invalid", "true");
      expect(events()).toEqual([]);
    }
    invalid(my, /^Название/, /Впишите название/);
    enter(my, /^Название/, ownTitle);
    invalid(my, /^Направления/, /направление или теги/);
    fillOwn();
    invalid(first, /^Название/, /Впишите название/);
    enter(first, /^Название/, otherTitle);
    enter(first, /^Ссылка/, "https://example.com/gallery/123456789/Zinnia");
    invalid(first, /^Ссылка/, /Нужна ссылка/);
    enter(first, /^Ссылка/, source);
    invalid(first, /^Дата/, /когда вы смотрели/);
    enter(first, /^Дата/, "2999-12-31");
    invalid(first, /^Дата/, /не позднее сегодняшнего/);
    enter(first, /^Дата/, observed);
    invalid(first, /^Направления/, /направление или теги/);
    enter(first, /^Теги/, "???");
    invalid(first, /^Теги/, /символов/);
    enter(first, /^Теги/, Array.from({ length: 11 }, (_, i) => "tag " + i).join(", "));
    invalid(first, /^Теги/, /до 10/);
    enter(first, /^Теги/, "coffee");
    click(submit);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(events()).toEqual([[comparison, "check", "custom"]]);
  });

  it("rejects reused gallery IDs and removes a duplicate reference without changing the others", () => {
    view();
    fillOwn();
    fillOther();
    enter(my, /^Ссылка/, "https://behance.net/gallery/123456789/Another-slug");
    enter(my, /^Дата/, observed);
    click(submit);
    expect(screen.getByRole("alert")).toHaveTextContent(/ваш проект/);
    expect(field(first, /^Ссылка/)).toHaveFocus();
    enter(my, /^Ссылка/, "");
    click("Добавить работу");
    enter("Работа 2", /^Название/, "Another title");
    enter("Работа 2", /^Ссылка/, source.replace("Zinnia", "Other"));
    click(submit);
    expect(screen.getByRole("alert")).toHaveTextContent(/уже есть в списке/);
    expect(events()).toEqual([]);
    click("Удалить работу 2");
    expect(field(first, /^Ссылка/)).toHaveValue(source + "?tracking=private");
    click(submit);
    expect(screen.getByText(/Сопоставимых работ · 1 \/ 1/)).toBeInTheDocument();
  });

  it("restores manual entries after editing the fictional sample and clears both on request", () => {
    view();
    fillOwn();
    fillOther();
    click("Сравнить пример");
    click("В черновик · coffee packaging");
    click(repeat);
    click("К моим данным");
    expect(field(my, /^Название/)).toHaveValue(ownTitle);
    expect(field(my, /^Теги/)).toHaveValue(ownTags);
    expect(field(first, /^Название/)).toHaveValue(otherTitle);
    expect(field(first, /^Дата/)).toHaveValue(observed);
    expect(field(first, /^Ссылка/)).toHaveValue(source + "?tracking=private");
    expect(screen.queryByRole("group", { name: "Работа 2" })).toBeNull();
    click(submit);
    expect(events().at(-1)).toEqual([comparison, "check", "custom"]);
    click("Сравнить пример");
    click("Очистить всё");
    expect(field(my, /^Название/)).toHaveValue("");
    expect(field(first, /^Ссылка/)).toHaveValue("");
    expect(screen.queryByRole("button", { name: "К моим данным" })).toBeNull();
    expectPrivate(comparison);
  });

  it("compares one reference, exports only on request and sends only the author's data to the real audit", async () => {
    const fetch = vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("Unexpected request"));
    view();
    fillOwn();
    fillOther();
    for (const element of [field(my, /^Теги/), field(first, /^Ссылка/), field(first, /^Дата/)]) {
      expect(element).toHaveClass("ym-disable-keys");
      expect(element.closest(".ym-hide-content")).not.toBeNull();
    }
    click(submit);
    expect(fetch).not.toHaveBeenCalled();
    expect(screen.getByText(/Сопоставимых работ · 1 \/ 1/)).toHaveTextContent("из них с тегами · 1");
    expect(screen.getByRole("link", { name: /Источник №1/ })).toHaveAttribute("href", source);
    expect(screen.getByText("29.02.2024")).toBeInTheDocument();
    expect(screen.getByText(/Работы №1 · есть у меня/)).toBeInTheDocument();
    expect(copyText).not.toHaveBeenCalled();
    expect(downloadDescription).not.toHaveBeenCalled();
    click("Скопировать отчёт");
    await screen.findByText("Отчёт скопирован.");
    click("Скачать TXT");
    const report = vi.mocked(copyText).mock.calls[0][0];
    expect(report).toContain(ownTitle);
    expect(report).toContain(otherTitle);
    expect(report).toContain(source);
    expect(report).not.toContain("tracking=private");
    expect(downloadDescription).toHaveBeenCalledWith(report, "beranked-comparison.txt");
    expect(events()).toEqual([
      [comparison, "check", "custom"], [comparison, "copy", "custom"], [comparison, "download", "custom"],
    ]);
    expectPrivate(comparison);
    click(send);
    expect(screen.getByLabelText(/^Название/)).toHaveValue(ownTitle);
    expect(screen.getByLabelText(/^Направление/)).toHaveValue("Packaging");
    expect(screen.getByLabelText(/^Теги/)).toHaveValue(ownTags);
    expect(screen.getByLabelText(/^Описание/)).toHaveValue("");
    expect(document.body).not.toHaveTextContent(/Zinnia|123456789|zinnia collection/);
    expectPrivate(audit);
  });

  it("distinguishes missing tags from an unrelated reference and recommends neither", () => {
    view();
    fillOwn();
    fillOther();
    enter(first, /^Теги/, "");
    click(submit);
    expect(screen.getByText(/Сопоставимых работ · 1 \/ 1/)).toHaveTextContent("из них с тегами · 0");
    expect(screen.getByText(/Сначала уточните пропущенные списки тегов/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /В черновик/ })).toBeNull();
    enter(first, /^Название/, "Mobile banking app");
    enter(first, /^Направления/, "UI/UX");
    enter(first, /^Теги/, "fintech, mobile design");
    click(repeat);
    expect(screen.getByText(/Сопоставимых работ · 0 \/ 1/)).toHaveTextContent("из них с тегами · 0");
    expect(screen.getByText("Исключено")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /В черновик/ })).toBeNull();
  });

  it("previews changes to an existing audit and keeps its description and omitted tags on acceptance", () => {
    const description = "Private note for Tandem";
    const revised = "Tandem — новая упаковка";
    view(audit);
    const set = (label: RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
    set(/^Название/, ownTitle);
    set(/^Направление/, "Packaging");
    set(/^Описание/, description);
    set(/^Теги/, ownTags);
    click("Проверить кейс");
    fireEvent.click(screen.getByRole("link", { name: "Сравнить с другими проектами" }));
    click("Начать новое сравнение с этими данными");
    expect(field(my, /^Название/)).toHaveValue(ownTitle);
    expect(field(my, /^Направления/)).toHaveValue("Packaging");
    expect(field(my, /^Теги/)).toHaveValue(ownTags);
    expect(document.body).not.toHaveTextContent(description);
    fillOther();
    enter(my, /^Название/, revised);
    enter(my, /^Направления/, "Упаковка");
    enter(my, /^Теги/, "");
    click(submit);
    click(send);
    expect(screen.getByRole("heading", { name: "Добавить к текущему кейсу?" })).toBeInTheDocument();
    expect(screen.getByText(/· Упаковка/)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Название/)).toHaveValue(ownTitle);
    expect(screen.getByLabelText(/^Направление/)).toHaveValue("Packaging");
    expect(document.body).not.toHaveTextContent(/Zinnia|123456789|zinnia collection/);
    click("Добавить к кейсу");
    expect(screen.getByLabelText(/^Название/)).toHaveValue(revised);
    expect(screen.getByLabelText(/^Направление/)).toHaveValue("Упаковка");
    expect(screen.getByLabelText(/^Описание/)).toHaveValue(description);
    expect(screen.getByLabelText(/^Теги/)).toHaveValue(ownTags);
    expectPrivate(audit);
  });

  it("reports failed export attempts and keeps the selected report available for manual copying", async () => {
    vi.mocked(copyText).mockResolvedValueOnce(false);
    vi.mocked(downloadDescription).mockImplementationOnce(() => { throw new Error("blocked"); });
    view();
    fillOwn();
    fillOther();
    const pending = vi.spyOn(window, "requestAnimationFrame").mockImplementation(() => 1);
    click(submit);
    click("Скопировать отчёт");
    const fallback = await screen.findByRole<HTMLTextAreaElement>("textbox", { name: "Отчёт" });
    expect(fallback).toHaveFocus();
    expect(pending).toHaveBeenCalled();
    for (const [run] of pending.mock.calls) run(0);
    pending.mockRestore();
    expect(fallback).toHaveFocus();
    expect(fallback.selectionEnd).toBe(fallback.value.length);
    expect(fallback.value).toContain(otherTitle);
    click("Скачать TXT");
    expect(screen.getByText(/Скачивание не началось/)).toBeInTheDocument();
    expect(events()).toEqual([[comparison, "check", "custom"]]);
    expectPrivate(comparison);
  });
});
