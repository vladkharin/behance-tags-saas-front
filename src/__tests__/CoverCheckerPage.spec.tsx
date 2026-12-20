import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { CoverCheckerPage } from "../pages/CoverCheckerPage";
import { recordCaseToolAction } from "../services/acquisition";
import { i18n } from "../test/setup";
import { copyText } from "../utils/clipboard";
import { sampleBitmap, savePng } from "../utils/coverCanvas";
import { decodeCover } from "../utils/coverImage";

vi.mock("../context/ThemeContextInstance", () => ({
  useTheme: () => ({ theme: "light", toggleTheme: vi.fn() }),
}));
vi.mock("../hooks/useAuth", () => ({ useAuth: () => ({ isAuthenticated: false }) }));
vi.mock("../services/acquisition", async original => ({
  ...await original<typeof import("../services/acquisition")>(),
  recordCaseToolAction: vi.fn(),
}));
vi.mock("../utils/clipboard", () => ({ copyText: vi.fn() }));
vi.mock("../utils/coverImage", () => ({ decodeCover: vi.fn() }));
vi.mock("../utils/coverCanvas", async original => ({
  ...await original<typeof import("../utils/coverCanvas")>(),
  sampleBitmap: vi.fn(),
  savePng: vi.fn(),
}));

const route = "/behance-cover-checker";
const drawImage = vi.fn();
const png = new Blob(["png"], { type: "image/png" });
const bitmap = (width = 1616, height = 1264): ImageBitmap => ({ width, height, close: vi.fn() });
const events = () => vi.mocked(recordCaseToolAction).mock.calls;
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const click = (name: string) => fireEvent.click(button(name));
const current = () => screen.getByAltText("Текущая миниатюра с обрезкой").getAttribute("src");
const comparison = () => screen.queryByRole("region", { name: "Сравнение проверок" });
const picker = () => screen.getByLabelText<HTMLInputElement>(
  /Выбрать обложку|Сравнить с другим файлом|Читаю файл|Choose an image/,
);
const file = (name = "private.png", type = "image/png") => new File(["private"], name, { type });
function choose(...files: File[]) {
  fireEvent.change(picker(), { target: { files } });
}
async function load(image: ImageBitmap) {
  vi.mocked(decodeCover).mockResolvedValueOnce(image);
  await act(async () => { choose(file()); });
}
function pendingRead() {
  let resolve!: (image: ImageBitmap) => void;
  const pending = new Promise<ImageBitmap>(done => { resolve = done; });
  vi.mocked(decodeCover).mockReturnValueOnce(pending);
  return (image: ImageBitmap) => act(async () => { resolve(image); });
}
function view() {
  return render(<MemoryRouter initialEntries={[route]}><CoverCheckerPage /></MemoryRouter>);
}

function LocationProbe() {
  const { pathname, search, hash, state } = useLocation();
  return <code data-testid="location">{JSON.stringify([pathname, search, hash, state])}</code>;
}

