import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, useNavigate } from "react-router-dom";
import { MainApp } from "../App";
import api from "../api/axios";
import { AuthProvider } from "../context/AuthContext";
import { useAuth } from "../hooks/useAuth";
import { clearPendingProject, readPendingProject } from "../services/pendingProject";
import { decodeCover } from "../utils/coverImage";

const profileRequest = vi.hoisted(() => ({ pending: null as Promise<void> | null }));
vi.mock("../api/axios", () => ({
  default: {
    get: vi.fn(async () => {
      // The verified owner is determined by the token, never by the cached userId.
      const id = localStorage.getItem("token")?.startsWith("bob-") ? "bob" : "alice";
      if (profileRequest.pending) await profileRequest.pending;
      return { data: { id, email: id + "@example.test", isEmailVerified: true } };
    }),
  },
}));
vi.mock("../api/auth.service", () => ({
  authService: { logout: vi.fn(), login: vi.fn(async () => ({ user: "bob", access_token: "bob-session" })) },
}));
vi.mock("../context/ThemeContextInstance", () => ({
  useTheme: () => ({ theme: "light", toggleTheme: vi.fn() }),
}));
vi.mock("../components/AuthForm", () => ({ AuthForm: () => <div>Sign in</div> }));
vi.mock("../pages/Dashboard", () => ({ Dashboard: () => <div>Dashboard</div> }));
vi.mock("../utils/coverImage", () => ({ decodeCover: vi.fn() }));
vi.mock("../services/acquisition", async original => ({
  ...await original<typeof import("../services/acquisition")>(),
  recordVisit: vi.fn().mockResolvedValue(undefined),
  recordTagGeneratorAction: vi.fn().mockResolvedValue(undefined),
  recordCaseToolAction: vi.fn().mockResolvedValue(undefined),
}));

const titlePath = "/behance-title-generator";
const descriptionPath = "/behance-description-generator";
const comparisonPath = "/behance-competitor-analysis";
const title = "Violet Studio — мобильное приложение для iOS";
const task = "Показать клиентам Violet Studio расходы за месяц";
const referenceTitle = "Orchid Finance";
const ownUrl = "https://www.behance.net/gallery/111111111/Violet";
const referenceUrl = "https://www.behance.net/gallery/222222222/Orchid";
const send = "Перенести мою ссылку в кабинет";
const save = "Сохранить во вкладке";
const load = "Открыть черновик";

function Controls() {
  const { profile, login, logout } = useAuth();
  const go = useNavigate();
  return <aside>
    <div data-testid="profile">{profile?.id ?? "guest"}</div>
    <button onClick={logout}>Logout</button>
    <button onClick={() => void login({ email: "bob@example.test" })}>Login as Bob</button>
    <button onClick={() => go(-1)}>Back</button>
    <button onClick={() => go(titlePath)}>Title editor</button>
    <button onClick={() => go(descriptionPath)}>Description editor</button>
  </aside>;
}

function account(id: string) {
  localStorage.setItem("userId", id);
  localStorage.setItem("token", id + "-session");
}
function mount(path: string) {
  return render(<MemoryRouter initialEntries={[path]}>
    <AuthProvider><Controls /><MainApp /></AuthProvider>
  </MemoryRouter>);
}
async function view(path: string, owner = "alice") {
  const app = mount(path);
  if (owner !== "guest") await screen.findByText(owner, { selector: "[data-testid=profile]" });
  return app;
}
const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const field = (label: RegExp | string) => screen.getByLabelText<HTMLInputElement | HTMLTextAreaElement>(label);
const change = (input: HTMLElement, value: string) => fireEvent.change(input, { target: { value } });
const transfer = () => screen.queryByRole("button", { name: send });

