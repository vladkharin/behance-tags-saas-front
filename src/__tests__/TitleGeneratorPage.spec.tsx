import { recordPickerStep } from "../services/pickerSteps";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { CaseWorkspace, useCaseWorkspace } from "../context/caseWorkspace";
import { TagGeneratorPage } from "../pages/TagGeneratorPage";
import { TitleGeneratorPage } from "../pages/TitleGeneratorPage";
import { recordCaseToolAction, recordTagGeneratorAction } from "../services/acquisition";
import { i18n } from "../test/setup";
import { copyText } from "../utils/clipboard";
import { readTitleDraft } from "../utils/titleSession";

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
const tags = "/behance-tag-generator";

function WorkspaceRoutes() {
  const workspace = useCaseWorkspace();
  const { pathname, search, hash, state } = useLocation();
  const navigate = useNavigate();
  return <CaseWorkspace.Provider value={workspace}>
    <Routes>
      <Route path={titles} element={<TitleGeneratorPage />} />
      <Route path={tags} element={<TagGeneratorPage />} />
    </Routes>
    <code data-testid="route">{JSON.stringify([pathname, search, hash, state])}</code>
    <button onClick={() => navigate(-1)}>Back</button>
  </CaseWorkspace.Provider>;
}

function view() {
  return render(<MemoryRouter initialEntries={[titles]}><WorkspaceRoutes /></MemoryRouter>);
}

const button = (name: string | RegExp) => screen.getByRole("button", { name });
const click = (name: string | RegExp) => fireEvent.click(button(name));
const enter = (label: string | RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const finalTitle = () => screen.getByLabelText<HTMLTextAreaElement>(/^Итоговое название/);
const generate = () => click("Предложить названия");
const transfer = "Перенести название в подбор тегов";
const save = "Сохранить во вкладке";
const custom = "NEON — мобильное приложение для iOS";
function createCustom() {
  enter("Что вы сделали?", "Мобильное приложение");
  enter(/^Бренд или проект/, "NEON");
  enter("Продукт или сфера", "Банк");
  generate();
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
  sessionStorage.clear();
});

