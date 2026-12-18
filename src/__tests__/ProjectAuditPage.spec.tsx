import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { CaseWorkspace, useCaseWorkspace } from "../context/caseWorkspace";
import { ProjectAuditPage } from "../pages/ProjectAuditPage";
import { CompetitorAnalysisPage } from "../pages/CompetitorAnalysisPage";
import { TitleGeneratorPage } from "../pages/TitleGeneratorPage";
import { recordCaseToolAction } from "../services/acquisition";
import { i18n } from "../test/setup";
import { copyText } from "../utils/clipboard";
import { cropCover } from "../utils/coverAnalysis";
import { previewCover } from "../utils/coverCanvas";
import { decodeCover } from "../utils/coverImage";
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
vi.mock("../utils/coverImage", () => ({ decodeCover: vi.fn() }));
vi.mock("../utils/coverCanvas", () => ({ previewCover: vi.fn() }));

const auditPath = "/behance-project-audit";
const comparisonPath = "/behance-competitor-analysis";
const titlePath = "/behance-title-generator";
const project = "Private Studio — айдентика";
const replacement = "Orbita — мобильное приложение";
const description = "Private Studio. Передала фирменные бланки в печать.";
const offer = "Добавить к текущему кейсу?";
const compare = "Сравнить две версии примера";

function WorkspaceRoutes() {
  const workspace = useCaseWorkspace();
  const navigate = useNavigate();
  const { pathname, search, hash, state } = useLocation();
  return <CaseWorkspace.Provider value={workspace}>
    <Routes>
      <Route path={auditPath} element={<ProjectAuditPage />} />
      <Route path={titlePath} element={<TitleGeneratorPage />} />
      <Route path={comparisonPath} element={<CompetitorAnalysisPage />} />
    </Routes>
    {pathname === comparisonPath && <button onClick={() => navigate(-1)}>Browser back</button>}
    <code data-testid="location">{JSON.stringify([pathname, search, hash, state])}</code>
  </CaseWorkspace.Provider>;
}

const view = (path = auditPath) => render(<MemoryRouter initialEntries={[path]}><WorkspaceRoutes /></MemoryRouter>);
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const click = (name: string | RegExp) => fireEvent.click(button(name));
const field = (label: string | RegExp) => screen.getByLabelText<HTMLInputElement | HTMLTextAreaElement>(label);
const enter = (label: string | RegExp, value: string) => fireEvent.change(field(label), { target: { value } });
const events = () => vi.mocked(recordCaseToolAction).mock.calls.filter(([path]) => path === auditPath);
const image = (width: number): ImageBitmap => ({ width, height: 900, close: vi.fn() });
const choose = (name: string) => fireEvent.change(field(/^Обложка/), {
  target: { files: [new File(["private"], name, { type: "image/png" })] },
});
function pendingRead() {
  let resolve!: (value: ImageBitmap) => void;
  vi.mocked(decodeCover).mockReturnValueOnce(new Promise<ImageBitmap>(done => { resolve = done; }));
  return (value: ImageBitmap) => act(async () => { resolve(value); });
}
function transferTitle() {
  enter("Что вы сделали?", "Мобильное приложение");
  enter(/^Бренд или проект/, "Orbita");
  click("Предложить названия");
  enter(/^Итоговое название/, replacement);
  click("Перенести название в аудит");
}
function expectPrivate() {
  expect(screen.getByTestId("location").textContent).toBe(JSON.stringify([auditPath, "", "", null]));
  const data = JSON.stringify([localStorage, sessionStorage, vi.mocked(recordCaseToolAction).mock.calls]);
  expect(data).not.toMatch(/Private Studio|Orbita|private\.png|data:image|фирменные бланки/);
}

beforeEach(async () => {
  vi.resetAllMocks();
  await i18n.changeLanguage("ru");
  vi.mocked(recordCaseToolAction).mockResolvedValue(undefined);
  vi.mocked(copyText).mockResolvedValue(true);
  vi.mocked(previewCover).mockImplementation(({ width, height }, frame, marked, example) => {
    const source = { width, height };
    return {
      marked, example, thumbnail: "data:image/png;base64," + btoa(String(width)),
      report: { source, frame, crop: cropCover(source, frame), metrics: { range: 95, border: 0.1, alpha: 0 } },
    };
  });
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  sessionStorage.clear();
  localStorage.clear();
});

