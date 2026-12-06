import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { ShareCardModal } from "../components/dashboard/ShareCardModal";
import type { BehanceProject, TagMatrixItem } from "../types/analytics.types";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: "ru" },
  }),
}));

const mockShowToast = vi.fn();
vi.mock("../context/ToastContext", () => ({
  useToast: () => ({ showToast: mockShowToast }),
}));

describe("ShareCardModal Component", () => {
  const mockProject: BehanceProject = {
    id: "proj-1",
    url: "https://www.behance.net/gallery/123/Cool-Design",
    title: "Cool Design System",
    behanceId: "123", userId: "u1", isScheduled: true,
    analysisStatus: "IDLE", lastAnalyzedAt: "2026-09-02T00:00:00.000Z",
    views: 1200, appreciations: 95, comments: 10,
    createdAt: "2026-09-01T00:00:00.000Z",
    updatedAt: "2026-09-02T00:00:00.000Z",
  };

  const mockTags: TagMatrixItem[] = [
    { tag: "branding", currentRank: 2, previousRank: 5, checkedAt: "2026-09-02", onChart: true },
    { tag: "ui ux", currentRank: 8, previousRank: 8, checkedAt: "2026-09-02", onChart: true },
    { tag: "figma", currentRank: 45, previousRank: 40, checkedAt: "2026-09-02", onChart: true },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  const mockImageCanvas = (blob: Blob | null) => {
    const gradient = { addColorStop: vi.fn() };
    const context = {
      createLinearGradient: () => gradient,
      createRadialGradient: () => gradient,
      fillRect: vi.fn(), beginPath: vi.fn(), arc: vi.fn(), fill: vi.fn(),
      roundRect: vi.fn(), rect: vi.fn(), stroke: vi.fn(), fillText: vi.fn(),
      measureText: () => ({ width: 100 }),
    };
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(context as unknown as CanvasRenderingContext2D);
    vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation(callback => {
      queueMicrotask(() => callback(blob));
    });
    vi.stubGlobal("ClipboardItem", class {
      data: Record<string, Promise<Blob>>;
      constructor(data: Record<string, Promise<Blob>>) { this.data = data; }
    });
  };


  it("returns null when isOpen is false", () => {
    const { container } = render(
      <ShareCardModal
        isOpen={false}
        onClose={vi.fn()}
        project={mockProject}
        tags={mockTags}
      />
    );
    expect(container.firstChild).toBeNull();
  });

  it("renders preview with best tag and format switchers", () => {
    render(
      <ShareCardModal
        isOpen={true}
        onClose={vi.fn()}
        project={mockProject}
        tags={mockTags}
        views={1200}
        appreciations={95}
      />
    );

    expect(screen.getByText(/Stories \(9:16\)/i)).toBeDefined();
    expect(screen.getByText(/Post \(1:1\)/i)).toBeDefined();
    expect(screen.getByText(/Banner \(16:9\)/i)).toBeDefined();
    expect(screen.getByText("Cool Design System")).toBeDefined();
  });

  it("allows switching format to Post and Banner", () => {
    render(
      <ShareCardModal
        isOpen={true}
        onClose={vi.fn()}
        project={mockProject}
        tags={mockTags}
      />
    );

    const postBtn = screen.getByText(/Post \(1:1\)/i);
    fireEvent.click(postBtn);
    expect(postBtn).toBeDefined();

    const bannerBtn = screen.getByText(/Banner \(16:9\)/i);
    fireEvent.click(bannerBtn);
    expect(bannerBtn).toBeDefined();
  });

  it("calls onClose when clicking close button", () => {
    const handleClose = vi.fn();
    render(
      <ShareCardModal
        isOpen={true}
        onClose={handleClose}
        project={mockProject}
        tags={mockTags}
      />
    );

    const closeBtn = screen.getByText("✕");
    fireEvent.click(closeBtn);
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it("renders gracefully with empty tags list and missing ranks", () => {
    render(
      <ShareCardModal
        isOpen={true}
        onClose={vi.fn()}
        project={{ ...mockProject, title: "" }}
        tags={[]}
      />
    );

    expect(screen.getAllByText("Behance Case").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/0 in TOP-10/i)).toBeDefined();
  });
  it("reports denied image clipboard writes instead of leaving an unhandled rejection", async () => {
    mockImageCanvas(new Blob(["png"], { type: "image/png" }));
    const write = vi.fn(async (items: Array<{data: Record<string, Promise<Blob>>}>) => {
      await items[0].data["image/png"];
      throw new Error("Permission denied");
    });
    Object.defineProperty(navigator, "clipboard", { configurable:true, value:{write} });
    render(<ShareCardModal isOpen={true} onClose={vi.fn()} project={mockProject} tags={mockTags} />);
    fireEvent.click(screen.getByText("Скопировать"));
    await waitFor(() => expect(mockShowToast).toHaveBeenCalledWith("Не удалось скопировать картинку", "error"));
    expect(write).toHaveBeenCalledOnce();
    expect(mockShowToast).not.toHaveBeenCalledWith(expect.anything(), "success");
  });

  it("reports PNG conversion failures without a false success", async () => {
    mockImageCanvas(null);
    const write = vi.fn(async (items: Array<{data: Record<string, Promise<Blob>>}>) => {
      await items[0].data["image/png"];
    });
    Object.defineProperty(navigator, "clipboard", { configurable:true, value:{write} });
    render(<ShareCardModal isOpen={true} onClose={vi.fn()} project={mockProject} tags={mockTags} />);
    fireEvent.click(screen.getByText("Скопировать"));
    await waitFor(() => expect(mockShowToast).toHaveBeenCalledWith("Не удалось скопировать картинку", "error"));
    expect(mockShowToast).not.toHaveBeenCalledWith(expect.anything(), "success");
  });

  it("starts image writing during the click and waits before confirming success", async () => {
    mockImageCanvas(new Blob(["png"], { type: "image/png" }));
    let completeWrite = () => {};
    const completion = new Promise<void>(resolve => { completeWrite = resolve; });
    const write = vi.fn(() => completion);
    Object.defineProperty(navigator, "clipboard", { configurable:true, value:{write} });
    render(<ShareCardModal isOpen={true} onClose={vi.fn()} project={mockProject} tags={mockTags} />);
    fireEvent.click(screen.getByText("Скопировать"));
    expect(write).toHaveBeenCalledOnce();
    expect(mockShowToast).not.toHaveBeenCalled();
    completeWrite();
    await waitFor(() => expect(mockShowToast).toHaveBeenCalledWith("Карточка скопирована в буфер обмена! 📋", "success"));
  });

});
