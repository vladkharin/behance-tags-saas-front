import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { SelectedScan } from "../components/dashboard/SelectedScan";

const tags = ["design","logo","ux"].map((tag,i)=>({tag,currentRank:-1,onChart:true,checkedAt:`2026-10-0${3-i}`}));
const props = {tags, en:false, project:"Portfolio",busy:false,available:1,submit:vi.fn(async()=>true)};
describe("Selected scan",()=>{
  it("only charges the explicit selection after review, including when filtered",async()=>{
    const submit=vi.fn(async()=>true);
    render(<SelectedScan {...props} submit={submit}/>);
    fireEvent.click(screen.getByText("Проверить только выбранные теги"));
    expect(screen.getAllByRole("checkbox")[0]).toHaveAccessibleName("ux");
    fireEvent.click(screen.getByLabelText("logo"));
    expect(screen.getByLabelText("design")).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Найти тег"),{target:{value:"nothing"}});
    expect(screen.getByText(/Совпадений нет/)).toBeInTheDocument();
    fireEvent.click(screen.getByText("Проверить выбор"));
    expect(screen.getByText("#logo")).toBeInTheDocument();
    expect(submit).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText("Изменить"));
    fireEvent.click(screen.getByText("Проверить выбор"));
    const send=screen.getByText(/Запустить проверку/);
    fireEvent.click(send);fireEvent.click(send);
    await waitFor(()=>expect(submit).toHaveBeenCalledTimes(1));
    expect(submit).toHaveBeenCalledWith(["logo"]);
    await waitFor(()=>expect(screen.getByText("Проверить только выбранные теги")).toHaveAttribute("aria-expanded", "false"));
    fireEvent.click(screen.getByText("Проверить только выбранные теги"));
    expect(screen.getByLabelText("logo")).not.toBeChecked();
  });
  it("blocks changed and depleted selections and keeps the failed choice",async()=>{
    const submit=vi.fn(async()=>false);
    const {rerender}=render(<SelectedScan {...props} en submit={submit}/>);
    fireEvent.click(screen.getByText("Check selected tags only"));
    fireEvent.click(screen.getByLabelText("ux"));
    fireEvent.click(screen.getByText("Review selection"));
    fireEvent.click(screen.getByText(/Run scan/));
    await waitFor(()=>expect(screen.getByText(/Run scan/)).toBeEnabled());
    expect(screen.getByText("#ux")).toBeInTheDocument();
    rerender(<SelectedScan {...props} en tags={tags.slice(0,2)} />);
    expect(screen.getByText(/Run scan/)).toBeDisabled();
    rerender(<SelectedScan {...props} en available={0}/>);
    expect(screen.queryByText("Check selected tags only")).not.toBeInTheDocument();
  });
});