async function switchTab(event: Event = new StorageEvent("storage", { key: "token" })) {
  await act(async () => {
    account("bob");
    window.dispatchEvent(event);
  });
  expect(screen.getByTestId("profile")).toHaveTextContent("bob");
}
function deferProfile() {
  let finish!: () => void;
  profileRequest.pending = new Promise<void>(resolve => { finish = resolve; });
  return async () => {
    profileRequest.pending = null;
    await act(async () => { finish(); });
  };
}
async function changeToken(token: string) {
  await act(async () => {
    localStorage.setItem("token", token);
    window.dispatchEvent(new StorageEvent("storage", { key: "token" }));
  });
}
function preparePair() {
  for (const [name, text, url] of [["Мой кейс", title, ownUrl], ["Работа 1", referenceTitle, referenceUrl]]) {
    const group = within(screen.getByRole("group", { name }));
    change(group.getByLabelText(/^Название/), text);
    change(group.getByLabelText(/^Теги/), "app design");
    change(group.getByLabelText(/^Ссылка/), url);
    change(group.getByLabelText(/^Дата/), "2024-02-29");
  }
  click("Сравнить проекты");
}
function expectEmptyPair() {
  expect(screen.queryByDisplayValue(title)).toBeNull();
  expect(screen.queryByDisplayValue(referenceTitle)).toBeNull();
  expect(document.body).not.toHaveTextContent(/Violet Studio|Orchid Finance/);
  expect(transfer()).toBeNull();
  expect(readPendingProject()).toBeNull();
}
function saveBoth() {
  change(field(/^Что вы сделали/), "Мобильное приложение");
  change(field(/^Бренд или проект/), "Violet Studio");
  click("Предложить названия");
  change(field(/^Итоговое название/), title);
  click(save);
  click("Перенести название в описание");
  expect(field(/^Название проекта/)).toHaveValue(title);
  change(field(/^Задача/), task);
  change(field(/^Моя роль/), "Дизайнер интерфейса");
  click("Составить описание");
  click(save);
}
function expectNoDraft() {
  expect(screen.queryByRole("button", { name: load })).toBeNull();
  expect(document.body).not.toHaveTextContent("Violet Studio");
  expect(screen.queryByDisplayValue(title)).toBeNull();
  expect(screen.queryByDisplayValue(task)).toBeNull();
}

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  sessionStorage.clear();
  clearPendingProject();
  account("alice");
});
afterEach(() => {
  cleanup();
  profileRequest.pending = null;
  vi.restoreAllMocks();
  clearPendingProject();
  localStorage.clear();
  sessionStorage.clear();
});

