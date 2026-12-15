import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ToolHeader } from "../components/ToolHeader";

vi.mock("../context/ThemeContextInstance", () => ({
  useTheme: () => ({ theme: "light", toggleTheme: vi.fn() }),
}));
vi.mock("../hooks/useAuth", () => ({ useAuth: () => ({ isAuthenticated: false }) }));

afterEach(cleanup);

describe("Public tool navigation", () => {
  it.each([false, true])("opens a keyboard-accessible audit menu and closes it on Escape (English: %s)", en => {
    render(<MemoryRouter><ToolHeader en={en} current="audit" /></MemoryRouter>);
    const menu = screen.getByRole("navigation", { name: en ? "Tools" : "Инструменты" });
    const toggle = screen.getByRole("button", { name: en ? "Menu" : "Меню" });
    expect(toggle).toHaveAttribute("aria-controls", menu.id);
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(menu).toHaveAttribute("data-open", "true");
    const links = within(menu).getAllByRole("link");
    expect(links[0]).toHaveFocus();
    expect(links.map(link => link.getAttribute("href"))).toEqual([
      "/behance-title-generator", "/behance-description-generator", "/behance-cover-checker",
      "/behance-tag-generator", "#tg-editor", "/behance-competitor-analysis", "/tags", "/guides", "/demo",
    ]);
    const current = within(menu).getByRole("link", { current: "page" });
    expect(current).toHaveAccessibleName(en ? "Audit" : "Аудит");
    expect(current).toHaveAttribute("href", "#tg-editor");
    fireEvent.keyDown(links[0], { key: "Escape" });
    expect(toggle).toHaveFocus();
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(toggle);
    fireEvent.click(current);
    expect(menu).toHaveAttribute("data-open", "false");
  });

  it.each([false, true])("marks the comparison page as current and links to the editor (English: %s)", en => {
    render(<MemoryRouter><ToolHeader en={en} current="competitors" /></MemoryRouter>);
    const active = screen.getByRole("link", { current: "page" });
    expect(active).toHaveAccessibleName(en ? "Compare" : "Сравнение");
    expect(active).toHaveAttribute("href", "#tg-editor");
    expect(screen.getByRole("link", { name: en ? "Audit" : "Аудит" })).toHaveAttribute("href", "/behance-project-audit");
  });

  it.each(["titles", "description", "tags", "cover", "audit"] as const)("links from %s to the comparison without project data", current => {
    render(<MemoryRouter><ToolHeader en={false} current={current} /></MemoryRouter>);
    const toggle = screen.getByRole("button", { name: "Меню" });
    fireEvent.click(toggle);
    if (current !== "audit") {
      expect(screen.getByRole("link", { name: "Аудит" })).toHaveAttribute("href", "/behance-project-audit");
    }
    const compare = screen.getByRole("link", { name: "Сравнение" });
    expect(compare).toHaveAttribute("href", "/behance-competitor-analysis");
    fireEvent.click(compare);
    expect(toggle).toHaveAttribute("aria-expanded", "false");
  });
});
