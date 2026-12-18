import { analyticsService } from "../services/analyticsService";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, useLocation, useNavigate } from "react-router-dom";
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
  authService: {
    logout: vi.fn(),
    login: vi.fn(async () => ({ user: "bob", access_token: "bob-session" })),
    verifyCode: vi.fn(async () => ({ user: "bob", access_token: "bob-session" })),
  },
}));
vi.mock("../context/ThemeContextInstance", () => ({
  useTheme: () => ({ theme: "light", toggleTheme: vi.fn() }),
}));
vi.mock("../components/AuthForm", () => ({ AuthForm: () => <div>Sign in</div> }));
vi.mock("../pages/Dashboard", () => ({ Dashboard: () => <div>Dashboard</div> }));
vi.mock("../utils/coverImage", () => ({ decodeCover: vi.fn() }));
vi.mock("../services/acquisition", async original => ({
  ...await original<typeof import("../services/acquisition")>(),
  recordCtaClick: vi.fn(),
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
  const { profile, login, verifyCode, logout } = useAuth();
  const { pathname, search, hash, state } = useLocation();
  const go = useNavigate();
  return <aside>
    <div data-testid="profile">{profile?.id ?? "guest"}</div>
    <code data-testid="route">{JSON.stringify([pathname, search, hash, state])}</code>
    <button onClick={logout}>Logout</button>
    <button onClick={() => void login({ email: "bob@example.test" })}>Login as Bob</button>
    <button onClick={() => void verifyCode({ email: "bob@example.test", code: "123456" })}>Verify Bob</button>
    <button onClick={() => go(-1)}>Back</button>
    <button onClick={() => go(1)}>Forward</button>
    <button onClick={() => go(titlePath)}>Title editor</button>
    <button onClick={() => go(descriptionPath)}>Description editor</button>
  </aside>;
}

function account(id: string) {
  localStorage.setItem("userId", id);
  localStorage.setItem("token", id + "-session");
}
function mount(path: string, state: Record<string, boolean> | null = null) {
  return render(<MemoryRouter initialEntries={[{ pathname: path, state }]}>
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
const expectRoute = (path: string, state: Record<string, boolean> | null = null) =>
  expect(screen.getByTestId("route").textContent).toBe(JSON.stringify([path, "", "", state]));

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

  it.each(["Login as Bob", "Verify Bob"])("returns to the guest's comparison and awaits transfer after %s", async action => {
    localStorage.clear();
    await view(comparisonPath, "guest");
    preparePair();
    expect(transfer()).toBeNull();
    fireEvent.click(screen.getByRole("link", { name: "Войти в BeRanked" }));
    expectRoute("/auth", { returnToComparison: true });
    expect(readPendingProject()).toBeNull();
    const finish = deferProfile();
    await act(async () => { click(action); });
    expect(transfer()).toBeNull();
    expect(screen.queryByText("Dashboard")).toBeNull();
    await finish();
    expectRoute(comparisonPath, { focusMonitor: true });
    expect(screen.getByDisplayValue(title)).toBeVisible();
    expect(screen.getByDisplayValue(referenceTitle)).toBeVisible();
    expect(screen.getByText("bob@example.test")).toBeVisible();
    const heading = screen.getByRole("heading", { name: "Проверка позиций после публикации" });
    await waitFor(() => expect(heading).toHaveFocus());
    expect(JSON.stringify(sessionStorage)).not.toMatch(/Violet|Orchid|111111111|222222222/);
    expect(readPendingProject()).toBeNull();
    click(send);
    await screen.findByText("Dashboard");
    expectRoute("/");
    expect(readPendingProject()).toMatchObject({ url: ownUrl, accountId: "bob" });
    expect(JSON.stringify(sessionStorage)).not.toContain(referenceUrl);
  });

  it("keeps ordinary sign-in bound for the dashboard even when there is a comparison", async () => {
    localStorage.clear();
    await view(comparisonPath, "guest");
    preparePair();
    fireEvent.click(screen.getByRole("link", { name: "Войти" }));
    expectRoute("/auth");
    click("Login as Bob");
    await screen.findByText("Dashboard");
    expectRoute("/");
    expect(readPendingProject()).toBeNull();
  });

  it("does not prepare a return to a comparison without the owner's own published link", async () => {
    localStorage.clear();
    await view(comparisonPath, "guest");
    preparePair();
    const own = within(screen.getByRole("group", { name: "Мой кейс" }));
    change(own.getByLabelText(/^Ссылка/), "");
    click("Сравнить ещё раз");
    fireEvent.click(screen.getByRole("link", { name: "Войти в BeRanked" }));
    expectRoute("/auth");
    click("Login as Bob");
    await screen.findByText("Dashboard");
    expectRoute("/");
    expect(readPendingProject()).toBeNull();
  });

  it("ignores a return flag on reload when the comparison is no longer in memory", async () => {
    localStorage.clear();
    mount("/auth", { returnToComparison: true });
    click("Login as Bob");
    await screen.findByText("Dashboard");
    expectRoute("/");
    expect(readPendingProject()).toBeNull();
  });

  it("drops the return flag if a different tab signs in while the guest is at the login form", async () => {
    localStorage.clear();
    await view(comparisonPath, "guest");
    preparePair();
    fireEvent.click(screen.getByRole("link", { name: "Войти в BeRanked" }));
    expectRoute("/auth", { returnToComparison: true });
    await switchTab();
    expectRoute("/");
    expect(screen.getByText("Dashboard")).toBeVisible();
    click("Back");
    expectRoute(comparisonPath);
    expectEmptyPair();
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

describe("Workshop sign-in from an actual result", () => {
  const carry = "Оставить текст во вкладке и войти";
  const audit = "/behance-project-audit";
  async function guestTitle() {
    localStorage.clear();
    await view(titlePath, "guest");
    change(field(/^Что вы сделали/), "Мобильное приложение");
    change(field(/^Бренд или проект/), "Violet Studio");
    click("Предложить названия");
    change(field(/^Итоговое название/), title);
    click(carry);
    expectRoute("/auth",{workshopLogin:true});
  }
  it.each(["Login as Bob","Verify Bob"])("returns the chosen text only on a deliberate %s", async action => {
    await guestTitle();
    expectNoDraft();
    click(action);
    const copy = await screen.findByText(/Текст до входа/);
    expect(copy).toHaveTextContent("bob@example.test");
    expect(copy.parentElement?.querySelector("pre")?.textContent).toBe(title);
    expect(screen.getByTestId("route")).toHaveTextContent(titlePath);
    expect(screen.getByTestId("route")).toHaveTextContent("#workshop");
    expect(screen.getByTestId("route")).not.toHaveTextContent("Violet");
    expect(JSON.stringify([localStorage,sessionStorage])).not.toContain("Violet");
    expect(screen.queryByText("Подтвердить и сохранить на сервере")).toBeNull();
    click("Убрать перенесённую копию");
    expect(screen.queryByText(/Текст до входа/)).toBeNull();
  });
  it("keeps a personal description through price lookup, sign-in and the return to Workshop",async () => {
    localStorage.clear();
    const prices=vi.spyOn(analyticsService,"getBillingAvailability").mockResolvedValue({
      usdFuel:[], workshop:{days:30,rub:249,usd:5},
    });
    try {
      await view(descriptionPath,"guest");
      change(field(/^Название проекта/),title);
      change(field(/^Задача/),task);
      change(field(/^Моя роль/),"Дизайнер интерфейса");
      click("Составить описание");
      click("Стоимость Мастерской");
      expect(await screen.findByText("249 ₽ · Robokassa или $5 · Lava.top")).toBeInTheDocument();
      expect(screen.queryByRole("link",{name:/Стоимость Мастерской/})).toBeNull();
      expect(screen.getByRole('textbox',{name:'Задача'})).toHaveValue(task);
      click(carry);
      expectRoute("/auth",{workshopLogin:true});
      click("Login as Bob");
      const copy=await screen.findByText(/Текст до входа/);
      expect(copy).toHaveTextContent("bob@example.test");
      expect(copy.parentElement?.querySelector("pre")).toHaveTextContent("Violet Studio");
      expect(screen.getByTestId("route")).toHaveTextContent(descriptionPath);
      expect(screen.getByRole("link",{name:/Стоимость Мастерской/})).toHaveAttribute("target","_blank");
      expect(JSON.stringify([localStorage,sessionStorage])).not.toContain("Violet");
    } finally { prices.mockRestore(); }
  });
  it("discards guest intent on a separate tab login",async () => {
    await guestTitle();
    await switchTab();
    expect(screen.queryByText(/Текст до входа/)).toBeNull();
    expectNoDraft();
    expectRoute("/");
  });
  it("returns a checked audit to its tool and drops the copy on logout",async () => {
    localStorage.clear();
    await view(audit,"guest");
    change(field(/^Название/),title);
    click("Проверить кейс");
    click(carry);
    click("Login as Bob");
    const copy = await screen.findByText(/Текст до входа/);
    expect(copy.parentElement?.querySelector("pre")).toHaveTextContent(title);
    expect(screen.getByTestId("route")).toHaveTextContent(audit);
    click("Logout");
    expectNoDraft();
    expect(screen.queryByText(/Текст до входа/)).toBeNull();
  });
  it("does not offer an upload for a sample, a stale report or empty text",async () => {
    localStorage.clear();
    await view(audit,"guest");
    expect(screen.queryByText(carry)).toBeNull();
    click("Проверить пример");
    expect(screen.queryByText(carry)).toBeNull();
    expect(screen.getByText("Войти и посмотреть версии")).toHaveAttribute("href","/auth?workshop=history&tool=audit");
    click("Очистить всё");
    change(field(/^Название/),title);
    click("Проверить кейс");
    expect(screen.getByText(carry)).toBeInTheDocument();
    change(field(/^Название/),title + " v2");
    expect(screen.queryByText(carry)).toBeNull();
  });
});

it("removes the temporary Workshop copy when returning to the previous tool, including Forward",async () => {
  localStorage.clear();
  await view(comparisonPath,"guest");
  preparePair();
  click("Оставить текст во вкладке и войти");
  click("Login as Bob");
  await screen.findByText(/Текст до входа/);
  click("Back");
  expect(screen.queryByText(/Текст до входа/)).toBeNull();
  click("Forward");
  expect(screen.queryByText(/Текст до входа/)).toBeNull();
});
