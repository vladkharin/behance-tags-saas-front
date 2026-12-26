import { recordPickerStep } from "../services/pickerSteps";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { CaseWorkspace, useCaseWorkspace } from "../context/caseWorkspace";
import { DescriptionGeneratorPage } from "../pages/DescriptionGeneratorPage";
import { TagGeneratorPage } from "../pages/TagGeneratorPage";
import { TitleGeneratorPage } from "../pages/TitleGeneratorPage";
import { recordCaseToolAction, recordTagGeneratorAction } from "../services/acquisition";
import { i18n } from "../test/setup";
import { copyText } from "../utils/clipboard";

vi.mock("../context/ThemeContextInstance", () => ({
  useTheme: () => ({ theme: "light", toggleTheme: vi.fn() }),
}));
vi.mock("../hooks/useAuth", () => ({ useAuth: () => ({ isAuthenticated: false }) }));
vi.mock("../services/pickerSteps", () => ({ recordPickerStep: vi.fn() }));
vi.mock("../services/acquisition", async original => ({
  ...await original<typeof import("../services/acquisition")>(),
  recordCtaClick: vi.fn().mockResolvedValue(undefined),
  recordCaseToolAction: vi.fn().mockResolvedValue(undefined),
  recordTagGeneratorAction: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("../utils/clipboard", () => ({ copyText: vi.fn() }));

const titles = "/behance-title-generator";
const descriptions = "/behance-description-generator";
const tags = "/behance-tag-generator";

function WorkspaceRoutes() {
  const workspace = useCaseWorkspace();
  const { pathname, search, hash, state } = useLocation();
  const navigate = useNavigate();
  return <CaseWorkspace.Provider value={workspace}>
    <Routes>
      <Route path={titles} element={<TitleGeneratorPage />} />
      <Route path={descriptions} element={<DescriptionGeneratorPage />} />
      <Route path={tags} element={<TagGeneratorPage />} />
    </Routes>
    <code data-testid="route">{JSON.stringify([pathname, search, hash, state])}</code>
    <button onClick={() => navigate(-1)}>Back</button>
  </CaseWorkspace.Provider>;
}

function view(path = descriptions) {
  return render(<MemoryRouter initialEntries={[path]}><WorkspaceRoutes /></MemoryRouter>);
}

const button = (name: string) => screen.getByRole("button", { name });
const click = (name: string) => fireEvent.click(button(name));
const field = (name: string | RegExp) =>
  screen.getByRole<HTMLInputElement | HTMLTextAreaElement>("textbox", { name });
const enter = (label: string | RegExp, value: string) => fireEvent.change(field(label), { target: { value } });
const generate = "Составить описание";
const save = "Сохранить во вкладке";
const transfer = "Перенести описание в подбор тегов";
const customTitle = "NEON — мобильное приложение для банка";
const task = "показать расходы клиента по категориям";
const role = "Дизайнер интерфейса";
const process = "Проверила два варианта графиков на прототипе";
const result = "Собрала три экрана с фильтрами";
const edited = "Для NEON я спроектировала мобильное приложение для iOS.";

function createCustom() {
  enter(/^Задача/, task);
  enter(/^Моя роль/, role);
  enter(/^Процесс/, process);
  enter(/^Результат/, result);
  click(generate);
}

function expectPrivateRoute(path: string) {
  const route = screen.getByTestId("route").textContent!;
  expect(JSON.parse(route).slice(0, 3)).toEqual([path, "", ""]);
  for (const value of ["NEON", task, role, process, result, edited]) {
    expect(route).not.toContain(value);
    expect(route).not.toContain(encodeURIComponent(value));
  }
}

beforeEach(async () => {
  vi.clearAllMocks();
  vi.mocked(copyText).mockResolvedValue(true);
  await i18n.changeLanguage("ru");
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  sessionStorage.clear();
});

describe("DescriptionGeneratorPage", () => {
  const article = descriptions + "?utm_source=dsgners&utm_medium=article&utm_campaign=beranked-schedule-p06-202612";
  it.each(["ru","en"])("keeps the timetable walkthrough optional and separate from real drafts (%s)", async lang => {
    await i18n.changeLanguage(lang);
    const en = lang === "en";
    view(article + "&beranked_qa=1");
    const start = en ? "Try the article example" : "Разобрать пример из статьи";
    const own = en ? "Set example aside and start my project" : "Отложить пример и начать свой проект";
    const decision = en ? "Explain why room 204 stayed" : "Объяснить, зачем оставили 204-й";
    const edit = en ? "Process text" : "Текст о процессе";
    expect(recordCaseToolAction).not.toHaveBeenCalled();
    click(start);
    expect(recordCaseToolAction).toHaveBeenLastCalledWith(descriptions,"generate","example");
    const original = field(edit).value;
    click(decision);
    expect(field(edit).value).toContain(en ? "because" : "потому что");
    click(en ? "Reset paragraph" : "Вернуть абзац");
    expect(field(edit).value).toBe(original);
    click(decision);
    click(en ? "Save in tab" : save);
    expect(recordCaseToolAction).toHaveBeenLastCalledWith(descriptions,"save","example");
    click(own);
    expect(field(en ? /^Task/ : /^Задача/).value).toBe("");
    enter(en ? /^Task/ : /^Задача/,task);
    expect(screen.queryByRole("button",{name:start})).toBeNull();
    expect((button(en ? "Try this example" : "Разобрать пример") as HTMLButtonElement).disabled).toBe(true);
    expect(field(en ? /^Task/ : /^Задача/).value).toBe(task);
    const undo = en ? "Undo replacement" : "Вернуть предыдущую версию";
    click(undo);
    expect(field(edit).value).toContain(en ? "because" : "потому что");
    click(undo);
    expect(field(en ? /^Task/ : /^Задача/).value).toBe(task);
  });
  it("keeps personal edits and ignores duplicate campaign markers", () => {
    view(article + "&utm_source=dsgners");
    expect(screen.queryByText("Разобрать пример из статьи")).toBeNull();
    click("Расписание");
    enter("Текст о процессе",edited);
    expect(button("Отложить пример и начать свой проект")).toBeTruthy();
    expect(screen.queryByText("Объяснить, зачем оставили 204-й")).toBeNull();
    enter(/^Процесс/,process);
    click(generate);
    expect(recordCaseToolAction).toHaveBeenLastCalledWith(descriptions,"generate","example");
    createCustom();
    expect(recordCaseToolAction).toHaveBeenLastCalledWith(descriptions,"generate","example");
    click("Отложить пример и начать свой проект");
    createCustom();
    expect(recordCaseToolAction).toHaveBeenLastCalledWith(descriptions,"generate","custom");
  });
  it.each(["ru", "en"])("returns from the title tool with unfinished facts and only a router key (%s)", async language => {
    await i18n.changeLanguage(language);
    const en = language === "en";
    view();
    const projectTitle = en ? /^Project title/ : /^Название проекта/;
    const taskLabel = en ? "Task" : "Задача";
    const roleLabel = en ? "My role" : "Моя роль";
    enter(projectTitle, "NEON original");
    enter(taskLabel, task);
    enter(roleLabel, role);
    fireEvent.click(screen.getByRole("link", { name: en ? "Find a title" : "Подобрать название" }));
    expect(JSON.parse(screen.getByTestId("route").textContent!)).toEqual([titles, "", "", { caseWritingKey: "default" }]);
    click(en ? "Coffee" : "Кофе");
    enter(en ? /^Final title/ : /^Итоговое название/, customTitle);
    click(en ? "Use this title in a description" : "Перенести название в описание");
    expectPrivateRoute(descriptions);
    expect(JSON.parse(screen.getByTestId("route").textContent!)[3]).toEqual({
      caseWritingKey: "default", caseTitleKey: expect.any(String),
    });
    expect(field(taskLabel)).toHaveValue(task);
    expect(field(roleLabel)).toHaveValue(role);
    expect(field(projectTitle)).toHaveValue("NEON original");
    expect(screen.getByRole("group", { name: en ? "Proposed title" : "Предложенное название" })).toHaveFocus();
    click(en ? "Apply title only" : "Применить только название");
    expect(field(projectTitle)).toHaveValue(customTitle);
    expect(field(taskLabel)).toHaveValue(task);
    expect(field(roleLabel)).toHaveValue(role);
    expect(sessionStorage.length).toBe(0);
    for (const value of ["NEON", task, role]) {
      expect(JSON.stringify(localStorage)).not.toContain(value);
      expect(JSON.stringify(vi.mocked(recordCaseToolAction).mock.calls)).not.toContain(value);
    }
    click(en ? "Clear" : "Очистить");
    expect(field(projectTitle)).toHaveValue("");
    expect(screen.queryByRole("button", { name: en ? "Undo replacement" : "Вернуть предыдущую версию" })).toBeNull();
    click("Back");
    click("Back");
    expect(field(taskLabel)).toHaveValue("");
    expect(field(roleLabel)).toHaveValue("");
  });

  it("can keep the original title and preserve handwritten edits when a replacement is accepted", () => {
    view();
    enter(/^Название проекта/, "NEON original");
    createCustom();
    enter("Текст о задаче", edited);
    function offerTitle() {
      fireEvent.click(screen.getByRole("link", { name: "Подобрать название" }));
      click("Банк");
      enter(/^Итоговое название/, customTitle);
      click("Перенести название в описание");
    }
    offerTitle();
    click("Оставить как есть");
    expect(field(/^Название проекта/)).toHaveValue("NEON original");
    expect(field("Текст о задаче")).toHaveValue(edited);
    offerTitle();
    click("Применить только название");
    expect(field(/^Название проекта/)).toHaveValue(customTitle);
    expect(field("Текст о задаче")).toHaveValue(edited);
    expect(button(transfer)).toBeEnabled();
    click(transfer);
    expect(field("Описание проекта").value).toContain(edited);
    expect(field("Описание проекта").value).toContain(customTitle);
    click("Back");
    expect(field("Текст о задаче")).toHaveValue(edited);
    expect(screen.queryByRole("button", { name: "Применить только название" })).toBeNull();
  });

  it("starts fresh when sending another title from an old link after clearing a description", () => {
    view();
    enter("Задача", task);
    fireEvent.click(screen.getByRole("link", { name: "Подобрать название" }));
    click("Кофе");
    click("Перенести название в описание");
    click("Очистить");
    click("Back");
    enter(/^Итоговое название/, customTitle);
    click("Перенести название в описание");
    expect(field(/^Название проекта/)).toHaveValue(customTitle);
    expect(field("Задача")).toHaveValue("");
    expect(screen.queryByRole("button", { name: "Применить только название" })).toBeNull();
    expect(JSON.parse(screen.getByTestId("route").textContent!)[3]).toEqual({ caseTitleKey: expect.any(String) });
  });

  it("restores unfinished facts after leaving title selection with Back", () => {
    view();
    enter("Задача", task);
    fireEvent.click(screen.getByRole("link", { name: "Подобрать название" }));
    click("Back");
    expect(field("Задача")).toHaveValue(task);
    expect(field(/^Название проекта/)).toHaveValue("");
    expect(sessionStorage.length).toBe(0);
  });

  it.each(["ru", "en"])("restores explicitly saved text instead of the earlier transfer (%s)", async language => {
    await i18n.changeLanguage(language);
    const en = language === "en";
    view();
    enter(en ? "Task" : "Задача", "Make expenses easier to review");
    enter(en ? "My role" : "Моя роль", "Product designer");
    click(en ? "Write description" : generate);
    click(en ? "Use this description to find tags" : transfer);
    click("Back");
    const taskText = en ? "Task text" : "Текст о задаче";
    enter(taskText, edited);
    click(en ? "Save in tab" : save);
    fireEvent.click(screen.getByRole("link", { name: en ? "Tag generator" : "Подбор тегов" }));
    fireEvent.click(screen.getByRole("link", { name: en ? "Description" : "Описание" }));
    expect(field(taskText)).toHaveValue(edited);
    expectPrivateRoute(descriptions);
  });

  it("passes edited title and description through the three tools without putting content in history or analytics", () => {
    view(titles);
    fireEvent.change(screen.getByLabelText("Что вы сделали?"), { target: { value: "Мобильное приложение" } });
    enter(/^Бренд или проект/, "NEON");
    click("Предложить названия");
    enter(/^Итоговое название/, customTitle);
    click("Перенести название в описание");
    expectPrivateRoute(descriptions);
    expect(field(/^Название проекта/)).toHaveValue(customTitle);
    expect(field(/^Задача/)).toHaveValue("");
    expect(field(/^Задача/)).toHaveFocus();
    createCustom();
    enter("Текст о задаче", edited);
    click(transfer);
    expectPrivateRoute(tags);
    expect(field("Описание проекта")).toHaveFocus();
    expect(field("Описание проекта").value).toContain(customTitle);
    expect(field("Описание проекта").value).toContain(edited);
    expect(recordTagGeneratorAction).not.toHaveBeenCalled();
    click("Подобрать теги");
    expect(button("Удалить ios design")).toBeInTheDocument();
    expect(vi.mocked(recordCaseToolAction).mock.calls).toEqual([
      [titles, "generate", "custom"], [titles, "to_description", "custom"],
      [descriptions, "generate", "custom"], [descriptions, "to_tags", "custom"],
    ]);
    expect(recordTagGeneratorAction).not.toHaveBeenCalled();
    expect(recordPickerStep).toHaveBeenLastCalledWith("result", "description");
    expect(sessionStorage.length).toBe(0);
    expect(JSON.stringify(localStorage)).not.toContain("NEON");
    click("Back");
    expect(field(/^Название проекта/)).toHaveValue(customTitle);
    expect(field("Текст о задаче")).toHaveValue(edited);
    expect(button("Скопировать")).toBeEnabled();
    click("Back");
    expect(field(/^Итоговое название/)).toHaveValue(customTitle);
  });

  it("starts a fresh description for a new title and restores the correct earlier project on Back", () => {
    view();
    createCustom();
    enter("Текст о задаче", edited);
    click(transfer);
    fireEvent.click(screen.getByRole("link", { name: "Названия" }));
    click("Кофе");
    const newTitle = field(/^Итоговое название/).value;
    click("Перенести название в описание");
    expect(field(/^Название проекта/)).toHaveValue(newTitle);
    expect(field(/^Задача/)).toHaveValue("");
    expect(screen.queryByLabelText("Текст о задаче")).toBeNull();
    enter(/^Задача/, "Различать сорта кофе по этикетке");
    enter(/^Моя роль/, "Дизайнер упаковки");
    click(generate);
    click(transfer);
    expect(field("Описание проекта").value).toContain(newTitle);
    expect(field("Описание проекта").value).not.toContain(edited);
    click("Back");
    expect(field(/^Название проекта/)).toHaveValue(newTitle);
    click("Back");
    click("Back");
    expect(field("Описание проекта").value).toContain(edited);
    click("Back");
    expect(field("Текст о задаче")).toHaveValue(edited);
  });

  it("starts empty and requires a task and a second fact before reporting generation", () => {
    view();
    expect(field(/^Задача/)).toHaveValue("");
    expect(screen.queryByLabelText("Текст о задаче")).toBeNull();
    click(generate);
    expect(field(/^Задача/)).toHaveFocus();
    enter(/^Моя роль/, role);
    click(generate);
    enter(/^Моя роль/, "");
    enter(/^Название проекта/, customTitle);
    enter(/^Задача/, task);
    click(generate);
    expect(field(/^Моя роль/)).toHaveFocus();
    for (const invalid of ["...", task, "user@example.com", "https://example.com"]) {
      enter(/^Результат/, invalid);
      click(generate);
    }
    expect(screen.queryByLabelText("Текст о задаче")).toBeNull();
    expect(recordCaseToolAction).not.toHaveBeenCalled();
  });

  it.each([
    [/^Моя роль/, role, "Текст о роли"],
    [/^Процесс/, process, "Текст о процессе"],
    [/^Результат/, result, "Текст о результате"],
  ] as const)("accepts a task and %s without inventing other facts", (label, fact, output) => {
    view();
    enter(/^Задача/, task);
    enter(label, fact);
    click(generate);
    expect(field("Текст о задаче").value).toContain(task);
    expect(field(output).value).toContain(fact);
    for (const other of ["Текст о роли", "Текст о процессе", "Текст о результате"]) {
      if (other !== output) expect(screen.queryByLabelText(other)).toBeNull();
    }
    expect(recordCaseToolAction).toHaveBeenCalledWith(descriptions, "generate", "custom");
  });

  it("keeps manual edits on repeat generation, format switches and copy", async () => {
    view();
    createCustom();
    expect(button("Подробно")).toHaveAttribute("aria-pressed", "true");
    const adjustedRole = "Я отвечала за навигацию в приложении.";
    enter("Текст о задаче", edited);
    enter("Текст о роли", adjustedRole);
    click(generate);
    expect(field("Текст о задаче")).toHaveValue(edited);
    expect(field("Текст о роли")).toHaveValue(adjustedRole);
    click("Кратко");
    expect(button("Кратко")).toHaveAttribute("aria-pressed", "true");
    await act(async () => { click("Скопировать"); });
    const [short] = vi.mocked(copyText).mock.calls[0];
    expect(short).toContain(edited);
    expect(short).toContain(result);
    expect(short).not.toContain(adjustedRole);
    expect(short).not.toContain(process);
    click("Подробно");
    expect(field("Текст о задаче")).toHaveValue(edited);
    await act(async () => { click("Скопировать"); });
    expect(recordCaseToolAction).toHaveBeenLastCalledWith(descriptions, "copy", "custom");
    const [text] = vi.mocked(copyText).mock.calls[1];
    expect(text).toContain(edited);
    expect(text).toContain(adjustedRole);
    expect(text).not.toContain(task);
  });

  it("blocks stale actions after a fact changes until the new description is generated", () => {
    view();
    createCustom();
    enter("Текст о задаче", edited);
    const update = "Подготовила интерактивный прототип";
    enter(/^Результат/, update);
    for (const action of ["Скопировать", save, "Скачать TXT", transfer]) expect(button(action)).toBeDisabled();
    expect(recordCaseToolAction).toHaveBeenCalledTimes(1);
    click(generate);
    expect(field("Текст о результате").value).toContain(update);
    expect(field("Текст о задаче")).toHaveValue(edited);
    expect(button("Скопировать")).toBeEnabled();
  });

  it("restores edited sections only after opening the saved draft and deletes the tab copy", () => {
    const first = view();
    createCustom();
    enter("Текст о задаче", edited);
    expect(sessionStorage.length).toBe(0);
    click(save);
    expect(recordCaseToolAction).toHaveBeenLastCalledWith(descriptions, "save", "custom");
    expect(JSON.stringify(localStorage)).not.toContain("NEON");
    first.unmount();
    view();
    expect(field(/^Задача/)).toHaveValue("");
    click("Открыть черновик");
    expect(field(/^Задача/)).toHaveValue(task);
    expect(field("Текст о задаче")).toHaveValue(edited);
    expect(button("Скопировать")).toBeEnabled();
    click("Удалить черновик");
    expect(screen.queryByRole("button", { name: "Открыть черновик" })).toBeNull();
    expect(sessionStorage.length).toBe(0);
    expect(field("Текст о задаче")).toHaveValue(edited);
  });

  it("keeps the editor usable and reports no success when clipboard and storage are denied", async () => {
    vi.stubGlobal("sessionStorage", {
      getItem: () => null,
      setItem: () => { throw new Error("blocked"); },
    });
    vi.mocked(copyText).mockResolvedValueOnce(false);
    view();
    createCustom();
    enter("Текст о задаче", edited);
    await act(async () => { click("Скопировать"); });
    expect(copyText).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("status")).toHaveTextContent(/вручную/);
    click(save);
    expect(screen.getByRole("status")).toHaveTextContent(/хранилище/);
    expect(screen.queryByRole("button", { name: "Открыть черновик" })).toBeNull();
    expect(vi.mocked(recordCaseToolAction).mock.calls).toEqual([[descriptions, "generate", "custom"]]);
    expect(field("Текст о задаче")).toHaveValue(edited);
    expect(button(transfer)).toBeEnabled();
  });

  it("distinguishes built-in examples from custom descriptions up to the tag editor", () => {
    view();
    click("Кофе");
    const coffee = field("Текст о задаче").value;
    click("Банк");
    expect(field("Текст о задаче").value).not.toBe(coffee);
    click(transfer);
    expect(recordCaseToolAction).toHaveBeenLastCalledWith(descriptions, "to_tags", "example");
    click("Подобрать теги");
    expect(recordPickerStep).toHaveBeenLastCalledWith("result", "example");
    enter("Описание проекта", edited);
    click("Подобрать теги");
    expect(recordPickerStep).toHaveBeenLastCalledWith("result", "description");
  });

  it("can undo an example replacement without discarding edited copy", () => {
    view();
    createCustom();
    enter("Текст о задаче", edited);
    click("Кофе");
    expect(field("Текст о задаче").value).not.toContain("NEON");
    click("Вернуть предыдущую версию");
    expect(field("Текст о задаче")).toHaveValue(edited);
    expect(field(/^Задача/)).toHaveValue(task);
    click(transfer);
    expect(recordCaseToolAction).toHaveBeenLastCalledWith(descriptions, "to_tags", "custom");
  });

  it("offers a brief transfer instead of silently truncating long text", () => {
    view();
    createCustom();
    const longProcess = (process + ". ").repeat(36);
    enter("Текст о процессе", longProcess);
    expect(button(transfer)).toBeDisabled();
    expect(screen.getByText(/1 500 символов/)).toBeInTheDocument();
    expect(button("Скачать TXT")).toBeEnabled();
    click("Кратко");
    click(transfer);
    expect(field("Описание проекта").value).toContain(result);
    expect(field("Описание проекта").value).not.toContain(process);
    click("Back");
    expect(button("Кратко")).toHaveAttribute("aria-pressed", "true");
    click("Подробно");
    expect(field("Текст о процессе")).toHaveValue(longProcess);
  });

  it("lets an English user edit the generated text and send it to the tag picker", async () => {
    await i18n.changeLanguage("en");
    view();
    enter("Task", "Help customers compare their expenses");
    enter("My role", "product designer");
    click("Write description");
    expect(field("Task text").value).toContain("compare their expenses");
    expect(field("Role text").value).toContain("product designer");
    const sentence = "I designed a mobile banking app for iOS.";
    enter("Task text", sentence);
    click("Use this description to find tags");
    expect(field("Project description").value).toContain(sentence);
    expect(recordCaseToolAction).toHaveBeenLastCalledWith(descriptions, "to_tags", "custom");
  });

  it("downloads a local text file and records only successful requests", () => {
    vi.useFakeTimers();
    const create = vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:description");
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
    const clicked: HTMLAnchorElement[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementationOnce(() => {
      throw new Error("blocked");
    }).mockImplementation(function (this: HTMLAnchorElement) { clicked.push(this); });
    view();
    createCustom();
    click("Скачать TXT");
    expect(screen.getByRole("status")).toHaveTextContent(/Скачать не удалось/);
    expect(recordCaseToolAction).toHaveBeenCalledTimes(1);
    click("Скачать TXT");
    expect(create).toHaveBeenLastCalledWith(expect.objectContaining({ type: expect.stringMatching(/^text\/plain/) }));
    expect(clicked).toHaveLength(1);
    const [anchor] = clicked;
    expect(anchor.download).toMatch(/\.txt$/i);
    expect(anchor.isConnected).toBe(false);
    expect(recordCaseToolAction).toHaveBeenLastCalledWith(descriptions, "download", "custom");
    vi.runOnlyPendingTimers();
  });
});
