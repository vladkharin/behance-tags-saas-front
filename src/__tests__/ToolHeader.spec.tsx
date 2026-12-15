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
      "/behance-tag-generator", "#tg-editor", "/tags", "/guides", "/demo",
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

  it.each(["titles", "description", "tags", "cover"] as const)("links from %s to the audit without project data", current => {
    render(<MemoryRouter><ToolHeader en={false} current={current} /></MemoryRouter>);
    const toggle = screen.getByRole("button", { name: "Меню" });
    fireEvent.click(toggle);
    const audit = screen.getByRole("link", { name: "Аудит" });
    expect(audit).toHaveAttribute("href", "/behance-project-audit");
    fireEvent.click(audit);
    expect(toggle).toHaveAttribute("aria-expanded", "false");
  });
});
