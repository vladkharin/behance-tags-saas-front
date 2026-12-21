import { expect, it, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { AddProjectView } from "../components/dashboard/AddProjectView";
import { PositionDrops } from "../components/dashboard/PositionDrops";
import { SelectedScan } from "../components/dashboard/SelectedScan";
import { ThemeContext } from "../context/ThemeContextInstance";
import { ToastProvider } from "../context/ToastContext";
import { copyText } from "../utils/clipboard";

vi.mock("../utils/clipboard", () => ({ copyText: vi.fn(async () => true) }));
const tags = [
  ["logo", 11, 40],
  ["name", 9, -1],
  ["site", null, 90],
  ["brand", 10, 8],
  ["ux", -1, -1],
  ["render", 4, null],
  ["test", 1, 101],
  ["app", 5, 0],
].map(([tag, previousRank, currentRank]) => ({
  tag: String(tag),
  previousRank: previousRank as number | null,
  currentRank: currentRank as number | null,
  onChart: true,
  previousCheckedAt: "2026-12-01T10:00:00Z",
  checkedAt: "2026-12-01T12:00:00Z",
}));
it("preserves phrases and blocks malformed or oversized imports before submission", () => {
  const onImport = vi.fn();
  render(
    <ThemeContext.Provider value={{ theme: "light", toggleTheme: vi.fn() }}>
      <ToastProvider>
        <AddProjectView
          hasCustomTags
          actionLoading={false}
          onImport={onImport}
          initialUrl="https://www.behance.net/gallery/255061209/BeRanked"
          balance={175}
          onTryDemo={vi.fn()}
          onOpenMobileMenu={vi.fn()}
        />
      </ToastProvider>
    </ThemeContext.Provider>,
  );
  fireEvent.click(screen.getByText(/дополнительные кастомные/));
  const field = screen.getByLabelText("Свои поисковые фразы");
  const button = screen.getByText(/Рассчитать стоимость/).closest("button")!;
  const phrases = Array.from({ length: 501 }, (_, i) => "logo design " + i);
  const write = (value: string) =>
    fireEvent.change(field, { target: { value } });
  for (const value of [
    "#,,",
    "x".repeat(121),
    phrases.join("\n"),

  ]) {
    write(value);
    expect(button).toBeDisabled();
    fireEvent.submit(button.closest("form")!);
  }
  expect(onImport).not.toHaveBeenCalled();
  write(phrases.slice(0, 175).join("\r\n") + "\n#Logo   Design 1");
  expect(screen.getByText(/Своих фраз — 175/)).toBeInTheDocument();
  expect(screen.getByText(/только после подтверждения суммы/)).toBeInTheDocument();
  expect(button).toHaveAttribute("aria-describedby", "import-cost");
  expect(button).toBeEnabled();
  fireEvent.click(button);
  expect(onImport).toHaveBeenCalledWith(
    expect.any(String),
    phrases.slice(0, 175),
  );
});
it("distinguishes a numeric loss from an exit, exports only the chosen group and suppresses failed runs", async () => {
  const { rerender } = render(
    <PositionDrops tags={tags} en={false} status="IDLE" />,
  );
  fireEvent.click(screen.getByText(/Потеряли позиции/));
  expect(screen.getByText("Сравнили 4 из 8")).toBeInTheDocument();
  expect(screen.getByText("−29")).toBeInTheDocument();
  expect(
    screen.getByText("Выход из топ-10, топ-30, топ-100"),
  ).toBeInTheDocument();
  expect(screen.queryByText("#site")).toBeNull();
  fireEvent.click(screen.getByRole("checkbox"));
  fireEvent.click(screen.getByText("Скопировать для Excel"));
  await screen.findByText("Скопировано");
  expect(copyText).toHaveBeenCalledWith(expect.stringContaining("#name\t"));
  expect(copyText).not.toHaveBeenCalledWith(expect.stringContaining("#logo"));
  rerender(<PositionDrops tags={tags} en status="FAILED" />);
  expect(screen.queryByText(/Lost positions/)).toBeNull();
  rerender(<PositionDrops tags={tags.slice(2, 3)} en status="IDLE" />);
  expect(screen.getByText("Two checks needed")).toBeInTheDocument();
});
it.each([8, 100])(
  "offers a partial scan with a balance of %i even if all tags are affordable",
  async (available) => {
    const submit = vi.fn(async () => true);
    render(
      <SelectedScan
        tags={tags}
        project="Sample"
        en
        available={available}
        busy={false}
        submit={submit}
      />,
    );
    fireEvent.click(screen.getByText("Check selected tags only"));
    fireEvent.click(screen.getByLabelText("logo"));
    fireEvent.click(screen.getByText("Review selection"));
    expect(submit).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText(/Run scan/));
    await waitFor(() => expect(submit).toHaveBeenCalledWith(["logo"]));
  },
);
it("blocks review when balance changes and allows editing after a failed request", async () => {
  const submit = vi.fn(async () => false);
  const panel = (available: number) => (
    <SelectedScan
      tags={tags}
      project="Sample"
      en
      available={available}
      busy={false}
      submit={submit}
    />
  );
  const { rerender } = render(panel(0));
  expect(screen.queryByText("Check selected tags only")).toBeNull();
  rerender(panel(8));
  fireEvent.click(screen.getByText("Check selected tags only"));
  fireEvent.click(screen.getByLabelText("logo"));
  fireEvent.click(screen.getByLabelText("name"));
  fireEvent.click(screen.getByText("Review selection"));
  rerender(panel(1));
  expect(screen.getByText(/Run scan/)).toBeDisabled();
  fireEvent.click(screen.getByText("Edit"));
  fireEvent.click(screen.getByLabelText("name"));
  fireEvent.click(screen.getByText("Review selection"));
  fireEvent.click(screen.getByText(/Run scan/));
  await waitFor(() => expect(screen.getByText("Edit")).toBeEnabled());
  expect(submit).toHaveBeenCalledWith(["logo"]);
  fireEvent.click(screen.getByText("Edit"));
  expect(screen.getByLabelText("logo")).toBeChecked();
});
it("offers the reviewed column for manual copy when clipboard access fails", async () => {
  const { SearchIdeas } = await import("../components/dashboard/SearchIdeas");
  const onDraft = vi.fn();
  render(
    <SearchIdeas
      title=""
      active={[]}
      en
      busy={false}
      onDraft={onDraft}
      onDirty={vi.fn()}
    />,
  );
  fireEvent.click(screen.getByText("Explore search phrases"));
  fireEvent.change(screen.getByLabelText(/^Services/), {
    target: { value: "logo design" },
  });
  fireEvent.change(screen.getByLabelText(/^Niches/), {
    target: { value: "cafe, hotel" },
  });
  fireEvent.click(screen.getByText(/Combined · 2/));
  fireEvent.click(screen.getByText("Select visible group"));
  vi.mocked(copyText).mockResolvedValueOnce(false);
  fireEvent.click(screen.getByText("Copy for Excel"));
  expect(await screen.findByLabelText("Copy manually")).toHaveValue(
    "cafe logo design\nhotel logo design",
  );
  expect(onDraft).not.toHaveBeenCalled();
});

it("marks a public project as a competitor without starting an import", () => {
  const onImport = vi.fn();
  const url = "https://www.behance.net/gallery/255061209/BeRanked";
  render(
    <ThemeContext.Provider value={{theme:"dark",toggleTheme:vi.fn()}}>
      <ToastProvider>
        <AddProjectView hasCustomTags actionLoading={false} onImport={onImport} initialUrl={url}
          onTryDemo={vi.fn()} onOpenMobileMenu={vi.fn()} />
      </ToastProvider>
    </ThemeContext.Provider>
  );
  expect(screen.getByRole("radio", {name:"Мой кейс"})).toBeChecked();
  const competitor = screen.getByRole("radio", {name:"Конкурент"});
  fireEvent.click(competitor);
  expect(screen.getByText(/Для нового конкурента автопроверка выключена/)).toBeVisible();
  expect(onImport).not.toHaveBeenCalled();
  fireEvent.submit(competitor.closest("form")!);
  expect(onImport).toHaveBeenCalledWith(url, undefined, true);
});
