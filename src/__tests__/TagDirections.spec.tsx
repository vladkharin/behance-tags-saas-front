import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { NICHE_TAGS_DATA } from "../data/nicheTagsData";
import { DirectionComparison, DirectionLinks } from "../components/TagDirections";

const routes = NICHE_TAGS_DATA.map(({ slug }) => "/tags/" + slug);

describe.each([false, true])("Crawlable project examples (English %s)", en => {
  it("uses the current canonical category addresses", () => {
    render(<MemoryRouter><DirectionLinks en={en} /></MemoryRouter>);
    const nav = screen.getByRole("navigation", { name: en ? "Tag examples by project" : "Примеры тегов по типу проекта" });
    expect(within(nav).getAllByRole("link").map(a => a.getAttribute("href"))).toEqual(routes);
  });

  it.each(NICHE_TAGS_DATA.map(n => n.slug))("links %s to a different relevant example", slug => {
    render(<MemoryRouter><DirectionComparison slug={slug} en={en} /></MemoryRouter>);
    const link = screen.getByRole("link", { name: en ? /Compare tag examples/ : /Сравнить с примерами/ });
    expect(routes).toContain(link.getAttribute("href"));
    expect(link.getAttribute("href")).not.toBe("/tags/" + slug);
  });
});