describe("Case tools and account changes", () => {
  it("clears both comparison projects before another account can transfer the previous owner's URL", async () => {
    await view(comparisonPath);
    preparePair();
    expect(transfer()).toBeEnabled();
    await switchTab();
    expectEmptyPair();
  });

  it("reconciles an account switch missed while the page was in the back-forward cache", async () => {
    await view(comparisonPath);
    preparePair();
    const restored = Object.defineProperty(new Event("pageshow"), "persisted", { value: true });
    await switchTab(restored);
    expectEmptyPair();
  });

  it("forgets an invalidated session's comparison after the 401 interceptor clears credentials", async () => {
    await view(comparisonPath);
    preparePair();
    await act(async () => {
      localStorage.removeItem("token");
      localStorage.removeItem("userId");
      window.dispatchEvent(new Event("auth:unauthorized"));
    });
    expect(screen.getByTestId("profile")).toHaveTextContent("guest");
    expectEmptyPair();
  });

  it("keeps local edits if the identical session times out after restoring a cached page", async () => {
    await view(comparisonPath);
    preparePair();
    vi.mocked(api.get).mockRejectedValueOnce({ code: "ETIMEDOUT" });
    await act(async () => {
      window.dispatchEvent(Object.defineProperty(new Event("pageshow"), "persisted", { value:true }));
    });
    expect(screen.getByRole("alert")).toBeVisible();
    expect(screen.getByDisplayValue(title)).toBeVisible();
    expect(screen.getByDisplayValue(referenceTitle)).toBeVisible();
  });

  it("preserves the comparison across a token refresh for the same owner", async () => {
    await view(comparisonPath);
    preparePair();
    const finish = deferProfile();
    await changeToken("alice-renewed");
    expect(transfer()).toBeNull();
    await finish();
    expect(screen.getByTestId("profile")).toHaveTextContent("alice");
    expect(screen.getByDisplayValue(title)).toBeVisible();
    expect(transfer()).toBeEnabled();
  });

  it("hides the previous project while a token-only change waits for a new owner's profile", async () => {
    await view(comparisonPath);
    preparePair();
    const finish = deferProfile();
    await changeToken("bob-session");
    expect(localStorage.getItem("userId")).toBe("alice");
    expect(screen.getByText("Проверяем аккаунт…")).toBeVisible();
    expect(screen.queryByDisplayValue(title)).not.toBeVisible();
    expect(screen.queryByDisplayValue(referenceTitle)).not.toBeVisible();
    expect(transfer()).toBeNull();
    await finish();
    expect(screen.getByTestId("profile")).toHaveTextContent("bob");
    expectEmptyPair();
  });

  it("ignores an obsolete token refresh after a different owner has already been confirmed", async () => {
    await view(comparisonPath);
    preparePair();
    const finishOld = deferProfile();
    await changeToken("alice-renewed");
    profileRequest.pending = null;
    await switchTab();
    await finishOld();
    expect(screen.getByTestId("profile")).toHaveTextContent("bob");
    expectEmptyPair();
  });

  it("keeps the previous data private on a token-only timeout and verifies the new owner on retry", async () => {
    await view(comparisonPath);
    preparePair();
    vi.mocked(api.get).mockRejectedValueOnce({ code: "ETIMEDOUT" });
    await changeToken("bob-session");
    expect(screen.getByRole("alert")).toBeVisible();
    expectEmptyPair();
    click("Загрузить профиль ещё раз");
    await screen.findByText("bob", { selector: "[data-testid=profile]" });
    expectEmptyPair();
    expect(screen.getByRole("group", { name: "Мой кейс" })).toBeVisible();
  });

  it("lets a guest sign in here, go back and explicitly transfer only the owner's link", async () => {
    localStorage.clear();
    await view(comparisonPath, "guest");
    preparePair();
    expect(transfer()).toBeNull();
    fireEvent.click(screen.getByRole("link", { name: "Войти в BeRanked" }));
    click("Login as Bob");
    await screen.findByText("Dashboard");
    click("Back");
    expect(screen.getByText("bob@example.test")).toBeInTheDocument();
    expect(readPendingProject()).toBeNull();
    click(send);
    expect(readPendingProject()).toMatchObject({ url: ownUrl, accountId: "bob" });
    expect(JSON.stringify(sessionStorage)).not.toContain(referenceUrl);
  });

  it("does not claim a guest's comparison on an unrelated login in another tab", async () => {
    localStorage.clear();
    await view(comparisonPath, "guest");
    preparePair();
    await switchTab();
    expectEmptyPair();
  });

  it("keeps explicitly saved title and description after reload by the same owner", async () => {
    const app = await view(titlePath);
    saveBoth();
    app.unmount();
    await view(titlePath);
    click(load);
    expect(field(/^Итоговое название/)).toHaveValue(title);
    click("Description editor");
    click(load);
    expect(screen.getByRole("textbox", { name: "Задача" })).toHaveValue(task);
  });

  it.each(["bob", "alice"])("hides saved drafts on remount for Bob even with cached userId %s", async cached => {
    const app = await view(titlePath);
    saveBoth();
    app.unmount();
    account("bob");
    localStorage.setItem("userId", cached);
    await view(titlePath, "bob");
    expectNoDraft();
    click("Description editor");
    expectNoDraft();
  });

  it("does not flash Alice's draft while Bob's profile is being verified against a stale userId", async () => {
    const app = await view(titlePath);
    saveBoth();
    app.unmount();
    localStorage.setItem("token", "bob-session");
    const finish = deferProfile();
    mount(titlePath);
    const exposed = document.body.textContent?.includes("Violet Studio");
    await finish();
    expect(screen.getByTestId("profile")).toHaveTextContent("bob");
    expect(exposed).toBe(false);
    expectNoDraft();
  });

  it("clears the audit, transfers and saved drafts on logout before a second user signs in", async () => {
    await view(titlePath);
    saveBoth();
    click("В аудит с названием и описанием");
    expect(field(/^Название/)).toHaveValue(title);
    click("Logout");
    expect(field(/^Название/)).toHaveValue("");
    expect(field(/^Описание/)).toHaveValue("");
    click("Login as Bob");
    await screen.findByText("bob", { selector: "[data-testid=profile]" });
    click("Title editor");
    expectNoDraft();
    click("Description editor");
    expectNoDraft();
  });

  it("remounts the local tag editor too, not just its context", async () => {
    await view("/behance-tag-generator");
    change(field("Описание проекта"), task);
    click("Подобрать теги");
    await switchTab();
    expect(field("Описание проекта")).toHaveValue("");
  });

  it("disposes the loaded original when the cover editor's owner changes", async () => {
    const image = { width: 1616, height: 1264, close: vi.fn() };
    vi.mocked(decodeCover).mockResolvedValueOnce(image);
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
      drawImage: vi.fn(), fillRect: vi.fn(),
      getImageData: (_x: number, _y: number, width: number, height: number) => ({
        width, height, data: new Uint8ClampedArray(width * height * 4).fill(255),
      }),
    } as unknown as CanvasRenderingContext2D);
    vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue("data:image/png;base64,UXE=");
    await view("/behance-cover-checker");
    await act(async () => {
      fireEvent.change(field(/Выбрать обложку/), { target: { files: [new File(["test"], "private.png", { type: "image/png" })] } });
    });
    expect(screen.getByAltText("Текущая миниатюра с обрезкой")).toBeInTheDocument();
    await switchTab();
    expect(image.close).toHaveBeenCalledTimes(1);
    expect(screen.queryByAltText("Текущая миниатюра с обрезкой")).toBeNull();
  });
});