describe("TitleGeneratorPage", () => {
  it.each(["ru", "en"])("restores edited variants after trying examples and forgets undo on clear (%s)", async language => {
    await i18n.changeLanguage(language);
    const en = language === "en";
    view();
    enter(en ? "What did you design?" : "Что вы сделали?", "Mobile app");
    enter(en ? /^Brand or project/ : /^Бренд или проект/, "NEON");
    click(en ? "Generate titles" : "Предложить названия");
    const field = en ? /^Final title/ : /^Итоговое название/;
    enter(field, "NEON — my first wording");
    click(en ? /^Work / : /^Работа /);
    enter(field, "NEON — my second wording");
    click(en ? "Coffee" : "Кофе");
    expect(screen.getByLabelText(field)).not.toHaveValue("NEON — my second wording");
    click(en ? "Fashion" : "Одежда");
    const undo = en ? "Undo replacement" : "Вернуть предыдущую версию";
    click(undo);
    click(undo);
    expect(screen.getByLabelText(field)).toHaveValue("NEON — my second wording");
    click(en ? /^Brand / : /^Бренд /);
    expect(screen.getByLabelText(field)).toHaveValue("NEON — my first wording");
    expect(sessionStorage.length).toBe(0);
    click(en ? "Coffee" : "Кофе");
    click(en ? "Clear" : "Очистить");
    expect(screen.queryByRole("button", { name: undo })).not.toBeInTheDocument();
    expect(screen.queryByLabelText(field)).toBeNull();
  });

  it("allows undo after a sample replaced an unfinished brief", () => {
    view();
    enter(/^Бренд или проект/, "NEON");
    click("Кофе");
    click("Вернуть предыдущую версию");
    expect(screen.getByLabelText(/^Бренд или проект/)).toHaveValue("NEON");
    expect(screen.queryByLabelText(/^Итоговое название/)).toBeNull();
  });

  it("can undo selecting the same example over an unfinished change to the brief", () => {
    view();
    click("Кофе");
    enter(/^Бренд или проект/, "My coffee shop");
    click("Кофе");
    click("Вернуть предыдущую версию");
    expect(screen.getByLabelText(/^Бренд или проект/)).toHaveValue("My coffee shop");
  });

  it.each(["ru", "en"])("shows the latest explicit save after a tag transfer and a new visit (%s)", async language => {
    await i18n.changeLanguage(language);
    const en = language === "en";
    view();
    click(en ? "Coffee" : "Кофе");
    const field = en ? /^Final title/ : /^Итоговое название/;
    enter(field, "My original coffee packaging");
    click(en ? "Use this title to find tags" : transfer);
    click("Back");
    enter(field, "My revised coffee packaging");
    click(en ? "Save in tab" : save);
    fireEvent.click(screen.getByRole("link", { name: en ? "Tag generator" : "Подбор тегов" }));
    fireEvent.click(screen.getByRole("link", { name: en ? "Title generator" : "Названия" }));
    expect(screen.getByLabelText(field)).toHaveValue("My revised coffee packaging");
    expect(screen.getByTestId("route")).not.toHaveTextContent("My revised coffee packaging");
  });

  it("transfers only the edited title to the real tag picker and restores it on Back", () => {
    view();
    createCustom();
    click(/^Работа /);
    enter(/^Итоговое название/, custom);
    click(transfer);
    expect(screen.getByTestId("route").textContent).toBe(JSON.stringify([tags, "", "", { caseTitleKey: "default" }]));
    expect(screen.getByLabelText("Описание проекта")).toHaveValue(custom);
    expect(recordTagGeneratorAction).not.toHaveBeenCalled();
    click("Подобрать теги");
    expect(button("Удалить ios design")).toBeInTheDocument();
    expect(vi.mocked(recordCaseToolAction).mock.calls).toEqual([
      [titles, "generate", "custom"], [titles, "to_tags", "custom"],
    ]);
    expect(recordTagGeneratorAction).not.toHaveBeenCalled();
    expect(recordPickerStep).toHaveBeenLastCalledWith("result", "description");
    expect(sessionStorage.length).toBe(0);
    expect(JSON.stringify(localStorage)).not.toContain("NEON");
    click("Back");
    expect(finalTitle()).toHaveValue(custom);
    expect(button(/^Работа /)).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByLabelText(/^Бренд или проект/)).toHaveValue("NEON");
    fireEvent.click(screen.getByRole("link", { name: "Подбор тегов" }));
    expect(screen.getByLabelText("Описание проекта")).toHaveValue("");
    fireEvent.click(screen.getByRole("link", { name: "Названия" }));
    expect(finalTitle()).toHaveValue(custom);
    click("Очистить");
    expect(screen.getByLabelText("Что вы сделали?")).toHaveFocus();
    fireEvent.click(screen.getByRole("link", { name: "Подбор тегов" }));
    click("Back");
    expect(screen.queryByLabelText(/^Итоговое название/)).not.toBeInTheDocument();
    expect(screen.getByLabelText(/^Бренд или проект/)).toHaveValue("");
  });

  it("restores each transferred title from its own history entry and clears old transfers", () => {
    view();
    createCustom();
    enter(/^Итоговое название/, custom);
    click(transfer);
    expect(screen.getByLabelText("Описание проекта")).toHaveFocus();
    fireEvent.click(screen.getByRole("link", { name: "Названия" }));
    click("Кофе");
    const coffee = finalTitle().value;
    expect(coffee).not.toBe(custom);
    click(transfer);
    expect(screen.getByLabelText("Описание проекта")).toHaveValue(coffee);
    expect(screen.getByTestId("route")).not.toHaveTextContent(coffee);
    click("Back");
    expect(finalTitle()).toHaveValue(coffee);
    click("Back");
    expect(screen.getByLabelText("Описание проекта")).toHaveValue(custom);
    click("Back");
    expect(finalTitle()).toHaveValue(custom);
    click("Очистить");
    expect(screen.queryByLabelText(/^Итоговое название/)).toBeNull();
  });

  it("follows the interface language on an untouched form and respects the explicit title language", async () => {
    view();
    const header = within(screen.getByRole("banner"));
    fireEvent.click(header.getByRole("button", { name: "EN" }));
    const language = within(await screen.findByRole("group", { name: "Title language" }));
    expect(language.getByRole("button", { name: "EN" })).toHaveAttribute("aria-pressed", "true");
    click("Banking");
    expect(screen.getByLabelText(/^Final title/)).toHaveValue("Linea — Mobile Banking App Design");
    fireEvent.click(header.getByRole("button", { name: "RU" }));
    expect(await screen.findByLabelText(/^Итоговое название/)).toHaveValue("Linea — Mobile Banking App Design");
  });

  it("focuses the first error about missing detail once it mounts", () => {
    view();
    enter("Что вы сделали?", "Мобильное приложение");
    generate();
    expect(screen.getByRole("alert")).toHaveFocus();
  });

  it("requires a type of work and a distinct, meaningful detail before reporting generation", () => {
    view();
    generate();
    expect(screen.getByRole("alert")).toHaveTextContent("Укажите вид работы");
    expect(screen.getByLabelText("Что вы сделали?")).toHaveFocus();
    enter("Что вы сделали?", "Логотип");
    for (const [detail, message] of [
      ["Логотип", "Добавьте бренд"],
      ["...", "нужны слова"],
      ["https://example.com", "Уберите ссылки"],
      ["test@example.com", "Уберите ссылки"],
    ]) {
      enter("Особенность работы", detail);
      generate();
      expect(screen.getByRole("alert")).toHaveTextContent(message);
    }
    expect(recordCaseToolAction).not.toHaveBeenCalled();
    enter("Особенность работы", "Ручная графика");
    generate();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(finalTitle().value).toContain("Ручная графика");
    expect(recordCaseToolAction).toHaveBeenCalledWith(titles, "generate", "custom");
  });

  it("keeps edits per variant, resets only the active one and blocks empty or stale results", () => {
    view();
    createCustom();
    const first = finalTitle().value;
    enter(/^Итоговое название/, custom);
    click(/^Работа /);
    const second = finalTitle().value;
    expect(second).not.toBe(first);
    enter(/^Итоговое название/, "Свой текст");
    click(/^Бренд /);
    expect(finalTitle()).toHaveValue(custom);
    click(/^Работа /);
    expect(finalTitle()).toHaveValue("Свой текст");
    click("Вернуть исходный текст");
    expect(finalTitle()).toHaveValue(second);
    enter(/^Итоговое название/, "  —  ");
    for (const action of ["Скопировать", save, transfer]) click(action);
    expect(screen.getByRole("status")).toHaveTextContent("Введите итоговое название");
    expect(finalTitle()).toHaveFocus();
    expect(copyText).not.toHaveBeenCalled();
    expect(readTitleDraft()).toBeNull();
    expect(recordCaseToolAction).toHaveBeenCalledTimes(1);
    enter(/^Бренд или проект/, "Sol");
    expect(finalTitle()).toBeDisabled();
    for (const action of ["Скопировать", save, transfer]) expect(button(action)).toBeDisabled();
    generate();
    expect(finalTitle().value).toContain("Sol");
  });

  it("keeps examples separate from custom input and reports a copy only after success", async () => {
    view();
    expect(recordCaseToolAction).not.toHaveBeenCalled();
    click("Одежда");
    expect(screen.getByLabelText(/^Бренд или проект/)).toHaveValue("Forma");
    click("Скопировать");
    expect(await screen.findByText("Название скопировано.")).toBeInTheDocument();
    expect(copyText).toHaveBeenCalledWith(finalTitle().value);
    click(save);
    enter(/^Бренд или проект/, "Studio");
    generate();
    expect(vi.mocked(recordCaseToolAction).mock.calls).toEqual([
      [titles, "generate", "example"], [titles, "copy", "example"],
      [titles, "save", "example"], [titles, "generate", "custom"],
    ]);
  });

  it("tracks a transferred sample as an example until the description changes", () => {
    view();
    click("Кофе");
    click(transfer);
    expect(recordCaseToolAction).toHaveBeenLastCalledWith(titles, "to_tags", "example");
    click("Подобрать теги");
    expect(recordPickerStep).toHaveBeenLastCalledWith("result", "example");
    enter("Описание проекта", custom);
    click("Подобрать теги");
    expect(recordPickerStep).toHaveBeenLastCalledWith("result", "description");
  });

  it("persists one explicit draft in this tab, replaces it and deletes it on request", () => {
    const first = view();
    createCustom();
    click(/^Работа /);
    enter(/^Итоговое название/, custom);
    expect(readTitleDraft()).toBeNull();
    click(save);
    expect(readTitleDraft()).toMatchObject({ text: custom, example: false, brief: { brand: "NEON" } });
    first.unmount();
    view();
    expect(screen.queryByLabelText(/^Итоговое название/)).not.toBeInTheDocument();
    click("Открыть черновик");
    expect(finalTitle()).toHaveValue(custom);
    expect(finalTitle()).toBeEnabled();
    expect(button(/^Работа /)).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByLabelText("Что вы сделали?")).toHaveValue("Мобильное приложение");
    enter(/^Итоговое название/, "Новая версия");
    click("Обновить черновик");
    expect(readTitleDraft()?.text).toBe("Новая версия");
    click("Очистить");
    click("Открыть черновик");
    expect(finalTitle()).toHaveValue("Новая версия");
    click("Удалить черновик");
    expect(readTitleDraft()).toBeNull();
    expect(screen.queryByRole("button", { name: "Открыть черновик" })).not.toBeInTheDocument();
    expect(finalTitle()).toHaveValue("Новая версия");
  });

  it("offers manual copying and keeps the editor usable when storage is denied", async () => {
    vi.mocked(copyText).mockResolvedValueOnce(false);
    vi.stubGlobal("sessionStorage", {
      getItem: () => null,
      setItem: () => { throw new Error("blocked"); },
    });
    view();
    createCustom();
    click("Скопировать");
    expect(await screen.findByText(/скопируйте вручную/)).toBeInTheDocument();
    expect(finalTitle().selectionStart).toBe(0);
    expect(finalTitle().selectionEnd).toBe(finalTitle().value.length);
    click(save);
    expect(screen.getByRole("status")).toHaveTextContent("Хранилище недоступно");
    expect(readTitleDraft()).toBeNull();
    expect(recordCaseToolAction).toHaveBeenCalledTimes(1);
    click(transfer);
    expect(screen.getByLabelText<HTMLTextAreaElement>("Описание проекта").value).toContain("NEON");
  });

  it("does not claim to delete a draft when the storage operation fails", () => {
    view();
    createCustom();
    click(save);
    const stored = sessionStorage;
    vi.stubGlobal("sessionStorage", {
      getItem: (key: string) => stored.getItem(key),
      removeItem: () => { throw new Error("blocked"); },
    });
    click("Удалить черновик");
    expect(screen.getByRole("status")).toHaveTextContent("Хранилище недоступно");
    expect(button("Открыть черновик")).toBeEnabled();
    expect(readTitleDraft()?.text).toBe(finalTitle().value);
  });

  it("supports English UI, separate title language and untranslated free text", async () => {
    await i18n.changeLanguage("en");
    view();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Behance project title generator");
    click("Banking");
    expect(screen.getByLabelText(/^Final title/)).toHaveValue("Linea — Mobile Banking App Design");
    const language = within(screen.getByRole("group", { name: "Title language" }));
    fireEvent.click(language.getByRole("button", { name: "RU" }));
    expect(screen.getByLabelText("What did you design?")).toHaveValue("Мобильное приложение");
    enter("Distinctive detail", "Специальные отчёты");
    fireEvent.click(language.getByRole("button", { name: "EN" }));
    expect(screen.getByLabelText("Distinctive detail")).toHaveValue("Специальные отчёты");
    expect(screen.getByText(/Some terms are still in Russian/)).toBeInTheDocument();
    click("Generate titles");
    expect(recordCaseToolAction).toHaveBeenLastCalledWith(titles, "generate", "custom");
    click("Use this title to find tags");
    expect(screen.getByLabelText("Project description")).toHaveValue("Linea — Mobile Banking App Design");
  });
});
