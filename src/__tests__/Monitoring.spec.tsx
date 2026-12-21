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
it("preserves phrases and blocks malformed or over-budget imports before submission", () => {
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
  const button = screen.getByText(/Запустить анализ кейса/).closest("button")!;
  const phrases = Array.from({ length: 501 }, (_, i) => "logo design " + i);
  const write = (value: string) =>
    fireEvent.change(field, { target: { value } });
  for (const value of [
    "#,,",
    "x".repeat(121),
    phrases.join("\n"),
    phrases.slice(0, 176).join("\n"),
  ]) {
    write(value);
    expect(button).toBeDisabled();
    fireEvent.submit(button.closest("form")!);
  }
  expect(onImport).not.toHaveBeenCalled();
  write(phrases.slice(0, 175).join("\r\n") + "\n#Logo   Design 1");
  expect(screen.getByText(/Минимальный расход — 175/)).toBeInTheDocument();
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
