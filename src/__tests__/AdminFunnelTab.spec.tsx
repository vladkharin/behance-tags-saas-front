import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AdminFunnelTab } from "../components/admin/AdminFunnelTab";
import api from "../api/axios";
import { setAnalyticsInternal } from "../services/acquisition";
vi.mock("../api/axios", () => ({ default: { get: vi.fn() } }));
vi.mock("../services/acquisition", () => ({
  analyticsInternal: () => false,
  setAnalyticsInternal: vi.fn(),
}));
const oldFunnel = {
  traffic: [],
  since: "2026-11-08",
  trackingSince: null,
  stages: [],
  paidUsers: 0,
};
beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  vi.mocked(api.get).mockImplementation((path) =>
    path === "/admin/funnel"
      ? Promise.resolve({ data: oldFunnel })
      : Promise.reject(new Error("unavailable")),
  );
});
describe("Admin browser exclusions", () => {
  it.each([["dsgners-case-presentation", "Dsgners: оформление SaaS-кейса"], ["dsgners-uiux-query-selection", "Dsgners: подбор UI/UX-фраз"], ["behance", "Behance: UI/UX-кейс BeRanked"], ["dprofile", "Dprofile: UI/UX-кейс BeRanked"]])("recognizes the %s case label in the separate legacy observation slice", async (source, label) => {
    vi.mocked(api.get).mockImplementation(path => path === "/admin/funnel"
      ? Promise.resolve({ data: { ...oldFunnel, traffic: [{ source, sessions: 2 }] } })
      : Promise.reject(new Error("unavailable")));
    render(<MemoryRouter><AdminFunnelTab /></MemoryRouter>);
    expect(await screen.findByText(new RegExp(label))).toHaveTextContent("2");
  });
  it("distinguishes local opt-out from server failure and allows a retry", async () => {
    vi.mocked(setAnalyticsInternal)
      .mockRejectedValueOnce(new Error("blocked"))
      .mockResolvedValueOnce();
    render(
      <MemoryRouter>
        <AdminFunnelTab />
      </MemoryRouter>,
    );
    await screen.findByText(/Сквозная атрибуция пока недоступна/);
    fireEvent.click(
      screen.getByRole("button", { name: "Исключить этот браузер" }),
    );
    await screen.findByText(
      /Локальное исключение включено, но настройка сохранена не полностью/,
    );
    expect(
      screen.getByText("Локальное исключение этого браузера включено."),
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Повторить отправку исключения" }),
    );
    await screen.findByText(
      /Его текущий идентификатор помечен внутренним на сервере/,
    );
    expect(setAnalyticsInternal).toHaveBeenNthCalledWith(1, true);
    expect(setAnalyticsInternal).toHaveBeenNthCalledWith(2, true);
    expect(
      screen.queryByRole("button", { name: "Повторить отправку исключения" }),
    ).not.toBeInTheDocument();
    await waitFor(() => expect(api.get).toHaveBeenCalledWith("/admin/funnel"));
  });
});
