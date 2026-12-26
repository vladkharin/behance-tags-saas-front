import * as matching from "../utils/describeProject";
import { recordPickerStep } from "../services/pickerSteps";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { CaseWorkspace, useCaseWorkspace } from "../context/caseWorkspace";
import { ProjectAuditPage } from "../pages/ProjectAuditPage";
import { TagGeneratorPage } from "../pages/TagGeneratorPage";
import { directions } from "../data/tagGenerator";
import { i18n } from "../test/setup";
import { copyText } from "../utils/clipboard";
import { downloadTagJournal } from "../utils/tagGeneratorCsv";
import { recordCtaClick, recordTagGeneratorAction, recordCaseToolAction } from "../services/acquisition";

vi.mock("../context/ThemeContextInstance", () => ({
  useTheme: () => ({ theme: "light", toggleTheme: vi.fn() }),
}));
const auth = vi.hoisted(() => ({ isAuthenticated: false }));
vi.mock("../hooks/useAuth", () => ({ useAuth: () => auth }));
vi.mock("../services/acquisition", async original => ({
  ...await original<typeof import("../services/acquisition")>(),
  recordCaseToolAction: vi.fn().mockResolvedValue(undefined),
  recordCtaClick: vi.fn().mockResolvedValue(undefined),
  recordTagGeneratorAction: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("../services/pickerSteps", () => ({ recordPickerStep: vi.fn() }));
vi.mock("../utils/clipboard", () => ({ copyText: vi.fn() }));
vi.mock("../utils/tagGeneratorCsv", () => ({ downloadTagJournal: vi.fn() }));

const generator = "/behance-tag-generator";
const auditPath = "/behance-project-audit";
const mobile = ["mobile app design", "ui ux design", "ios design", "user flow", "dark mode ui"];

function CurrentUrl() {
  const { pathname, search, hash } = useLocation();
  return <output aria-label="URL">{pathname}{search}{hash}</output>;
}

function ReviewRoutes() {
  const workspace = useCaseWorkspace();
  const navigate = useNavigate();
  const { pathname, search, hash, state } = useLocation();
  return <CaseWorkspace.Provider value={workspace}>
    <Routes>
      <Route path={generator} element={<TagGeneratorPage />} />
      <Route path={auditPath} element={<ProjectAuditPage />} />
    </Routes>
    <button onClick={() => navigate(-1)}>Browser back</button>
    <button onClick={() => navigate(1)}>Browser forward</button>
    <code data-testid="location">{JSON.stringify([pathname, search, hash, state])}</code>
  </CaseWorkspace.Provider>;
}

function reviewView() {
  return render(<MemoryRouter initialEntries={[generator]}><ReviewRoutes /></MemoryRouter>);
}

function view(query = "?mode=manual") {
  render(<MemoryRouter initialEntries={[generator + query]}>
    <Routes>
      <Route path={generator} element={<TagGeneratorPage />} />
      <Route path="/auth" element={<p>Registration</p>} />
    </Routes>
    <CurrentUrl />
  </MemoryRouter>);
}

const button = (name: string | RegExp) => screen.getByRole("button", { name });
const tags = () => screen.queryAllByRole("button", { name: /^Удалить / })
  .map(element => element.getAttribute("aria-label")!.slice("Удалить ".length));

function add(phrase: string) {
  fireEvent.change(screen.getByRole("textbox", { name: "Свой тег" }), { target: { value: phrase } });
  fireEvent.click(button("Добавить"));
}

beforeEach(async () => {
  auth.isAuthenticated = false;
  vi.clearAllMocks();
  vi.mocked(copyText).mockResolvedValue(true);
  vi.mocked(downloadTagJournal).mockReturnValue(true);
  await i18n.changeLanguage("ru");
});
afterEach(async () => {
  cleanup();
  await i18n.changeLanguage("ru");
});

describe("TagGeneratorPage", () => {
  it.each(["ru", "en"])("restores edited generated tags only on the originating history entry in %s", async lang => {
    await i18n.changeLanguage(lang);
    const en = lang === "en";
    const project = en ? "Studio777 coffee packaging design" : "Studio777 дизайн упаковки кофе";
    const label = en ? "Project description" : "Описание проекта";
    const remove = en ? /^Remove / : /^Удалить /;
    const selected = () => screen.getAllByRole("button", { name: remove }).map(node => node.textContent);
    const custom = en ? "Custom tag" : "Свой тег";
    const click = (name: string) => fireEvent.click(button(name));
    const location = () => screen.getByTestId("location").textContent;
    reviewView();
    fireEvent.change(screen.getByLabelText(label), { target: { value: project } });
    click(en ? "Generate tags" : "Подобрать теги");
    fireEvent.click(screen.getAllByRole("button", { name: remove })[0]);
    fireEvent.change(screen.getByLabelText(custom), { target: { value: "private777" } });
    click(en ? "Add" : "Добавить");
    const expected = selected();
    expect(expected).toContain("private777");
    fireEvent.change(screen.getByLabelText(custom), { target: { value: "unfinished777" } });
    const actions = vi.mocked(recordTagGeneratorAction).mock.calls.length;
    click(en ? "Send tags to audit" : "Перенести теги в аудит");
    expect(location()).toBe(JSON.stringify([auditPath, "", "", null]));
    expect(screen.getByLabelText(en ? /^Tags/ : /^Теги/)).toHaveValue(expected.join(", "));
    expect(screen.queryByDisplayValue(project)).toBeNull();
    fireEvent.click(screen.getByRole("link", { name: en ? "Tags" : "Теги" }));
    expect(screen.getByLabelText(label)).toHaveValue("");
    expect(screen.queryAllByRole("button", { name: remove })).toHaveLength(0);
    click("Browser back");
    click("Browser back");
    expect(location()).toBe(JSON.stringify([generator, "", "", null]));
    expect(screen.getByLabelText(label)).toHaveValue(project);
    expect(screen.getByLabelText(custom)).toHaveValue("");
    expect(selected()).toEqual(expected);
    expect(recordTagGeneratorAction).toHaveBeenCalledTimes(actions);
    expect(JSON.stringify([localStorage, sessionStorage, vi.mocked(recordTagGeneratorAction).mock.calls]))
      .not.toMatch(/Studio777|private777|unfinished777/);
    click(en ? "Clear" : "Очистить");
    click("Browser forward");
    click("Browser back");
    expect(screen.getByLabelText(label)).toHaveValue("");
    expect(screen.queryAllByRole("button", { name: remove })).toHaveLength(0);
  });

  const sendBoth = "Перенести теги и описание в аудит";
  const trip = "Мобильное приложение для пересадок на вокзале Train777. Карточка платформы в Figma.";
  it.each(["ru","en"])("explicitly transfers the current brief, then checks two versions without leaking it (%s)", async lang => {
    await i18n.changeLanguage(lang);
    reviewView();
    const en = lang === "en";
    const text = en ? "Train777 mobile app for transfers. The platform card was designed in Figma." : trip;
    const label = en ? "Project description" : "Описание проекта";
    const send = en ? "Send tags and description to audit" : sendBoth;
    const type = (value:string)=>fireEvent.change(screen.getByLabelText(label),{target:{value}});
    const press = (name:string)=>fireEvent.click(button(name));
    type(text);
    press(en ? "Generate tags" : "Подобрать теги");
    type(text + "!");
    expect(button(send)).toBeDisabled();
    expect(button(en ? "Send tags to audit" : "Перенести теги в аудит")).toBeDisabled();
    press(en ? "Generate tags" : "Подобрать теги");
    press(send);
    expect(screen.getByTestId("location").textContent).toBe(JSON.stringify([auditPath,"","",null]));
    expect(screen.getByLabelText(en ? /^Description/ : /^Описание/)).toHaveValue(text+"!");
    expect(screen.getByLabelText<HTMLTextAreaElement>(en ? /^Tags/ : /^Теги/).value).toContain("mobile app design");
    expect(recordCaseToolAction).not.toHaveBeenCalled();
    press(en ? "Check project" : "Проверить кейс");
    fireEvent.change(screen.getByLabelText(en ? /^Title/ : /^Название/),{target:{value:"Train777 — mobile app"}});
    press(en ? "Check again" : "Проверить ещё раз");
    expect(vi.mocked(recordCaseToolAction).mock.calls).toEqual([[auditPath,"check","custom"],[auditPath,"recheck","custom"]]);
    expect(JSON.stringify([localStorage,sessionStorage,vi.mocked(recordTagGeneratorAction).mock.calls,
      vi.mocked(recordCaseToolAction).mock.calls,vi.mocked(recordCtaClick).mock.calls])).not.toContain("Train777");
  });

  it("previews a conflicting brief, preserves a cancelled audit and undoes accepted replacements", () => {
    reviewView();
    const press = (name:string)=>fireEvent.click(button(name));
    const send = (value:string)=>{
      fireEvent.change(screen.getByLabelText("Описание проекта"),{target:{value}});
      press("Подобрать теги");
      press(sendBoth);
    };
    send(trip);
    const previous = () => expect(screen.getByLabelText(/^Описание/)).toHaveValue(trip);
    const next = "Упаковка кофе для обжарщика.";
    press("Browser back");
    send(next);
    previous();
    expect(button("Проверить кейс")).toBeDisabled();
    press("Отмена");
    previous();
    press("Browser back");
    press(sendBoth);
    press("Добавить к кейсу");
    expect(screen.getByLabelText(/^Описание/)).toHaveValue(next);
    press("Вернуть предыдущие данные");
    previous();
  });

  it("keeps the sample separate even after a tag edit and never sends it in manual mode", () => {
    reviewView();
    fireEvent.click(button("Кофейня"));
    add("coffee beans");
    fireEvent.click(button(sendBoth));
    fireEvent.click(button("Проверить кейс"));
    expect(recordCaseToolAction).toHaveBeenLastCalledWith(auditPath,"check","example");
    fireEvent.click(button("Browser back"));
    fireEvent.click(button("Вручную"));
    expect(screen.queryByRole("button",{name:sendBoth})).toBeNull();
  });

  it("restores the manual discipline, project and latest custom selection without requiring a query", () => {
    reviewView();
    fireEvent.click(button("Вручную"));
    fireEvent.click(button("Брендинг"));
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "1" } });
    add("studio777");
    const chosen = tags();
    fireEvent.click(button("Перенести теги в аудит"));
    expect(screen.getByLabelText(/^Теги/)).toHaveValue(chosen.join(", "));
    fireEvent.click(button("Browser back"));
    expect(button("Вручную")).toHaveAttribute("aria-pressed", "true");
    expect(button("Брендинг")).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("combobox")).toHaveValue("1");
    expect(tags()).toEqual(chosen);
    fireEvent.click(button("Удалить studio777"));
    add("revision777");
    const revised = tags();
    fireEvent.click(button("Перенести теги в аудит"));
    fireEvent.click(button("Добавить к кейсу"));
    expect(screen.getByLabelText(/^Теги/)).toHaveValue(revised.join(", "));
    fireEvent.click(button("Browser back"));
    expect(tags()).toEqual(revised);
    expect(tags()).not.toContain("studio777");
  });

  it("ignores preselection, unchanged choices, unsubmitted text, duplicates and overflows", () => {
    view("?niche=ui-ux-design");
    fireEvent.click(button("UI/UX"));
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "0" } });
    fireEvent.click(button("Сбросить"));
    add("   ");
    add("iOS design");
    add("one, two, three, four, five, six");
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "private phrase" } });
    expect(recordTagGeneratorAction).not.toHaveBeenCalled();
    fireEvent.click(button("Добавить"));
    expect(recordTagGeneratorAction).toHaveBeenCalledExactlyOnceWith(generator, "edit", "manual");
  });

  it.each([
    ["direction", () => fireEvent.click(button("Брендинг"))],
    ["project", () => fireEvent.change(screen.getByRole("combobox"), { target: { value: "1" } })],
    ["detail", () => fireEvent.click(button("Android"))],
    ["removal", () => fireEvent.click(button("Удалить ios design"))],
  ] as const)("observes an intentional %s change", (_, choose) => {
    view();
    choose();
    expect(recordTagGeneratorAction).toHaveBeenCalledExactlyOnceWith(generator, "edit", "manual");
  });

  it("observes only completed clipboard writes and initiated downloads, even for an unedited preset", async () => {
    view("?niche=packaging-label");
    let finish!: (ok: boolean) => void;
    vi.mocked(copyText).mockReturnValueOnce(new Promise(resolve => { finish = resolve; }));
    fireEvent.click(button("Скопировать теги"));
    expect(recordTagGeneratorAction).not.toHaveBeenCalled();
    vi.mocked(recordTagGeneratorAction).mockRejectedValueOnce(new Error("offline"));
    await act(async () => { finish(true); });
    expect(screen.getByText("Теги скопированы")).toBeInTheDocument();
    expect(recordTagGeneratorAction).toHaveBeenCalledExactlyOnceWith(generator, "copy", "manual");
    vi.mocked(downloadTagJournal).mockReturnValueOnce(false);
    fireEvent.click(button("Скачать журнал CSV"));
    expect(recordTagGeneratorAction).toHaveBeenCalledTimes(1);
    fireEvent.click(button("Скачать журнал CSV"));
    expect(recordTagGeneratorAction).toHaveBeenCalledTimes(2);
    expect(recordTagGeneratorAction).toHaveBeenLastCalledWith(generator, "csv", "manual");
  });

  it("keeps multi-word phrases separate when pasting a column of tags", () => {
    view();
    const field = screen.getByRole("textbox", { name: "Свой тег" });
    fireEvent.paste(field, { clipboardData: { getData: () => "one two\r\n#three four\nIOS design" } });
    fireEvent.click(button("Добавить"));
    expect(tags()).toEqual([...mobile, "one two", "three four"]);
    expect(screen.queryByText(/Для примера выбраны/)).not.toBeInTheDocument();
  });

  it.each(directions)("opens ?niche=$slug and applies each project preset", direction => {
    view("?niche=" + direction.slug);
    const controls = screen.getByRole("group", { name: "Направление" });
    expect(within(controls).getAllByRole("button")).toHaveLength(directions.length + 1);
    expect(within(controls).getByRole("button", { name: direction.ru })).toHaveAttribute("aria-pressed", "true");
    const select = screen.getByRole("combobox", { name: "Тип проекта" });
    expect(within(select).getAllByRole("option")).toHaveLength(3);
    expect(select).toHaveDisplayValue(direction.projects[0].ru);
    for (const project of direction.projects) {
      const option = within(select).getByRole("option", { name: project.ru }) as HTMLOptionElement;
      fireEvent.change(select, { target: { value: option.value } });
      expect(select).toHaveDisplayValue(project.ru);
      const expected = [...project.base, ...project.details.slice(0, 3).map(([phrase]) => phrase)];
      expect(tags()).toEqual(expected);
      expect(new Set(expected).size).toBe(expected.length);
    }
    expect(recordCtaClick).not.toHaveBeenCalled();
  });

  it("falls back to UI/UX for an unknown niche and switches presets without mixing phrases", () => {
    view("?niche=unknown");
    expect(tags()).toEqual(mobile);
    fireEvent.click(button("Брендинг"));
    expect(tags()).toEqual(["visual identity", "branding", "logo design", "typography design", "brand guidelines"]);
    fireEvent.click(button("UI/UX"));
    expect(tags()).toEqual(mobile);
  });

  it("keeps the detail switch and its removable phrase in sync", () => {
    view();
    expect(button("Android")).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(button("Android"));
    expect(button("Android")).toHaveAttribute("aria-pressed", "true");
    expect(tags()).toContain("android app design");
    fireEvent.click(button("Удалить android app design"));
    expect(button("Android")).toHaveAttribute("aria-pressed", "false");
    expect(tags()).toEqual(mobile);
    fireEvent.click(button("iOS"));
    expect(tags()).not.toContain("ios design");
  });

  it("rejects manual duplicates, caps the list at ten and frees a slot after removal", () => {
    view();
    add(" ##Mobile  APP Design ");
    expect(screen.getByText("Повторяющиеся теги пропущены.")).toBeInTheDocument();
    add("My Project");
    add("My Project");
    expect(tags()).toEqual([...mobile, "My Project"]);
    for (const phrase of ["one", "two", "three", "four"]) add(phrase);
    const full = tags();
    expect(full).toHaveLength(10);
    add("overflow");
    expect(screen.getByText(/Можно выбрать до 10 тегов/)).toBeInTheDocument();
    fireEvent.click(button("Android"));
    expect(tags()).toEqual(full);
    fireEvent.click(button("Удалить My Project"));
    add("replacement");
    expect(tags()).toEqual([...full.filter(tag => tag !== "My Project"), "replacement"]);
  });

  it("normalizes pasted lists, skips case and Unicode duplicates and refuses a partial overflow", () => {
    view();
    add("#Café, cafe\u0301; #Coffee   Shop,  , MOBILE APP DESIGN");
    const selected = [...mobile, "Café", "Coffee Shop"];
    expect(tags()).toEqual(selected);
    expect(screen.getByText("Повторяющиеся теги пропущены.")).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Свой тег" })).toHaveValue("");
    add("one, two, three, four");
    expect(tags()).toEqual(selected);
    expect(screen.getByRole("textbox", { name: "Свой тег" })).toHaveValue("one, two, three, four");
  });

  it("keeps edits per project type and clears only submitted or switched-away input", () => {
    view();
    const input = screen.getByRole("textbox", { name: "Свой тег" });
    const select = screen.getByRole("combobox", { name: "Тип проекта" });
    const choose = (name: string) => {
      const option = within(select).getByRole("option", { name }) as HTMLOptionElement;
      fireEvent.change(select, { target: { value: option.value } });
    };
    add("custom theme, USER FLOW, Custom Theme, maps");
    expect(tags()).toEqual([...mobile, "custom theme", "maps"]);
    expect(input).toHaveValue("");
    fireEvent.change(input, { target: { value: "draft phrase" } });
    fireEvent.click(button("Android"));
    expect(input).toHaveValue("draft phrase");
    choose("Веб-приложение");
    expect(input).toHaveValue("");
    expect(tags()).not.toContain("custom theme");
    add("web filters");
    choose("Мобильное приложение");
    expect(tags()).toEqual([...mobile, "custom theme", "maps", "android app design"]);
    choose("Веб-приложение");
    expect(tags()).toContain("web filters");
  });

  it("isolates drafts and resets only the current preset", () => {
    view();
    add("mobile prototype");
    fireEvent.click(button("Брендинг"));
    add("stationery");
    expect(tags()).not.toContain("mobile prototype");
    fireEvent.click(button("UI/UX"));
    expect(tags()).toEqual([...mobile, "mobile prototype"]);
    fireEvent.click(button("Сбросить"));
    expect(tags()).toEqual(mobile);
    fireEvent.click(button("Брендинг"));
    expect(tags()).toContain("stationery");
  });

  it("disables copy and download for an empty list", () => {
    view();
    for (const phrase of mobile) fireEvent.click(button("Удалить " + phrase));
    expect(button("Скопировать теги")).toBeDisabled();
    expect(button("Скачать журнал CSV")).toBeDisabled();
    expect(copyText).not.toHaveBeenCalled();
    expect(downloadTagJournal).not.toHaveBeenCalled();
  });

  it("copies and exports only the current selection, without registering a CTA", async () => {
    view();
    fireEvent.click(button("Удалить ios design"));
    add("My Project");
    const selected = [...mobile.filter(tag => tag !== "ios design"), "My Project"];
    fireEvent.click(button("Скопировать теги"));
    await waitFor(() => expect(copyText).toHaveBeenCalledExactlyOnceWith(selected.join(", ")));
    fireEvent.click(button("Скачать журнал CSV"));
    expect(downloadTagJournal).toHaveBeenCalledExactlyOnceWith(selected, false);
    expect(screen.getByText("Запрошено скачивание CSV.")).toBeInTheDocument();
    vi.mocked(downloadTagJournal).mockReturnValueOnce(false);
    fireEvent.click(button("Скачать журнал CSV"));
    expect(screen.getByText(/Скачать не удалось/)).toBeInTheDocument();
    expect(recordCtaClick).not.toHaveBeenCalled();
  });

  it("offers a read-only manual fallback when the clipboard is unavailable", async () => {
    vi.mocked(copyText).mockResolvedValueOnce(false);
    view();
    fireEvent.click(button("Скопировать теги"));
    const fallback = await screen.findByDisplayValue(mobile.join(", "));
    expect(recordTagGeneratorAction).not.toHaveBeenCalled();
    expect(recordPickerStep).toHaveBeenCalledWith("copy_failed", "manual");
    expect(fallback.tagName).toBe("TEXTAREA");
    expect(fallback).toHaveAttribute("readonly");
    fireEvent.click(button("iOS"));
    expect(fallback).not.toBeInTheDocument();
  });

  it("ignores late clipboard feedback for a previous selection", async () => {
    let finish!: (ok: boolean) => void;
    vi.mocked(copyText).mockReturnValueOnce(new Promise(resolve => { finish = resolve; }));
    view();
    fireEvent.click(button("Скопировать теги"));
    expect(button("Скопировать теги")).toBeDisabled();
    fireEvent.click(button("Android"));
    await act(async () => { finish(false); });
    expect(screen.queryByRole("textbox", { name: "Список тегов" })).not.toBeInTheDocument();
    expect(button("Скопировать теги")).toBeEnabled();
  });

  it("keeps private tags, source parameters and niche out of registration and its event", () => {
    view("?niche=branding-identity&utm_source=private-source");
    add("private client name");
    expect(tags()).toContain("private client name");
    const link = screen.getByRole("link", { name: "Зарегистрироваться" });
    expect(link).toHaveAttribute("href", "/auth?mode=register");
    expect(recordCtaClick).not.toHaveBeenCalled();
    fireEvent.click(link);
    expect(screen.getByLabelText("URL").textContent).toBe("/auth?mode=register");
    expect(recordCtaClick).toHaveBeenCalledExactlyOnceWith(generator, "generator_register");
  });

  it("sends authenticated readers to their dashboard without a registration CTA", () => {
    auth.isAuthenticated = true;
    view();
    const links = screen.getAllByRole("link", { name: /В кабинет/ });
    for (const link of links) expect(link).toHaveAttribute("href", "/");
    expect(screen.queryByRole("link", { name: "Зарегистрироваться" })).not.toBeInTheDocument();
    expect(recordCtaClick).not.toHaveBeenCalled();
  });

  it("localizes the controls and selects the English journal without translating tags", async () => {
    await i18n.changeLanguage("en");
    view();
    expect(screen.getByRole("combobox", { name: "Project type" })).toHaveDisplayValue("Mobile app");
    fireEvent.click(button(/download.*csv/i));
    expect(downloadTagJournal).toHaveBeenCalledExactlyOnceWith(mobile, true);
  });
});