beforeEach(async () => {
  vi.resetAllMocks();
  await i18n.changeLanguage("ru");
  vi.mocked(recordCaseToolAction).mockResolvedValue(undefined);
  vi.mocked(copyText).mockResolvedValue(true);
  // Keep the real crop, metrics, advice, report and export functions.
  const context = {
    drawImage, fillRect: vi.fn(),
    getImageData: (_x: number, _y: number, width: number, height: number) => ({
      width, height, data: new Uint8ClampedArray(width * height * 4).fill(255),
    }),
  };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(context as unknown as CanvasRenderingContext2D);
  let sequence = 0;
  vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockImplementation(() =>
    "data:image/png;base64," + btoa(String(++sequence)));
  vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation(callback => callback(png));
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("CoverCheckerPage", () => {
  it("preserves zoom and focus across fit and crop, then exports the full image without leaking input", async () => {
    render(<MemoryRouter initialEntries={[route]}><CoverCheckerPage /><LocationProbe /></MemoryRouter>);
    const image = bitmap(1616, 800);
    await load(image);
    const slider = (name: string) => screen.getByRole("slider", { name });
    const adjustments = [
      ["Масштаб", "120"], ["Фокус по горизонтали", "34"], ["Фокус по вертикали", "57"],
    ];
    for (const [label, value] of adjustments) fireEvent.change(slider(label), { target: { value } });
    click("Вместить целиком");
    expect(button("Вместить целиком")).toHaveAttribute("aria-pressed", "true");
    expect(button("Обрезать")).toHaveAttribute("aria-pressed", "false");
    expect(screen.queryAllByRole("slider")).toHaveLength(0);
    // The full 1616 × 800 source fits into 202 × 100 with a 29 px margin above and below.
    expect(drawImage).toHaveBeenCalledWith(image, 0, 0, 1616, 800, 0, expect.closeTo(29), 202, 100);
    click("Обрезать");
    expect(button("Обрезать")).toHaveAttribute("aria-pressed", "true");
    for (const [label, value] of adjustments) expect(slider(label)).toHaveValue(value);
    click("Вместить целиком");
    expect(events()).toEqual([[route, "check", "custom"]]);
    click("Проверить ещё раз");
    expect(comparison()).toBeInTheDocument();
    expect(screen.queryAllByRole("slider")).toHaveLength(0);
    click("Скачать PNG");
    await screen.findByText("Началось скачивание обложки в PNG.");
    expect(drawImage).toHaveBeenLastCalledWith(image, 0, 0, 1616, 800, 0, expect.closeTo(116), 808, 400);
    expect(savePng).toHaveBeenCalledWith(png);
    expect(events()).toEqual([
      [route, "check", "custom"], [route, "recheck", "custom"], [route, "download", "custom"],
    ]);
    expect(screen.getByTestId("location").textContent).toBe(JSON.stringify([route, "", "", null]));
    expect(JSON.stringify([localStorage, sessionStorage])).not.toMatch(/private|data:image|1616/);
    expect(document.body).not.toHaveTextContent("private.png");
  });

  it("discards a failed first preview and attributes successful sample exports only to example mode", async () => {
    view();
    const failed = bitmap();
    vi.mocked(HTMLCanvasElement.prototype.getContext).mockReturnValueOnce(null);
    await load(failed);
    expect(screen.getByRole("alert")).toHaveTextContent("Браузер не поддерживает");
    expect(failed.close).toHaveBeenCalledTimes(1);
    expect(events()).toEqual([]);
    vi.mocked(sampleBitmap).mockResolvedValueOnce(bitmap(1264, 1264));
    click("Квадратная");
    await screen.findByText("Пример");
    expect(sampleBitmap).toHaveBeenCalledWith(true);
    expect(screen.queryByRole("alert")).toBeNull();
    click("Скопировать отчёт");
    await screen.findByText("Отчёт скопирован.");
    click("Скачать PNG");
    await screen.findByText("Началось скачивание обложки в PNG.");
    expect(events()).toEqual([[route, "check", "example"], [route, "copy", "example"], [route, "download", "example"]]);
  });

  it("keeps examples separate, compares successful checks and clears the bitmap and comparison", async () => {
    const example = bitmap(1600, 900);
    vi.mocked(sampleBitmap).mockResolvedValueOnce(example);
    view();
    expect(events()).toEqual([]);
    click("Широкая");
    await screen.findByText("Пример");
    expect(sampleBitmap).toHaveBeenCalledWith(false);
    expect(drawImage).toHaveBeenCalledWith(example, expect.any(Number), 0, expect.any(Number), 900, 0, 0, 202, 158);
    const sample = current();
    fireEvent.keyDown(button(/Выберите точку фокуса/), { key: "ArrowLeft", shiftKey: true });
    expect(screen.getByRole("slider", { name: "Фокус по горизонтали" })).toHaveValue("40");
    expect(screen.getByText(/^Предпросмотр обновлён/)).toBeInTheDocument();
    expect(comparison()).toBeNull();
    expect(events()).toEqual([[route, "check", "example"]]);
    click("Проверить ещё раз");
    expect(screen.getByRole("region", { name: "Миниатюра" })).toHaveFocus();
    expect(screen.getByAltText("Предыдущая миниатюра")).toHaveAttribute("src", sample);
    expect(screen.getByAltText("Новая миниатюра")).toHaveAttribute("src", current());
    const first = bitmap(), second = bitmap(1264, 1264);
    await load(first);
    expect(example.close).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("Пример")).toBeNull();
    expect(comparison()).toBeNull();
    const before = current();
    await load(second);
    expect(first.close).toHaveBeenCalledTimes(1);
    expect(second.close).not.toHaveBeenCalled();
    expect(comparison()).toBeInTheDocument();
    expect(screen.getByAltText("Предыдущая миниатюра")).toHaveAttribute("src", before);
    expect(screen.getByAltText("Новая миниатюра")).toHaveAttribute("src", current());
    expect(events()).toEqual([
      [route, "check", "example"], [route, "recheck", "example"],
      [route, "check", "custom"], [route, "recheck", "custom"],
    ]);
    click("Удалить");
    expect(second.close).toHaveBeenCalledTimes(1);
    expect(comparison()).toBeNull();
    expect(screen.queryByRole("img")).toBeNull();
    expect(picker()).toHaveFocus();
  });

  it("preserves the first file after invalid input or a failed canvas operation and records no failed checks", async () => {
    view();
    const first = bitmap(), broken = bitmap();
    await load(first);
    const before = current();
    choose(file(), file());
    expect(screen.getByRole("alert")).toHaveTextContent("Выберите один файл");
    expect(decodeCover).toHaveBeenCalledTimes(1);
    vi.mocked(decodeCover).mockRejectedValueOnce(Error("type"));
    choose(file("private.gif", "image/gif"));
    expect(await screen.findByText(/Выберите изображение в формате JPG/)).toHaveTextContent("Предыдущий кадр остался");
    expect(current()).toBe(before);
    vi.mocked(HTMLCanvasElement.prototype.getContext).mockReturnValueOnce(null);
    await load(broken);
    expect(screen.getByRole("alert")).toHaveTextContent("Браузер не поддерживает");
    expect(broken.close).toHaveBeenCalledTimes(1);
    expect(first.close).not.toHaveBeenCalled();
    vi.mocked(HTMLCanvasElement.prototype.getContext).mockReturnValueOnce(null);
    click("Проверить ещё раз");
    expect(current()).toBe(before);
    expect(comparison()).toBeNull();
    expect(events()).toEqual([[route, "check", "custom"]]);
    click("Проверить ещё раз");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByAltText("Предыдущая миниатюра")).toHaveAttribute("src", before);
    expect(events().at(-1)).toEqual([route, "recheck", "custom"]);
  });

  it("only observes a confirmed report copy and a started PNG download", async () => {
    view();
    const image = bitmap();
    await load(image);
    vi.mocked(copyText).mockResolvedValueOnce(false);
    click("Скопировать отчёт");
    const report = await screen.findByRole<HTMLTextAreaElement>("textbox", { name: "Отчёт" });
    expect(report.value).toContain("Исходник 1616 × 1264 px");
    expect(report.value).not.toContain("private");
    expect(report).toHaveFocus();
    expect(report.selectionEnd).toBe(report.value.length);
    expect(events()).toEqual([[route, "check", "custom"]]);
    click("Скопировать отчёт");
    await screen.findByText("Отчёт скопирован.");
    expect(copyText).toHaveBeenLastCalledWith(report.value);
    vi.mocked(HTMLCanvasElement.prototype.toBlob).mockImplementationOnce(callback => callback(null));
    click("Скачать PNG");
    await screen.findByText(/Не удалось скачать PNG/);
    expect(savePng).not.toHaveBeenCalled();
    vi.mocked(savePng).mockImplementationOnce(() => { throw Error("blocked"); });
    await act(async () => { click("Скачать PNG"); });
    expect(screen.getByRole("alert")).toHaveTextContent("Не удалось скачать PNG");
    expect(events()).toEqual([[route, "check", "custom"], [route, "copy", "custom"]]);
    click("Скачать PNG");
    await screen.findByText("Началось скачивание обложки в PNG.");
    expect(drawImage).toHaveBeenCalledWith(image, 0, 0, 1616, 1264, 0, 0, 808, 632);
    expect(savePng).toHaveBeenLastCalledWith(png);
    expect(events()).toEqual([[route, "check", "custom"], [route, "copy", "custom"], [route, "download", "custom"]]);
  });

  it("prioritizes insufficient resolution and lets users reset the crop before export", async () => {
    await i18n.changeLanguage("en");
    view();
    await load(bitmap(808, 632));
    fireEvent.change(screen.getByRole("slider", { name: "Zoom" }), { target: { value: "120" } });
    const summary = screen.getByRole("region", { name: "Thumbnail" });
    expect(within(summary).getAllByRole("listitem")[0]).toHaveTextContent(/Reduce zoom to 100%/);
    expect(button("Download PNG")).toBeDisabled();
    click("Reset");
    expect(screen.getByRole("slider", { name: "Zoom" })).toHaveValue("100");
    expect(button("Download PNG")).toBeEnabled();
    click("Fit entire image");
    expect(screen.queryAllByRole("slider")).toHaveLength(0);
    click("Crop");
    expect(screen.getByRole("slider", { name: "Zoom" })).toHaveValue("100");
    expect(events()).toEqual([[route, "check", "custom"]]);
  });

  it("keeps the most recently selected file when reads finish out of order and closes both bitmaps", async () => {
    const { unmount } = view();
    const finishFirst = pendingRead(), finishLast = pendingRead();
    const old = bitmap(1600, 900), latest = bitmap(808, 632);
    choose(file("first.png"));
    choose(file("second.png"));
    expect(decodeCover).toHaveBeenCalledTimes(2);
    await finishLast(latest);
    const before = current();
    await finishFirst(old);
    expect(current()).toBe(before);
    expect(comparison()).toBeNull();
    expect(events()).toEqual([[route, "check", "custom"]]);
    expect(old.close).toHaveBeenCalledTimes(1);
    expect(latest.close).not.toHaveBeenCalled();
    click("Скачать PNG");
    await screen.findByText("Началось скачивание обложки в PNG.");
    expect(drawImage).toHaveBeenLastCalledWith(latest, 0, 0, 808, 632, 0, 0, 808, 632);
    unmount();
    expect(latest.close).toHaveBeenCalledTimes(1);
  });

  it("discards pending downloads and decodes after clearing the current file", async () => {
    view();
    const first = bitmap(), another = bitmap();
    await load(first);
    let finishExport!: BlobCallback;
    vi.mocked(HTMLCanvasElement.prototype.toBlob).mockImplementationOnce(callback => { finishExport = callback; });
    click("Скачать PNG");
    const finishRead = pendingRead();
    choose(file());
    click("Удалить");
    await act(async () => { finishExport(png); });
    await finishRead(another);
    expect(first.close).toHaveBeenCalledTimes(1);
    expect(another.close).toHaveBeenCalledTimes(1);
    expect(savePng).not.toHaveBeenCalled();
    expect(events()).toEqual([[route, "check", "custom"]]);
    expect(picker()).toHaveFocus();
    expect(screen.queryByRole("img")).toBeNull();
  });
});

it("copies the explicit goal and clears it on a replacement file",async()=>{
  view();
  await load(bitmap());
  const goal=()=>screen.getByRole("combobox",{name:"Что должен узнать зритель?"});
  fireEvent.change(goal(),{target:{value:"brand"}});
  click("Скопировать отчёт");
  await screen.findByText("Отчёт скопирован.");
  expect(vi.mocked(copyText).mock.calls.at(-1)?.[0]).toContain("Айдентика · знак");
  await load(bitmap());
  expect(goal()).toHaveValue("other");
});
