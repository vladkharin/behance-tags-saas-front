import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { i18n } from "../test/setup";
import { DemoPreview } from "../components/dashboard/DemoPreview";
import { EntryPanel } from "../components/admin/EntryPanel";
describe("sample report and entry metrics",()=>{
  it.each(["ru","en"])("explains positions and distinguishes the top-100 boundary in %s", async lang=>{
    await i18n.changeLanguage(lang);
    render(<DemoPreview/>);
    const rows=within(screen.getByRole("table",{name:i18n.t("dashboard.demo.sampleTitle")})).getAllByRole("row");
    expect(rows).toHaveLength(4);
    expect(rows[1]).toHaveTextContent("#ui ux#5#2");
    expect(rows[3]).toHaveTextContent(i18n.t("dashboard.demo.outside"));
    expect(screen.getByText(i18n.t("dashboard.demo.previewNotice"))).toBeVisible();
  });
  it("shows a real zero and keeps example actions separate",()=>{
    render(<EntryPanel rows={[{source:"dsgners-diary",entries:2,demo:1,examples:1,results:0,submitted:0,auth:0,registered:0,verified:0,projects:0,scans:0,paid:0}]}/>);
    expect(screen.getByRole("rowheader")).toHaveTextContent("дневник позиций");
    expect(screen.getAllByRole("cell")[3]).toHaveTextContent("0");
  });
});