describe("TagGeneratorPage description mode", () => {
  const editor = () => screen.getByRole("textbox", { name: "Описание проекта" });
  const enter = (value: string) => fireEvent.change(editor(), { target: { value } });
  const generate = () => fireEvent.click(button("Подобрать теги"));

  it.each(["ru", "en"])("explains two real suggestions per example without making a selection (%s)", async lang => {
    await i18n.changeLanguage(lang);
    view("");
    const en = lang === "en";
    const section = screen.getByRole("region", { name: en ? "Behance tag examples" : "Примеры подбора тегов для Behance" });
    const cards = within(section).getAllByRole("article");
    expect(cards).toHaveLength(3);
    expect(within(section).queryByRole("button")).not.toBeInTheDocument();
    const examples = within(section).getAllByRole("link");
    expect(examples.map(link => link.getAttribute("href"))).toEqual([
      "/tags/ui-ux-design", "/tags/branding-identity", "/tags/web-design-landing",
    ]);
    for (const link of examples) {
      expect(link).toHaveAttribute("target", "_blank");
      expect(link).toHaveAttribute("rel", "noopener noreferrer");
      expect(link).toHaveAccessibleName(en ? /opens in a new tab/ : /в новой вкладке/);
    }
    expect(recordTagGeneratorAction).not.toHaveBeenCalled();
    const input = screen.getByRole("textbox", { name: en ? "Project description" : "Описание проекта" });
    expect(input).toHaveValue("");
    for (const card of cards) {
      const sample = within(card);
      const heading = sample.getByRole("heading", { level: 3 }).textContent!;
      const tags = sample.getAllByRole("listitem");
      expect(tags).toHaveLength(2);
      const [text, reason] = card.querySelectorAll("p");
      expect(reason.textContent!.length).toBeGreaterThan(30);
      fireEvent.click(button(heading));
      expect(input).toHaveValue(text.textContent);
      for (const tag of tags) {
        expect(tag).toHaveAttribute("lang", "en");
        expect(button((en ? "Remove " : "Удалить ") + tag.textContent)).toBeInTheDocument();
      }
    }
  });

  it("lets a visitor choose a real deliverable without writing a brief", () => {
    view("");
    fireEvent.click(button("Сайт"));
    expect(editor()).toHaveValue("Сайт");
    expect(tags()).toEqual(["web design"]);
    expect(vi.mocked(recordPickerStep).mock.calls).toEqual([
      ["quick", "description"], ["submit", "description"], ["result", "description"],
    ]);
  });

  it("distinguishes a technical failure from a miss and allows a retry", () => {
    view("");
    enter("Карта музея");
    const spy = vi.spyOn(matching, "describeProject").mockImplementationOnce(() => { throw new Error("offline"); });
    try { generate(); } finally { spy.mockRestore(); }
    expect(recordPickerStep).toHaveBeenLastCalledWith("failed", "description");
    expect(screen.getByRole("alert")).toHaveTextContent("ошибка подбора");
    expect(editor()).toHaveValue("Карта музея");
    generate();
    expect(tags()).toContain("map design");
    expect(recordPickerStep).toHaveBeenLastCalledWith("result", "description");
  });

  it("recovers from a miss without erasing the subject or sending it", async () => {
    view("");
    enter("Для кофейни Нептун");
    generate();
    expect(recordPickerStep).toHaveBeenLastCalledWith("unmatched", "description");
    fireEvent.click(button("Сайт"));
    expect(editor()).toHaveValue("Сайт. Для кофейни Нептун");
    expect(tags()).toEqual(["cafe website", "web design"]);
    expect(screen.queryByRole("alert")).toBeNull();
    fireEvent.click(button("Удалить web design"));
    add("coffee shop");
    fireEvent.click(button("Скопировать теги"));
    await waitFor(() => expect(copyText).toHaveBeenCalledWith("cafe website, coffee shop"));
    expect(recordPickerStep).toHaveBeenCalledWith("copy_request","description");
    expect(JSON.stringify(vi.mocked(recordPickerStep).mock.calls)).not.toMatch(/Нептун|coffee shop/);
    enter("непонятное");
    generate();
    expect(button("Скопировать теги")).toBeDisabled();
    expect(button("Скачать журнал CSV")).toBeDisabled();
  });

  it("explains unsupported links and keeps a custom list separate from the mobile app preset", () => {
    view("");
    generate();
    expect(recordPickerStep).toHaveBeenLastCalledWith("empty","description");
    enter("https://www.behance.net/gallery/12345/My-Web-Design");
    generate();
    expect(recordPickerStep).toHaveBeenLastCalledWith("link","description");
    expect(screen.getByRole("alert")).toHaveTextContent(/не открывает ссылки/);
    fireEvent.click(button("Ввести свои теги"));
    expect(tags()).toEqual([]);
    add("wayfinding, museum map");
    expect(tags()).toEqual(["wayfinding","museum map"]);
    fireEvent.click(button("UI/UX"));
    expect(tags()).toEqual(mobile);
    fireEvent.click(button("Свой список"));
    expect(tags()).toEqual(["wayfinding","museum map"]);
    fireEvent.click(button("По описанию"));
    expect(editor()).toHaveValue("https://www.behance.net/gallery/12345/My-Web-Design");
  });

  it("starts empty, validates missing and unknown descriptions, and recovers without a preset", () => {
    view("");
    expect(button("По описанию")).toHaveAttribute("aria-pressed", "true");
    expect(editor()).toHaveValue("");
    expect(tags()).toEqual([]);
    expect(button("Скопировать теги")).toBeDisabled();
    expect(button("Скачать журнал CSV")).toBeDisabled();
    enter("   ");
    generate();
    expect(screen.getByRole("alert")).toHaveTextContent(/Опишите проект/);
    expect(editor()).toHaveFocus();
    enter("Вчера проехали мимо парка");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    generate();
    expect(screen.getByRole("alert")).toHaveTextContent(/Не удалось подобрать теги/);
    expect(editor()).toHaveAttribute("aria-invalid", "true");
    expect(tags()).toEqual([]);
    expect(recordTagGeneratorAction).not.toHaveBeenCalled();
    enter("Логотип без градиентов");
    generate();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(tags()).toEqual(["logo design"]);
    expect(recordPickerStep).toHaveBeenLastCalledWith("result", "description");
    expect(recordTagGeneratorAction).not.toHaveBeenCalled();
  });

  it("keeps a private brief, evidence and custom tags out of telemetry and navigation", async () => {
    view("");
    expect(editor()).toHaveClass("ym-disable-keys");
    expect(editor().closest(".ym-hide-content")).not.toBeNull();
    expect(editor()).toHaveAttribute("autocomplete", "off");
    expect(editor()).toHaveAttribute("maxlength", "1500");
    enter("Частный проект NeptunX. Упаковка кофе с этикеткой без логотипа.");
    expect(recordTagGeneratorAction).not.toHaveBeenCalled();
    generate();
    expect(tags()).toEqual(expect.arrayContaining(["coffee packaging", "label design"]));
    expect(tags()).not.toContain("logo design");
    expect(screen.getByLabelText("URL").textContent).toBe(generator);
    generate();
    expect(recordPickerStep).toHaveBeenLastCalledWith("result", "description");
    expect(recordTagGeneratorAction).not.toHaveBeenCalled();
    fireEvent.click(button("Удалить label design"));
    add("Secret Client");
    expect(tags()).not.toContain("label design");
    expect(tags()).toContain("Secret Client");
    fireEvent.click(screen.getByText("Почему эти теги?"));
    expect(screen.getByText("«кофе»")).toBeInTheDocument();
    expect(screen.getByText("Добавлен вручную")).toBeInTheDocument();
    expect(screen.getByText("«кофе»").closest(".ym-hide-content")).not.toBeNull();
    const selection = tags();
    fireEvent.click(button("Скопировать теги"));
    await waitFor(() => expect(copyText).toHaveBeenCalledExactlyOnceWith(selection.join(", ")));
    fireEvent.click(button("Скачать журнал CSV"));
    expect(downloadTagJournal).toHaveBeenCalledExactlyOnceWith(selection, false);
    expect(vi.mocked(recordTagGeneratorAction).mock.calls).toEqual(
      ["edit", "edit", "copy", "csv"].map(action => [generator, action, "description"]),
    );
    expect(screen.getByLabelText("URL").textContent).toBe(generator);
    fireEvent.click(screen.getByRole("link", { name: "Зарегистрироваться" }));
    expect(recordCtaClick).toHaveBeenCalledExactlyOnceWith(generator, "generator_register");
    expect(screen.getByLabelText("URL").textContent).toBe("/auth?mode=register");
  });

  it.each([
    ["Приложение", "Мобильное приложение", "mobile banking"],
    ["Кофейня", "Айдентика кофейни", "cafe branding"],
    ["Магазин", "Интернет-магазин", "ecommerce website"],
  ])("turns the %s example into an editable, resettable set", (example, prefix, expected) => {
    view("");
    fireEvent.click(button(example));
    expect((editor() as HTMLTextAreaElement).value.startsWith(prefix)).toBe(true);
    const initial = tags();
    expect(initial).toContain(expected);
    fireEvent.click(button("Удалить " + expected));
    expect(tags()).not.toContain(expected);
    fireEvent.click(button("Сбросить"));
    expect(tags()).toEqual(initial);
  });

  it("distinguishes example actions from the submitted text and restores the correct mode", () => {
    view("");
    fireEvent.click(button("Кофейня"));
    expect(recordPickerStep).toHaveBeenLastCalledWith("result", "example");
    generate();
    fireEvent.click(button("Скачать журнал CSV"));
    expect(recordTagGeneratorAction).toHaveBeenLastCalledWith(generator, "csv", "example");
    enter("Дизайн этикетки для кофе");
    generate();
    expect(recordPickerStep).toHaveBeenLastCalledWith("result", "description");
    fireEvent.click(button("Прошлый набор"));
    fireEvent.click(button("Скачать журнал CSV"));
    expect(recordTagGeneratorAction).toHaveBeenLastCalledWith(generator, "csv", "example");
  });

  it("uses details of the recognised project as optional refinements", () => {
    view("");
    enter("Упаковка кофе");
    generate();
    expect(tags()).not.toContain("label design");
    fireEvent.click(screen.getByText("Уточнить детали проекта"));
    fireEvent.click(button("Этикетка"));
    expect(tags()).toContain("label design");
    expect(editor()).toHaveValue("Упаковка кофе");
    expect(button("По описанию")).toHaveAttribute("aria-pressed", "true");
  });

  it("preserves independent drafts, warns about stale results, and restores a previous edited set", () => {
    view("");
    enter("Фирменный стиль");
    generate();
    add("custom identity");
    const initial = tags();
    fireEvent.click(button("Вручную"));
    expect(tags()).toEqual(mobile);
    add("manual only");
    fireEvent.click(button("По описанию"));
    expect(editor()).toHaveValue("Фирменный стиль");
    expect(tags()).toEqual(initial);
    enter("???");
    generate();
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(tags()).toEqual(initial);
    expect(screen.getByText(/из прошлого описания/)).toBeInTheDocument();
    enter("Мобильное приложение для банка");
    fireEvent.keyDown(editor(), { key: "Enter", metaKey: true });
    expect(tags()).toContain("mobile banking");
    expect(tags()).not.toContain("custom identity");
    fireEvent.click(button("Прошлый набор"));
    expect(editor()).toHaveValue("Фирменный стиль");
    expect(tags()).toEqual(initial);
    expect(screen.queryByText(/из прошлого описания/)).not.toBeInTheDocument();
    fireEvent.click(button("Вручную"));
    expect(tags()).toEqual([...mobile, "manual only"]);
  });

  it("caps output at ten tags and makes space for an alternative after removal", () => {
    view("");
    enter("Mobile banking app for iOS and Android. Payment dashboard, charts, dark mode, Figma, wallet, user flows, onboarding, wireframes, icons, UI components, typography and money transfers.");
    generate();
    const first = tags();
    expect(first).toHaveLength(10);
    expect(new Set(first).size).toBe(10);
    const options = screen.getByText("Ещё варианты").parentElement!;
    const alternative = within(options).getAllByRole("button")[0];
    const label = alternative.textContent!;
    fireEvent.click(alternative);
    expect(tags()).toEqual(first);
    expect(screen.getByText(/Можно выбрать до 10 тегов/)).toBeInTheDocument();
    fireEvent.click(button("Удалить " + first[0]));
    fireEvent.click(button(label));
    expect(tags()).toEqual([...first.slice(1), label]);
  });

  it("supports English briefs and export without passing the brief to the journal", async () => {
    await i18n.changeLanguage("en");
    view("");
    const description = screen.getByRole("textbox", { name: "Project description" });
    fireEvent.change(description, { target: { value: "A private wordmark logo and lettering." } });
    fireEvent.click(button("Generate tags"));
    expect(button("Remove wordmark logo")).toBeInTheDocument();
    expect(button("Remove lettering")).toBeInTheDocument();
    const selected = screen.getAllByRole("button", { name: /^Remove / })
      .map(element => element.getAttribute("aria-label")!.slice("Remove ".length));
    fireEvent.click(button("Download CSV journal"));
    expect(downloadTagJournal).toHaveBeenCalledExactlyOnceWith(selected, true);
    expect(selected.join(",")).not.toContain("private");
  });
});
