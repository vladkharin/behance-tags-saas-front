import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { GuideDetailPage } from "../pages/GuideDetailPage";
import { ThemeProvider } from "../context/ThemeContext";
import { AuthProvider } from "../context/AuthContext";
import { ToastProvider } from "../context/ToastContext";
import { i18n } from "../test/setup";
import { recordCtaClick, recordTagHelperAction, TAG_HELPER_PATH } from "../services/acquisition";

vi.mock("../services/acquisition", async (original) => ({
  ...await original<typeof import("../services/acquisition")>(),
  recordCtaClick: vi.fn().mockResolvedValue(undefined),
  recordTagHelperAction: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("../utils/clipboard", () => ({ copyText: vi.fn().mockResolvedValue(true) }));

function view(path = TAG_HELPER_PATH) {
  return render(<MemoryRouter initialEntries={[path]}><ThemeProvider><AuthProvider><ToastProvider><Routes>
    <Route path="/guides/:slug" element={<GuideDetailPage />} />
    <Route path="/demo" element={<p>Demo destination</p>} />
    <Route path="/behance-tag-generator" element={<p>Generator destination</p>} />
  </Routes><Location /></ToastProvider></AuthProvider></ThemeProvider></MemoryRouter>);
}
function Location() { const location = useLocation(); return <output aria-label="Current URL">{location.pathname}{location.search}{location.hash}</output>; }
afterEach(async () => { cleanup(); vi.clearAllMocks(); await i18n.changeLanguage("ru"); });

describe("The guide's tag helper handoff", () => {
  it.each(["ru", "en"])("reports only the generator shortcut and navigates even if telemetry fails (%s)", async language => {
    await i18n.changeLanguage(language);
    view(`${TAG_HELPER_PATH}?private=never-send`);
    expect(recordCtaClick).not.toHaveBeenCalled();
    vi.mocked(recordCtaClick).mockRejectedValueOnce(new Error("offline"));
    fireEvent.click(screen.getByRole("link", { name: language === "en" ? "Find tags for free" : "Подобрать теги бесплатно" }));
    expect(screen.getByText("Generator destination")).toBeInTheDocument();
    expect(screen.getByLabelText("Current URL").textContent).toBe("/behance-tag-generator");
    expect(recordCtaClick).toHaveBeenCalledExactlyOnceWith(TAG_HELPER_PATH, "guide_tags_generator");
    expect(recordTagHelperAction).not.toHaveBeenCalled();
  });

  it("normalizes the trailing slash without losing the source marker or helper anchor", () => {
    view(`${TAG_HELPER_PATH}/?utm_source=fixture#tag-list-helper`);
    expect(screen.getByLabelText("Current URL")).toHaveTextContent(`${TAG_HELPER_PATH}?utm_source=fixture#tag-list-helper`);
    const helper = screen.getByRole("region", { name: "Подготовить свой список тегов" });
    fireEvent.change(within(helper).getByRole("textbox", { name: "Исходный список" }), { target: { value: "brand identity" } });
    fireEvent.click(within(helper).getByRole("button", { name: "Подготовить список" }));
    expect(recordTagHelperAction).toHaveBeenCalledWith(TAG_HELPER_PATH, "prepare");
  });
  it.each(["ru", "en"])("keeps list contents local and tracks the demo separately (%s)", async (language) => {
    await i18n.changeLanguage(language);
    view();
    const en = language === "en";
    const helper = screen.getByRole("region", { name: en ? "Prepare your tag list" : "Подготовить свой список тегов" });
    expect(recordTagHelperAction).not.toHaveBeenCalled();
    fireEvent.change(within(helper).getByRole("textbox", { name: en ? "Your original list" : "Исходный список" }), { target: { value: "  private   project phrase \nprivate project phrase" } });
    fireEvent.click(within(helper).getByRole("button", { name: en ? "Prepare list" : "Подготовить список" }));
    expect(recordTagHelperAction).toHaveBeenLastCalledWith(TAG_HELPER_PATH, "prepare");
    fireEvent.click(within(helper).getByRole("button", { name: en ? "Copy result" : "Скопировать результат" }));
    await waitFor(() => expect(recordTagHelperAction).toHaveBeenLastCalledWith(TAG_HELPER_PATH, "copy"));
    expect(JSON.stringify(vi.mocked(recordTagHelperAction).mock.calls)).not.toContain("private project phrase");
    fireEvent.click(within(helper).getByRole("link", { name: en ? "View the educational demo" : "Посмотреть учебное демо" }));
    expect(recordCtaClick).toHaveBeenCalledWith(TAG_HELPER_PATH, "guide_demo");
    expect(screen.getByText("Demo destination")).toBeInTheDocument();
    expect(recordTagHelperAction).toHaveBeenCalledTimes(2);
  });

  it("does not add the tool or tool observations to other guides", () => {
    view("/guides/statistika-behance-i-pozicii-po-tegam");
    expect(document.getElementById("tag-list-helper")).toBeNull();
    expect(recordTagHelperAction).not.toHaveBeenCalled();
  });
});
