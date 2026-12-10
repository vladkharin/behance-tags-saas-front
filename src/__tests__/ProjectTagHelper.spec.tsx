import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { ProjectTagHelper } from "../components/guides/ProjectTagHelper";
import { copyText } from "../utils/clipboard";
import { PROJECT_TAG_HELPER_MAX_CHARACTERS } from "../utils/projectTagHelper";

vi.mock("../utils/clipboard", () => ({ copyText: vi.fn() }));
beforeEach(() => { vi.clearAllMocks(); vi.mocked(copyText).mockResolvedValue(true); });
afterEach(cleanup);

const source = () => screen.getByRole("textbox", { name: "Исходный список" });
const prepare = () => fireEvent.click(screen.getByRole("button", { name: "Подготовить список" }));

describe("ProjectTagHelper", () => {
  it("only prepares on request, explains changes and copies the full multiword/case-preserving result", async () => {
    const action = vi.fn();
    render(<ProjectTagHelper language="ru" onAction={action} />);
    fireEvent.change(source(), { target: { value: "  brand   identity \nbrand identity\nBrand Identity\n\nui ux" } });
    expect(action).not.toHaveBeenCalled();
    expect(screen.queryByRole("textbox", { name: /Результат/ })).not.toBeInTheDocument();
    prepare();
    expect(screen.getByRole("textbox", { name: /Результат/ })).toHaveValue("brand identity\nBrand Identity\nui ux");
    expect(screen.getByRole("textbox", { name: /Результат/ })).toHaveAttribute("readonly");
    expect(screen.getByLabelText("Изменения отдельных элементов")).toHaveTextContent('"  brand   identity " → "brand identity"', { normalizeWhitespace: false });
    expect(screen.getByLabelText("Изменения отдельных элементов")).toHaveTextContent('точный дубликат удалён; совпадает с "brand identity"');
    expect(screen.getByText(/Варианты с разным регистром сохранены отдельно/)).toBeInTheDocument();
    expect(action.mock.calls).toEqual([["prepare"]]);
    fireEvent.click(screen.getByRole("button", { name: "Скопировать результат" }));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Скопировано."));
    expect(copyText).toHaveBeenCalledExactlyOnceWith("brand identity\nBrand Identity\nui ux");
    expect(action.mock.calls).toEqual([["prepare"], ["copy"]]);
  });

  it("invalidates an old result on both source changes and separator changes", () => {
    const action = vi.fn();
    render(<ProjectTagHelper language="ru" onAction={action} />);
    fireEvent.change(source(), { target: { value: "brand identity,logo design" } });
    prepare();
    expect(screen.getByRole("textbox", { name: /Результат/ })).toHaveValue("brand identity,logo design");
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "commas" } });
    expect(screen.queryByRole("button", { name: "Скопировать результат" })).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    prepare();
    expect(screen.getByRole("textbox", { name: /Результат/ })).toHaveValue("brand identity\nlogo design");
    fireEvent.change(source(), { target: { value: "new phrase" } });
    expect(screen.queryByRole("textbox", { name: /Результат/ })).not.toBeInTheDocument();
    expect(copyText).not.toHaveBeenCalled();
    expect(action.mock.calls).toEqual([["prepare"], ["prepare"]]);
  });

  it.each([false, "reject"] as const)("keeps a manually copyable result when clipboard fails (%s)", async outcome => {
    if (outcome === "reject") vi.mocked(copyText).mockRejectedValueOnce(new Error("denied"));
    else vi.mocked(copyText).mockResolvedValueOnce(false);
    const action = vi.fn();
    render(<ProjectTagHelper language="en-GB" onAction={action} />);
    fireEvent.change(screen.getByRole("textbox", { name: "Your original list" }), { target: { value: "mobile app\nui ux" } });
    fireEvent.click(screen.getByRole("button", { name: "Prepare list" }));
    fireEvent.click(screen.getByRole("button", { name: "Copy result" }));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Could not copy."));
    expect(screen.getByRole("status")).toHaveTextContent("copy it manually");
    expect(screen.getByRole("textbox", { name: "Prepared tags, one per line" })).toHaveValue("mobile app\nui ux");
    expect(action.mock.calls).toEqual([["prepare"]]);
  });

  it("does not announce an old asynchronous copy after the source has changed", async () => {
    let finish!: (copied: boolean) => void;
    vi.mocked(copyText).mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
    const action = vi.fn();
    render(<ProjectTagHelper language="ru" onAction={action} />);
    fireEvent.change(source(), { target: { value: "old phrase" } });
    prepare();
    fireEvent.click(screen.getByRole("button", { name: "Скопировать результат" }));
    fireEvent.change(source(), { target: { value: "new phrase" } });
    await act(async () => { finish(true); });
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    expect(screen.queryByRole("textbox", { name: /Результат/ })).not.toBeInTheDocument();
    expect(action.mock.calls).toEqual([["prepare"]]);
  });

  it("does not emit a late copy action after unmount", async () => {
    let finish!: (copied: boolean) => void;
    vi.mocked(copyText).mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
    const action = vi.fn();
    const view = render(<ProjectTagHelper language="ru" onAction={action} />);
    fireEvent.change(source(), { target: { value: "brand identity" } });
    prepare();
    fireEvent.click(screen.getByRole("button", { name: "Скопировать результат" }));
    view.unmount();
    await act(async () => { finish(true); });
    expect(action.mock.calls).toEqual([["prepare"]]);
  });

  it("warns above ten tags without truncating, and describes the separate Behance and tool limits", () => {
    render(<ProjectTagHelper language="ru" />);
    const tags = Array.from({ length: 11 }, (_, i) => `phrase ${i}`);
    fireEvent.change(source(), { target: { value: tags.join("\n") } });
    prepare();
    expect(screen.getByRole("textbox", { name: /Результат/ })).toHaveValue(tags.join("\n"));
    expect(screen.getByText(/В результате 11 тегов/)).toHaveTextContent("ничего не удалено");
    expect(screen.getByText(/Технические пределы этого помощника/)).toHaveTextContent("Это не лимиты поля Behance");
    expect(screen.getByRole("link", { name: /Behance позволяет добавить до 10 Project Tags/ })).toHaveAttribute("href", "https://help.behance.net/hc/en-us/articles/204483954-Guide-Project-Tags");
    expect(screen.getByRole("link", { name: "Посмотреть учебное демо" })).toHaveAttribute("href", "/demo");
  });

  it("rejects empty or oversized input without clearing it or reporting a successful action", () => {
    const action = vi.fn();
    render(<ProjectTagHelper language="ru" onAction={action} />);
    prepare();
    expect(screen.getByRole("status")).toHaveTextContent("хотя бы один непустой тег");
    const tooLong = "x".repeat(PROJECT_TAG_HELPER_MAX_CHARACTERS + 1);
    fireEvent.change(source(), { target: { value: tooLong } });
    prepare();
    expect(screen.getByRole("status")).toHaveTextContent("Ничего не сокращено");
    expect(source()).toHaveValue(tooLong);
    expect(screen.queryByRole("textbox", { name: /Результат/ })).not.toBeInTheDocument();
    expect(action).not.toHaveBeenCalled();
  });

  it("keeps list contents as React text and tolerates a throwing optional action callback", () => {
    const action = vi.fn(() => { throw new Error("reporting blocked"); });
    const view = render(<ProjectTagHelper language="ru" onAction={action} />);
    fireEvent.change(source(), { target: { value: " <img src=x onerror=alert(1)> " } });
    expect(() => prepare()).not.toThrow();
    expect(screen.getByRole("textbox", { name: /Результат/ })).toHaveValue("<img src=x onerror=alert(1)>");
    expect(view.container.querySelector("img")).toBeNull();
    expect(screen.getByRole("status")).toHaveTextContent("Подготовлено тегов: 1");
  });

  it("renders both languages without browser APIs or a provider", () => {
    for (const language of ["ru", "en"]) {
      const markup = renderToString(<ProjectTagHelper language={language} />);
      expect(markup).toContain('id="tag-list-helper"');
      expect(markup).toContain(language === "ru" ? "Подготовить свой список тегов" : "Prepare your tag list");
    }
    expect(copyText).not.toHaveBeenCalled();
  });
});