describe("ProjectAuditPage", () => {
  it.each(["ru", "en"])("restores the draft behind a sample after visiting comparison and going back in %s", async lang => {
    await i18n.changeLanguage(lang);
    const en = lang === "en";
    const title = en ? /^Title/ : /^Название/;
    const body = en ? /^Description/ : /^Описание/;
    const restore = en ? "Restore previous entries" : "Вернуть предыдущие данные";
    view();
    enter(title, project);
    enter(body, description);
    click(en ? "Check the example" : "Проверить пример");
    const sample = field(title).value;
    expect(sample).not.toBe(project);
    fireEvent.click(screen.getByRole("link", { name: en ? "Compare this project with others" : "Сравнить с другими проектами" }));
    expect(screen.getByTestId("location").textContent).toBe(JSON.stringify([comparisonPath, "", "", null]));
    expect(screen.queryByDisplayValue(project)).toBeNull();
    click("Browser back");
    expect(field(title)).toHaveValue(sample);
    click(restore);
    expect(field(title)).toHaveValue(project);
    expect(field(body)).toHaveValue(description);
    expect(screen.queryByRole("button", { name: restore })).toBeNull();
    expect(events()).toEqual([[auditPath, "check", "example"]]);
    expectPrivate();
  });

  it("discards the undo copy on Clear all, even if a new sample is opened afterwards", () => {
    view();
    enter(/^Название/, project);
    click("Проверить пример");
    expect(button("Вернуть предыдущие данные")).toBeVisible();
    click("Очистить всё");
    expect(field(/^Название/)).toHaveValue("");
    expect(screen.queryByText("Вернуть предыдущие данные")).toBeNull();
    click("Проверить пример");
    expect(screen.queryByText("Вернуть предыдущие данные")).toBeNull();
    expectPrivate();
  });

  it("focuses missing inputs and only copies or downloads a current report after edits", async () => {
    view();
    click("Проверить кейс");
    expect(screen.getByRole("alert")).toHaveTextContent(/Добавьте хотя бы одно поле/);
    expect(field(/^Название/)).toHaveFocus();
    expect(events()).toEqual([]);
    enter(/^Название/, project);
    enter(/^Описание/, description);
    enter(/^Теги/, "Branding, typography, #branding");
    expect(field(/^Описание/)).toHaveClass("ym-disable-keys");
    expect(field(/^Описание/).closest(".ym-hide-content")).not.toBeNull();
    click("Проверить кейс");
    click("Показать отчёт");
    expect(events()).toEqual([[auditPath, "check", "custom"]]);
    const row = screen.getByText("Исправить · Направление").closest("li")!;
    fireEvent.click(within(row).getByRole("button", { name: "Изменить" }));
    expect(field(/^Направление/)).toHaveFocus();
    enter(/^Направление/, "Branding");
    click(/^Убрать повторы/);
    expect(field(/^Теги/)).toHaveValue("Branding, typography");
    expect(screen.getByText(/Показан предыдущий отчёт/)).toBeInTheDocument();
    expect(button("Скопировать отчёт")).toBeDisabled();
    expect(button("Скачать TXT")).toBeDisabled();
    const pending = vi.spyOn(window, "requestAnimationFrame").mockImplementation(() => 1);
    click("Проверить ещё раз");
    expect(screen.getByText(/Снято 2 · новых 0/)).toBeInTheDocument();
    vi.mocked(copyText).mockResolvedValueOnce(false);
    click("Скопировать отчёт");
    const fallback = await screen.findByRole<HTMLTextAreaElement>("textbox", { name: "Отчёт" });
    await waitFor(() => expect(fallback).toHaveFocus());
    expect(pending).toHaveBeenCalled();
    for (const [run] of pending.mock.calls) run(0);
    pending.mockRestore();
    expect(fallback).toHaveFocus();
    expect(fallback.selectionEnd).toBe(fallback.value.length);
    expect(fallback.value).toContain(project);
    expect(fallback.value).toContain(description);
    expect(fallback.value).toContain("Branding, typography");
    expect(fallback.value).toContain("Снято замечаний 2 · новых 0");
    expect(fallback.value).not.toContain("#branding");
    vi.mocked(downloadDescription).mockImplementationOnce(() => { throw Error("blocked"); });
    click("Скачать TXT");
    expect(screen.getByText(/Скачивание не началось/)).toBeInTheDocument();
    expect(events()).toEqual([[auditPath, "check", "custom"], [auditPath, "recheck", "custom"]]);
    click("Скопировать отчёт");
    await screen.findByText("Отчёт и данные проекта скопированы.");
    click("Скачать TXT");
    expect(downloadDescription).toHaveBeenLastCalledWith(fallback.value, "beranked-audit.txt");
    expect(copyText).toHaveBeenLastCalledWith(fallback.value);
    expect(events().slice(2)).toEqual([[auditPath, "copy", "custom"], [auditPath, "download", "custom"]]);
    expectPrivate();
  });

  it("preserves the original draft across both sample versions in English", async () => {
    await i18n.changeLanguage("en");
    view();
    enter(/^Title/, project);
    enter(/^Description/, description);
    click("Check the example");
    expect(field(/^Title/)).toHaveValue("Linea — coffee packaging");
    click("Compare the two sample versions");
    expect(screen.getByText(/No triggers in these checks/)).toHaveTextContent("Review the project before publishing");
    click("Download TXT");
    const report = vi.mocked(downloadDescription).mock.calls[0][0];
    expect(report).toContain("Includes sample data");
    expect(report).not.toContain(project);
    expect(events()).toEqual([
      [auditPath, "check", "example"], [auditPath, "recheck", "example"], [auditPath, "download", "example"],
    ]);
    click("Restore previous entries");
    expect(field(/^Title/)).toHaveValue(project);
    expect(field(/^Description/)).toHaveValue(description);
    expect(screen.queryByText(/Contains sample data/)).toBeNull();
    expectPrivate();
  });

  it("prevents a canned comparison from replacing manual sample edits even after a language change and recheck", async () => {
    view();
    click("Проверить пример");
    expect(button(compare)).toBeEnabled();
    await act(async () => { await i18n.changeLanguage("en"); });
    expect(button("Compare the two sample versions")).toBeEnabled();
    await act(async () => { await i18n.changeLanguage("ru"); });
    enter(/^Название/, project);
    expect(screen.queryByRole("button", { name: compare })).toBeNull();
    click("Проверить ещё раз");
    expect(screen.queryByRole("button", { name: compare })).toBeNull();
    await act(async () => { await i18n.changeLanguage("en"); });
    expect(screen.queryByRole("button", { name: "Compare the two sample versions" })).toBeNull();
    expect(field(/^Title/)).toHaveValue(project);
    click("Download TXT");
    expect(vi.mocked(downloadDescription).mock.calls[0][0]).toContain(project);
    expect(events()).toEqual([
      [auditPath, "check", "example"], [auditPath, "recheck", "example"], [auditPath, "download", "example"],
    ]);
  });

  it("receives an edited title into an empty audit without copying it into browser history", () => {
    view(titlePath);
    transferTitle();
    expect(field(/^Название/)).toHaveValue(replacement);
    expect(screen.queryByText(offer)).toBeNull();
    expect(events()).toEqual([]);
    expectPrivate();
  });

  it("uses only the latest cover, preserves intervening text edits and exports no image or file name", async () => {
    view();
    const finishOld = pendingRead(), finishLatest = pendingRead();
    const old = image(1000), latest = image(1600);
    choose("first.png");
    choose("private.png");
    enter(/^Название/, project);
    enter(/^Что на обложке/, "Фирменные бланки");
    expect(button("Проверить кейс")).toBeDisabled();
    await finishLatest(latest);
    expect(button("Проверить кейс")).toBeEnabled();
    await finishOld(old);
    expect(old.close).toHaveBeenCalledTimes(1);
    expect(latest.close).toHaveBeenCalledTimes(1);
    expect(previewCover).toHaveBeenCalledTimes(1);
    expect(screen.getByAltText("Выбранная миниатюра")).toHaveAttribute("src", "data:image/png;base64," + btoa("1600"));
    expect(field(/^Название/)).toHaveValue(project);
    expect(field(/^Что на обложке/)).toHaveValue("Фирменные бланки");
    expect(events()).toEqual([]);
    click("Проверить кейс");
    click("Скачать TXT");
    const report = vi.mocked(downloadDescription).mock.calls[0][0];
    expect(report).toContain("1600 × 900 px");
    expect(report).toContain("Фирменные бланки");
    expect(report).not.toMatch(/data:image|\.png|1000 × 900/);
    expect(events()).toEqual([[auditPath, "check", "custom"], [auditPath, "download", "custom"]]);
    expectPrivate();
  });

  it("keeps the existing image and subject on a failed read and clears the old subject on a successful replacement", async () => {
    view();
    vi.mocked(decodeCover).mockResolvedValueOnce(image(1400));
    await act(async () => { choose("good.png"); });
    enter(/^Что на обложке/, "Бумажный пакет");
    click("Проверить кейс");
    vi.mocked(decodeCover).mockRejectedValueOnce(Error("type"));
    choose("bad.png");
    expect(await screen.findByRole("alert")).toHaveTextContent(/Осталась предыдущая обложка/);
    expect(screen.getByText("1400 × 900 px")).toBeInTheDocument();
    expect(field(/^Что на обложке/)).toHaveValue("Бумажный пакет");
    expect(button("Скачать TXT")).toBeEnabled();
    vi.mocked(decodeCover).mockResolvedValueOnce(image(1100));
    await act(async () => { choose("next.png"); });
    expect(screen.queryByRole("alert")).toBeNull();
    expect(field(/^Что на обложке/)).toHaveValue("");
    expect(button("Скачать TXT")).toBeDisabled();
    click("Проверить ещё раз");
    click("Скачать TXT");
    const report = vi.mocked(downloadDescription).mock.calls[0][0];
    expect(report).toContain("1100 × 900 px");
    expect(report).not.toMatch(/Бумажный пакет|1400 × 900/);
  });

  it.each(["clear", "leave"])("discards and closes late bitmaps after %s", async action => {
    view();
    enter(/^Название/, project);
    const complete = pendingRead(), late = image(1500);
    choose("private.png");
    if (action === "clear") click("Очистить всё");
    else fireEvent.click(screen.getByRole("link", { name: "Название" }));
    await complete(late);
    expect(late.close).toHaveBeenCalledTimes(1);
    expect(previewCover).not.toHaveBeenCalled();
    expect(events()).toEqual([]);
    if (action === "leave") fireEvent.click(screen.getByRole("link", { name: "Аудит" }));
    expect(field(/^Название/)).toHaveValue(action === "clear" ? "" : project);
    expect(screen.queryByAltText("Выбранная миниатюра")).toBeNull();
    expectPrivate();
  });

  it("does not erase a newly typed subject when the replacement image finishes loading", async () => {
    view();
    vi.mocked(decodeCover).mockResolvedValueOnce(image(1400));
    await act(async () => { choose("first.png"); });
    enter(/^Что на обложке/, "Первый пакет");
    const finish = pendingRead();
    choose("second.png");
    const caption = field(/^Что на обложке/);
    const editable = !caption.disabled && !caption.readOnly;
    if (editable) enter(/^Что на обложке/, "Новая этикетка");
    await finish(image(1200));
    expect(caption).toBeEnabled();
    expect(caption).toHaveValue(editable ? "Новая этикетка" : "");
  });

  it("does not reveal a stale clipboard fallback for a changed case", async () => {
    view();
    enter(/^Название/, project);
    click("Проверить кейс");
    let finish!: (ok: boolean) => void;
    vi.mocked(copyText).mockReturnValueOnce(new Promise<boolean>(done => { finish = done; }));
    click("Скопировать отчёт");
    enter(/^Название/, replacement);
    click("Проверить ещё раз");
    await act(async () => { finish(false); });
    expect(screen.queryByRole("textbox", { name: "Отчёт" })).toBeNull();
    expect(events()).toEqual([[auditPath, "check", "custom"], [auditPath, "recheck", "custom"]]);
    click("Скачать TXT");
    const report = vi.mocked(downloadDescription).mock.calls[0][0];
    expect(report).toContain(replacement);
    expect(report).not.toContain(project);
    expectPrivate();
  });

  it.each(["Отмена", "Добавить к кейсу", "Начать новый кейс"])("waits for consent to combine two projects — %s", decision => {
    view();
    enter(/^Название/, project);
    enter(/^Описание/, description);
    click("Проверить кейс");
    fireEvent.click(screen.getByRole("link", { name: "Название" }));
    transferTitle();
    expect(screen.getByText(offer)).toBeInTheDocument();
    expect(screen.getByText(/Orbita — мобильное приложение/)).toBeInTheDocument();
    expect(field(/^Название/)).toHaveValue(project);
    expect(field(/^Описание/)).toHaveValue(description);
    expect(button("Показать отчёт")).toBeDisabled();
    expect(button("Скопировать отчёт")).toBeDisabled();
    expect(button("Скачать TXT")).toBeDisabled();
    click(decision);
    expect(screen.queryByText(offer)).toBeNull();
    expect(field(/^Название/)).toHaveValue(decision === "Отмена" ? project : replacement);
    expect(field(/^Описание/)).toHaveValue(decision === "Начать новый кейс" ? "" : description);
    if (decision === "Добавить к кейсу") expect(button("Скачать TXT")).toBeDisabled();
    if (decision === "Начать новый кейс") expect(screen.queryByRole("button", { name: "Скачать TXT" })).toBeNull();
    if (decision !== "Отмена") click("Вернуть предыдущие данные");
    expect(screen.queryByText(offer)).toBeNull();
    expect(field(/^Название/)).toHaveValue(project);
    expect(button("Скачать TXT")).toBeEnabled();
    click("Скачать TXT");
    expect(vi.mocked(downloadDescription).mock.calls[0][0]).not.toContain(replacement);
    expectPrivate();
  });
});
