import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { LandingPage } from "../pages/LandingPage";
import { ThemeProvider } from "../context/ThemeContext";
import { ToastProvider, useToast } from "../context/ToastContext";
import { recordCtaClick } from "../services/acquisition";
import { clearPendingProject, readPendingProject, savePendingProject } from "../services/pendingProject";
import { GUIDES_ARTICLES } from "../data/guidesData";
import { i18n } from "../test/setup";

vi.mock("../services/acquisition", async original => ({
  ...await original<typeof import("../services/acquisition")>(),
  recordCtaClick: vi.fn(),
}));
vi.mock("../services/pendingProject", async (original) => ({
  ...await original<typeof import("../services/pendingProject")>(),
  savePendingProject: vi.fn(),
}));

function Feedback() {
  const { toasts } = useToast();
  return <output aria-label="Feedback">{toasts.map(toast => toast.message).join(" ")}</output>;
}

function view() {
  const onNavigateAuth = vi.fn();
  const onTryDemo = vi.fn();
  render(
    <MemoryRouter initialEntries={["/"]}>
      <ThemeProvider>
        <ToastProvider>
          <LandingPage
            onNavigateAuth={onNavigateAuth}
            onTryDemo={onTryDemo}
            onNavigatePlans={vi.fn()}
            onNavigateLegal={vi.fn()}
          />
          <Feedback />
        </ToastProvider>
      </ThemeProvider>
    </MemoryRouter>,
  );
  return { onNavigateAuth, onTryDemo };
}

beforeEach(async () => {
  vi.clearAllMocks();
  clearPendingProject();
  vi.mocked(recordCtaClick).mockResolvedValue(undefined);
  vi.mocked(savePendingProject).mockReturnValue({ saved: true, persisted: true });
  await i18n.changeLanguage("ru");
});

afterEach(async () => {
  cleanup();
  vi.restoreAllMocks();
  await i18n.changeLanguage("ru");
});

