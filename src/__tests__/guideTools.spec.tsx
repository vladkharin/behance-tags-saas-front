import { describe, expect, it } from "vitest";
import { render, screen, within, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { I18nextProvider } from "react-i18next";
import { ThemeProvider } from "../context/ThemeContext";
import { GuidesListPage } from "../pages/GuidesListPage";
import { caseTools, findCaseTools, workshopTools } from "../data/caseTools";
import { getLocalizedArticle, GUIDES_ARTICLES } from "../data/guidesData";
import { i18n } from "../test/setup";

describe("Tools in guides", () => {
  it.each(["ru","en"])("finds a tool without an article match in %s", async language => {
    await i18n.changeLanguage(language);
    render(<I18nextProvider i18n={i18n}><MemoryRouter><ThemeProvider>
      <GuidesListPage />
    </ThemeProvider></MemoryRouter></I18nextProvider>);
    const box = screen.getByRole("searchbox");
    const nav = () => screen.getByRole("navigation", {name:/Бесплатные инструменты|Free Behance tools/});
    expect(within(nav()).getAllByRole("link")).toHaveLength(6);
    fireEvent.change(box, {target:{value: language === "ru" ? "  обложка   Behance " : " COVER   thumbnail "}});
    expect(within(nav()).getByRole("link")).toHaveAttribute("href","/behance-cover-checker");
    expect(screen.queryByText(/Ничего не найдено|No results/)).toBeNull();
    fireEvent.change(box,{target:{value:"zzzzzzzzzz"}});
    expect(screen.getByText(/Ничего не найдено|No results/)).toBeVisible();
    fireEvent.change(box,{target:{value:"   "}});
    expect(within(nav()).getAllByRole("link")).toHaveLength(6);
  });
  it("keeps the free tag picker outside the five Workshop tools", () => {
    expect(workshopTools.map(t=>t.id)).toEqual(["titles","description","cover","audit","competitors"]);
    expect(findCaseTools("генератор тегов",false).map(t=>t.id)).toEqual(["tags"]);
  });
  it.each(["ru","en"])("pairs each exercise with a free tool in %s", language => {
    const guides=GUIDES_ARTICLES.filter(g=>/^(5-oshibok|algoritmy-poiska|statistika-behance)/.test(g.slug));
    expect(guides).toHaveLength(3);
    const html=guides.map(g=>getLocalizedArticle(g,language).contentHtml).join("");
    for (const tool of caseTools) expect(html).toContain('href="'+tool.to+'"');
  });
});
