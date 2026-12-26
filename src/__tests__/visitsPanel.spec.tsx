import { it, vi, expect, afterEach } from "vitest";
import { fireEvent, render, screen, cleanup } from "@testing-library/react";
import api from "../api/axios";
import { VisitsPanel } from "../components/admin/VisitsPanel";
import { summarize, csv, validReport } from "../services/publicReport";
vi.mock("../api/axios", () => ({ default: { get: vi.fn() } }));
vi.mock("react-i18next", () => ({
  useTranslation: () => ({ i18n: { language: "ru" } }),
}));
const today = "2026-01-01";
const data = {
  today,
  rows: [
    { day: today, path: "/help", metric: "entry", source: "google", count: 2 },
    { day: today, path: "/help", metric: "reload", source: "-", count: 1 },
    { day: today, path: "/", metric: "navigate", source: "-", count: 6 },
    {
      day: today,
      path: "/",
      metric: "cta/landing_demo",
      source: "-",
      count: 8,
    },
    {
      day: "2025-12-31",
      path: "/",
      metric: "entry",
      source: "yandex",
      count: 4,
    },
    {
      day: "2025-12-25",
      path: "/",
      metric: "entry",
      source: "direct",
      count: 9,
    },
  ],
};
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
it("sorts popular pages and exports the selected rows without including clicks in views", () => {
  expect(validReport(data)).toBe(true);
  expect(
    validReport({ ...data, rows: [{ ...data.rows[0], source: "=cmd" }] }),
  ).toBe(false);
  const report = summarize(data, "week", "");
  expect(report).toMatchObject({
    views: 13,
    entries: 6,
    reloads: 1,
    popular: [
      ["/", 10],
      ["/help", 3],
    ],
    sources: [
      ["yandex", 4],
      ["google", 2],
    ],
    actions: [["cta/landing_demo", 8]],
  });
  expect(summarize(data, "month", "").views).toBe(22);
  expect(
    csv(summarize(data, "yesterday", "").rows)
      .split("\r\n")
      .slice(1),
  ).toEqual(["2025-12-31;/;yandex;entry;4"]);
});
it("recovers from failure, filters by path and day and distinguishes no observations", async () => {
  vi.mocked(api.get)
    .mockRejectedValueOnce(new Error())
    .mockResolvedValueOnce({ data });
  render(<VisitsPanel />);
  expect(await screen.findByRole("alert")).toBeTruthy();
  fireEvent.click(screen.getByText("Повторить"));
  expect(await screen.findByText("Яндекс")).toBeTruthy();
  expect(api.get).toHaveBeenCalledWith("/admin/public-counts");
  fireEvent.change(screen.getByLabelText("Страница"), {
    target: { value: "/help" },
  });
  expect(screen.queryByText("Яндекс")).toBeNull();
  expect(screen.getByText("Google")).toBeTruthy();
  fireEvent.change(screen.getByLabelText("Период"), {
    target: { value: "yesterday" },
  });
  expect(screen.getByRole("status").textContent).toContain("Нет данных");
  expect(screen.getByText("Скачать CSV")).toBeDisabled();
});

it("separates video outcomes, exports filtered counters and leaves legacy totals alone", async()=>{
  const path="/behance-tag-generator";
  const entry={path, source:"video/substack/bakery26-en", metric:"entry",day:today,count:4};
  const videoRows=[entry,{...entry,metric:"tag-generator/result/description",count:2},{...entry,metric:"tag-generator/copy_request/description",count:1},
    {...entry,metric:"tag-generator/result/example",count:3},{...entry,day:"2025-12-31",source:"video/youtube/profile"}];
  const next={...data,videoRows};
  expect(validReport(next)).toBe(true);
  expect(validReport({...data,videoRows:[{...entry,source:"video/x/private"}]})).toBe(false);
  expect(summarize(next,"today","").entries).toBe(summarize(data,"today","").entries);
  expect(summarize(next,"week","/help").videoRows).toEqual([]);
  const out=csv(summarize(next,"today",path).videoRows!);
  expect(out).toContain("video/substack/bakery26-en;tag-generator/result/description;2");
  expect(out).not.toContain("youtube");
  vi.mocked(api.get).mockResolvedValueOnce({data:next});
  render(<VisitsPanel/>);
  const link=await screen.findByRole("link",{name:/Substack/});
  expect(link.getAttribute("href")).toContain("c-422639836");
  expect([...link.closest("tr")!.querySelectorAll("td")].map(td=>td.lastChild?.textContent)).toEqual(["4","0","0","2","1","0","0","3"]);
  expect(screen.getByText("Профиль канала")).toBeTruthy();
  fireEvent.change(screen.getByLabelText("Период"),{target:{value:"today"}});
  expect(screen.queryByText("Профиль канала")).toBeNull();
  const fail=vi.spyOn(HTMLAnchorElement.prototype,"click").mockImplementation(()=>{throw Error()});
  const previous=URL.createObjectURL;
  URL.createObjectURL=()=> "blob:test";
  try{
    fireEvent.click(screen.getByText("CSV по роликам"));
    expect(screen.getByRole("alert")).toBeTruthy();
    fail.mockImplementation(()=>{});
    fireEvent.click(screen.getByText("CSV по роликам"));
    expect(screen.queryByRole("alert")).toBeNull();
  }finally{URL.createObjectURL=previous}
});

it("never includes old passive social openings in default totals or export",async()=>{
  const path="/behance-tag-generator";
  const old={day:today,source:"youtube",metric:"entry",path,count:4};
  const archive={today,rows:[old],videoRows:["ru","en"].map(lang=>({...old,source:"video/youtube/bakery26-"+lang,count:2}))};
  const live={today,rows:[],videoRows:[],archive};
  expect(validReport(live)).toBe(true);
  expect(csv(summarize(live,"week","").rows)).not.toContain("youtube");
  vi.mocked(api.get).mockResolvedValueOnce({data:live});
  render(<VisitsPanel/>);
  const selector=await screen.findByLabelText("Метод подсчёта");
  expect(screen.queryByText("YouTube")).toBeNull();
  expect(screen.getByText("Скачать CSV")).toBeDisabled();
  fireEvent.change(selector,{target:{value:"archive"}});
  expect(screen.getAllByText("YouTube").length).toBeGreaterThan(0);
  expect(screen.getByText("CSV по роликам")).toBeEnabled();
  fireEvent.change(selector,{target:{value:"active"}});
  expect(screen.queryByText("CSV по роликам")).toBeNull();
});