describe("Landing project link handoff", () => {
  it.each(["ru", "en"])("offers a public Workshop example without submitting a project (%s)", async language => {
    await i18n.changeLanguage(language);
    const { onNavigateAuth } = view();
    const en = language === "en";
    const pitch = screen.getByRole("region", { name: en ? /Combine the best parts/ : /Соберите текст кейса/ });
    expect(pitch).toHaveTextContent(en ? /for free.*paid Workshop.*one file/ : /бесплатно.*платной Мастерской.*одним файлом/);
    const sample = within(pitch).getByRole("link", { name: en ? /Linea.*new tab/i : /Linea.*новой вкладке/i });
    expect(sample).toHaveAttribute("href", "/behance-description-generator#workshop");
    expect(sample).toHaveAttribute("target", "_blank");
    expect(sample).toHaveAttribute("rel", "noopener noreferrer");
    expect(sample.closest("form")).toBeNull();
    fireEvent.click(sample);
    expect(recordCtaClick).not.toHaveBeenCalled();
    expect(savePendingProject).not.toHaveBeenCalled();
    expect(onNavigateAuth).not.toHaveBeenCalled();
  });

  it.each(["ru", "en"])("groups the public tools outside the project form (%s)", async language => {
    await i18n.changeLanguage(language);
    const { onNavigateAuth } = view();
    const link = screen.getByRole("link", { name: language === "en" ? /Find tags for Behance/ : /Подобрать теги для Behance/ });
    expect(link).toHaveAttribute("href", "/behance-tag-generator");
    expect(link).toHaveTextContent(language === "en" ? /Describe your project.*manually/ : /По описанию проекта или вручную/);
    expect(link.closest("form")).toBeNull();
    const titles = screen.getByRole("link", { name: language === "en" ? /Behance project title generator/ : /Генератор названий для Behance/ });
    expect(titles).toHaveAttribute("href", "/behance-title-generator");
    expect(titles.closest("form")).toBeNull();
    expect(titles.parentElement).toBe(link.parentElement);
    const descriptions = screen.getByRole("link", { name: language === "en" ? /Behance project description/ : /Описание проекта на Behance/ });
    expect(descriptions).toHaveAttribute("href", "/behance-description-generator");
    expect(descriptions.closest("form")).toBeNull();
    expect(descriptions.parentElement).toBe(link.parentElement);
    expect(descriptions).toHaveTextContent(language === "en" ? /summary and a full case study/ : /краткое описание и текст кейса/);
    const covers = screen.getByRole("link", { name: language === "en" ? /Behance cover checker/ : /Проверка обложки Behance/ });
    expect(covers).toHaveAttribute("href", "/behance-cover-checker");
    expect(covers.closest("form")).toBeNull();
    expect(covers.parentElement).toBe(link.parentElement);
    expect(covers).toHaveTextContent("202 × 158");
    const audit = screen.getByRole("link", { name: language === "en" ? /Behance project audit/ : /Аудит кейса Behance/ });
    expect(audit).toHaveAttribute("href", "/behance-project-audit");
    expect(audit.closest("form")).toBeNull();
    expect(audit.parentElement).toBe(link.parentElement);
    expect(audit).toHaveTextContent(language === "en" ? /required fields.*duplicate tags/ : /обязательные поля.*повторы в тегах/);
    const compare = screen.getByRole("link", { name: language === "en" ? /Behance competitor analysis/ : /Анализ конкурентов на Behance/ });
    expect(compare).toHaveAttribute("href", "/behance-competitor-analysis");
    expect(compare.closest("form")).toBeNull();
    expect(compare.parentElement).toBe(link.parentElement);
    expect(compare).toHaveTextContent(language === "en" ? /1–3 similar projects.*one edit/ : /1–3 похожих работ.*одну правку/);
    const tools = screen.getByRole("navigation", { name: language === "en" ? "Tools for publishing on Behance" : "Инструменты для публикации на Behance" });
    expect(within(tools).getAllByRole("link")).toEqual([titles, descriptions, covers, link, audit, compare]);
    fireEvent.click(titles);
    fireEvent.click(descriptions);
    fireEvent.click(link);
    fireEvent.click(covers);
    fireEvent.click(audit);
    fireEvent.click(compare);
    expect(onNavigateAuth).not.toHaveBeenCalled();
    expect(recordCtaClick).not.toHaveBeenCalled();
    expect(savePendingProject).not.toHaveBeenCalled();
  });

  it.each(["ru", "en"])("moves focus to the tools from desktop or mobile and supports Escape (%s)", async language => {
    await i18n.changeLanguage(language);
    const { onNavigateAuth } = view();
    const name = language === "en" ? "Tools" : "Инструменты";
    const tools = screen.getByRole("navigation", { name: language === "en" ? "Tools for publishing on Behance" : "Инструменты для публикации на Behance" });
    expect(tools).toHaveAttribute("id", "behance-tools");
    expect(tools).toHaveAttribute("tabindex", "-1");
    const header = within(screen.getByRole("banner"));
    const desktop = header.getByRole("link", { name });
    expect(desktop).toHaveAttribute("href", "#behance-tools");
    fireEvent.click(desktop);
    expect(tools).toHaveFocus();
    const toggle = header.getByRole("button", { name: language === "en" ? "Menu" : "Меню" });
    const menu = () => header.getByRole("navigation", { name: language === "en" ? "Navigation" : "Навигация" });
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    fireEvent.keyDown(within(menu()).getByRole("link", { name }), { key: "Escape" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(toggle).toHaveFocus();
    fireEvent.click(toggle);
    const mobile = menu();
    const link = within(mobile).getByRole("link", { name });
    expect(link).toHaveAttribute("href", "#behance-tools");
    fireEvent.click(link);
    expect(mobile).not.toBeInTheDocument();
    expect(tools).toHaveFocus();
    expect(onNavigateAuth).not.toHaveBeenCalled();
    expect(savePendingProject).not.toHaveBeenCalled();
  });

  it.each(["ru", "en"])("saves a cleaned project link before registration without waiting for analytics (%s)", async (language) => {
    await i18n.changeLanguage(language);
    vi.mocked(recordCtaClick).mockImplementationOnce(() => new Promise(() => undefined));
    const { onNavigateAuth } = view();
    const input = screen.getByLabelText(i18n.t("landing.projectLink.label"));
    expect(input).toHaveAttribute("type", "url");
    expect(input).toHaveAttribute("inputmode", "url");
    // A native submit without JavaScript must not place this link in a GET query.
    expect(input).not.toHaveAttribute("name");
    fireEvent.change(input, { target: { value: "https://behance.net/gallery/123456789/Project?utm_source=private#section" } });
    fireEvent.submit(input.closest("form")!);
    expect(savePendingProject).toHaveBeenCalledWith("https://www.behance.net/gallery/123456789/Project");
    expect(onNavigateAuth).toHaveBeenCalledWith("register");
    expect(recordCtaClick).toHaveBeenCalledTimes(1);
    expect(recordCtaClick).toHaveBeenCalledWith("/", "landing_project_submit");
    expect(JSON.stringify(vi.mocked(recordCtaClick).mock.calls)).not.toContain("123456789");
  });

  it.each(["", "https://behance.net/profile", "https://behance.net.evil.example/gallery/123/Project", "https://secret:password@www.behance.net/gallery/123/Project"])("blocks invalid input without saving or navigating: %s", (url) => {
    const { onNavigateAuth } = view();
    const input = screen.getByLabelText(i18n.t("landing.projectLink.label"));
    fireEvent.change(input, { target: { value: url } });
    fireEvent.submit(input.closest("form")!);
    expect(screen.getByRole("alert")).toHaveTextContent(i18n.t("landing.projectLink.invalid"));
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(onNavigateAuth).not.toHaveBeenCalled();
    expect(savePendingProject).not.toHaveBeenCalled();
    expect(recordCtaClick).not.toHaveBeenCalled();
  });

  it.each(["landing.nav.startFree", "landing.cta.startBtn", "landing.projectLink.withoutLink"])("allows registration without a project using %s", (key) => {
    const { onNavigateAuth } = view();
    // Header and footer retain their existing free registration path; the
    // explicit alternative beside the form also ignores unsubmitted input.
    const name = key === "landing.cta.startBtn" ? /Начать бесплатно прямо сейчас/ : i18n.t(key);
    fireEvent.click(screen.getByRole("button", { name }));
    expect(onNavigateAuth).toHaveBeenCalledWith("register");
    expect(recordCtaClick).toHaveBeenCalledTimes(1);
    expect(recordCtaClick).toHaveBeenCalledWith("/", "landing_register");
    expect(savePendingProject).not.toHaveBeenCalled();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("does not count a rejected draft as submitted", () => {
    vi.mocked(savePendingProject).mockReturnValue({ saved: false, persisted: false });
    const { onNavigateAuth } = view();
    const input = screen.getByLabelText(i18n.t("landing.projectLink.label"));
    fireEvent.change(input, { target: { value: "https://www.behance.net/gallery/123456789/Project" } });
    fireEvent.submit(input.closest("form")!);
    expect(onNavigateAuth).not.toHaveBeenCalled();
    expect(recordCtaClick).not.toHaveBeenCalled();
  });

  it("continues with the in-memory draft and a plain notice when persistence is unavailable", () => {
    vi.mocked(savePendingProject).mockReturnValue({ saved: true, persisted: false });
    const { onNavigateAuth } = view();
    const input = screen.getByLabelText(i18n.t("landing.projectLink.label"));
    fireEvent.change(input, { target: { value: "https://www.behance.net/gallery/123456789/Project" } });
    fireEvent.submit(input.closest("form")!);
    expect(onNavigateAuth).toHaveBeenCalledWith("register");
    expect(screen.getByLabelText("Feedback")).toHaveTextContent(i18n.t("pendingProject.notPersisted"));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("clears a previously saved draft only when explicitly continuing without a link", async () => {
    const pending = await vi.importActual<typeof import("../services/pendingProject")>("../services/pendingProject");
    pending.savePendingProject("https://www.behance.net/gallery/123456789/Project");
    expect(readPendingProject()?.url).toBe("https://www.behance.net/gallery/123456789/Project");
    const { onNavigateAuth } = view();
    fireEvent.click(screen.getByRole("button", { name: i18n.t("landing.nav.startFree") }));
    expect(readPendingProject()?.url).toBe("https://www.behance.net/gallery/123456789/Project");
    fireEvent.click(screen.getByRole("button", { name: i18n.t("landing.projectLink.withoutLink") }));
    expect(onNavigateAuth).toHaveBeenCalledWith("register");
    expect(readPendingProject()).toBeNull();
  });

  it("keeps demo navigation available without a project link", () => {
    const { onTryDemo } = view();
    fireEvent.click(screen.getAllByRole("button", { name: i18n.t("landing.hero.viewDemoBtn") })[0]);
    expect(onTryDemo).toHaveBeenCalledOnce();
    expect(savePendingProject).not.toHaveBeenCalled();
  });
});

describe("Latest homepage guides", () => {
  it("shows the newest article first, retains three cards and never reorders the source array", () => {
    const before = GUIDES_ARTICLES.map(article => article.slug);
    view();
    const section = screen.getByRole("heading", { name: i18n.t("landing.guides.title") }).closest("section")!;
    const links = within(section).getAllByRole("link").filter(link => link.getAttribute("href")?.startsWith("/guides/"));
    expect(links).toHaveLength(3);
    expect(links[0]).toHaveAttribute("href", "/guides/statistika-behance-i-pozicii-po-tegam");
    const expected = [...GUIDES_ARTICLES].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)).slice(0, 3);
    expect(links.map(link => link.getAttribute("href"))).toEqual(expected.map(article => `/guides/${article.slug}`));
    expect(GUIDES_ARTICLES.map(article => article.slug)).toEqual(before);
  });
});

it.each(["ru", "en"])("keeps the public measurements separate from the demo and offers both files (%s)", async lang => {
  await i18n.changeLanguage(lang);
  view();
  const article = screen.getByRole("article", { name: /Behance/ });
  expect(within(article).getAllByRole("row")).toHaveLength(7);
  expect(within(article).getAllByText("0 / 10")).toHaveLength(6);
  for (const file of ["beranked-2026-12", "behance-rank-check-journal"]) {
    expect(article.querySelector('a[download][target="_blank"][href="/downloads/' + file + '-' + lang + '.csv"]')).toBeTruthy();
  }
  expect(article).toHaveTextContent(lang === "en" ? "Hypothetical example" : "Условный пример расчёта");
});
