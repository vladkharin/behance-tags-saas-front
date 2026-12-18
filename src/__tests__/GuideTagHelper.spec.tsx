import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { CaseWorkspace, useCaseWorkspace } from "../context/caseWorkspace";
import { copyText } from "../utils/clipboard";
import { ProjectAuditPage } from "../pages/ProjectAuditPage";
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
  return render(<MemoryRouter initialEntries={[path]}><ThemeProvider><AuthProvider><ToastProvider><TestRoutes /></ToastProvider></AuthProvider></ThemeProvider></MemoryRouter>);
}
function TestRoutes() {
  const workspace = useCaseWorkspace();
  const back = useNavigate();
  return <CaseWorkspace.Provider value={workspace}><Routes>
    <Route path="/behance-project-audit" element={<><ProjectAuditPage /><button onClick={() => back(-1)}>Back</button><code data-testid="mode">{String(workspace.audit.data.example)}</code></>} />
    <Route path="/guides/:slug" element={<GuideDetailPage />} />
    <Route path="/demo" element={<p>Demo destination</p>} />
    <Route path="/behance-tag-generator" element={<p>Generator destination</p>} />
  </Routes><Location /></CaseWorkspace.Provider>;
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

describe("Guide to case audit", () => {
  const button = (name: string | RegExp) => screen.getByRole("button", { name });
  const click = (name: string | RegExp) => fireEvent.click(button(name));
  const prepare = (value: string) => {
    fireEvent.change(screen.getByLabelText("Исходный список"), { target: { value } });
    click("Подготовить список");
  };
  const send = "Перенести теги в аудит";
  it.each(["ru","en"])("transfers the selection only, restores on Back and allows cancelling a replacement (%s)", async lang => {
    await i18n.changeLanguage(lang);
    const en = lang === "en";
    view(TAG_HELPER_PATH + "?beranked_qa=1");
    const list = "private landing\nbranding\nprivate landing\nother";
    const source = en ? "Your original list" : "Исходный список";
    fireEvent.change(screen.getByLabelText(source), { target:{value:list} });
    click(en ? "Prepare list" : "Подготовить список");
    fireEvent.click(screen.getByLabelText("other"));
    click(en ? "Send tags to audit" : send);
    expect(screen.getByDisplayValue("private landing branding")).toBeInTheDocument();
    expect(screen.getByTestId("mode")).toHaveTextContent("false");
    expect(screen.getByLabelText("Current URL").textContent).toBe("/behance-project-audit");
    click("Back");
    await waitFor(() => expect(screen.getByLabelText(source)).toHaveValue(list));
    expect(screen.getByLabelText("other")).not.toBeChecked();
    fireEvent.click(screen.getByLabelText("branding"));
    click(en ? "Send tags to audit" : send);
    click(en ? "Cancel" : "Отмена");
    expect(screen.getByDisplayValue("private landing branding")).toBeInTheDocument();
    expect(recordTagHelperAction).toHaveBeenCalledExactlyOnceWith(TAG_HELPER_PATH, "prepare");
    expect(recordCtaClick).not.toHaveBeenCalled();
  });
  it("keeps the guide exercise out of custom results and copy counts", async () => {
    view();
    click("Вставить пример для лендинга");
    click("Подготовить список");
    click("Скопировать результат");
    await waitFor(() => expect(copyText).toHaveBeenCalledWith("web design\nlanding page"));
    click(send);
    expect(screen.getByTestId("mode")).toHaveTextContent("true");
    expect(recordTagHelperAction).not.toHaveBeenCalled();
  });
  it("never silently splits phrases, strips hashes or discards case variants", () => {
    view();
    for (const list of ["web, ux", "web; design", "#web", "ui，ux","UI\nui"]) {
      prepare(list);
      expect(button(send)).toBeDisabled();
    }
    fireEvent.click(screen.getByLabelText("ui"));
    expect(button(send)).toBeEnabled();
    fireEvent.change(screen.getByLabelText("Исходный список"), {target:{value:"changed"}});
    expect(screen.queryByRole("button",{name:send})).toBeNull();
  });
  it("lets a reader choose ten of eleven and swap a tag", () => {
    view();
    const tags = Array.from({length:11}, (_,i) => "tag " + i);
    prepare(tags.join("\n"));
    expect(button(send)).toBeDisabled();
    for(const tag of tags.slice(1)) fireEvent.click(screen.getByLabelText(tag));
    expect(screen.getByLabelText(tags[0])).toBeDisabled();
    fireEvent.click(screen.getByLabelText(tags[10]));
    fireEvent.click(screen.getByLabelText(tags[0]));
    click(send);
    expect(screen.getByDisplayValue(tags.slice(0,10).join(" "))).toBeInTheDocument();
  });
  it.each(["#tag-list-helper","#private=secret","#tag-list-helper?test"])("only shares a canonical public article section (%s)", async hash => {
    const original = TAG_HELPER_PATH + "?beranked_qa=1&utm_source=test" + hash;
    const link = "https://beranked.domcraft.digital" + TAG_HELPER_PATH + (hash === "#tag-list-helper" ? hash : "");
    vi.mocked(copyText).mockResolvedValueOnce(false);
    view(original);
    click(/Поделиться/);
    expect(await screen.findByDisplayValue(link)).toBeInTheDocument();
    expect(copyText).toHaveBeenCalledExactlyOnceWith(link);
    expect(screen.getByLabelText("Current URL").textContent).toBe(original);
  });
});
