import { StrictMode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, act } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { deferRoute } from "../components/deferRoute";
import { ProtectedRoute } from "../components/ProtectedRoute";
import { i18n } from "../test/setup";

const access = vi.hoisted(() => ({ isAuthenticated: false, isLoading: false, isAdmin: false }));
vi.mock("../hooks/useAuth", () => ({ useAuth: () => access }));
afterEach(async () => { cleanup(); await i18n.changeLanguage("ru"); });

describe("loading dashboard code only on demand", () => {
  it.each(["ru","en"])("retries a rejected import without a full reload or a lost draft in %s", async lang => {
    await i18n.changeLanguage(lang);
    const load = vi.fn(async () => () => <div>Dashboard ready</div>)
      .mockRejectedValueOnce(new Error("network"));
    const Page = deferRoute(load);
    render(<StrictMode><MemoryRouter><input aria-label="draft" defaultValue="Tea"/><Page/></MemoryRouter></StrictMode>);
    expect(await screen.findByRole("alert")).toHaveTextContent(lang === "ru" ? "Не удалось" : "could not load");
    expect(load).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("link")).toHaveAttribute("href","/help");
    fireEvent.click(screen.getByRole("button",{name:lang === "ru" ? "Повторить загрузку" : "Try again"}));
    expect(await screen.findByText("Dashboard ready")).toBeVisible();
    expect(screen.getByLabelText("draft")).toHaveValue("Tea");
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("uses the current props even when the import starts with different props", async () => {
    const View = ({ name }: {name:string}) => <div>{name}</div>;
    let resolve!: (page: typeof View) => void;
    const pending = new Promise<typeof View>(done => { resolve = done; });
    const Page = deferRoute(() => pending);
    const app = render(<Page name="first"/>);
    expect(screen.getByRole("status")).toBeInTheDocument();
    app.rerender(<Page name="second"/>);
    await act(async () => resolve(View));
    expect(screen.getByText("second")).toBeVisible();
    expect(screen.queryByText("first")).toBeNull();
  });

  it("keeps admin code behind the existing access check and ignores late arrivals on logout", async () => {
    const Admin = () => <div>admin content</div>;
    let resolve!: (page:typeof Admin) => void;
    const load = vi.fn(() => new Promise<typeof Admin>(done => { resolve=done; }));
    const Page = deferRoute(load);
    const tree = () => <MemoryRouter initialEntries={["/admin"]}><Routes>
      <Route path="/auth" element={<p>Sign in</p>}/>
      <Route path="/" element={<p>Home</p>}/>
      <Route element={<ProtectedRoute adminOnly/>}><Route path="/admin" element={<Page/>}/></Route>
    </Routes></MemoryRouter>;
    access.isAuthenticated=true;
    access.isAdmin=false;
    const denied=render(tree());
    expect(await screen.findByText("Home")).toBeVisible();
    denied.unmount();
    access.isLoading=true;
    access.isAdmin=true;
    const app=render(tree());
    expect(load).not.toHaveBeenCalled();
    access.isLoading=false;
    app.rerender(tree());
    expect(load).toHaveBeenCalledTimes(1);
    access.isAuthenticated=false;
    access.isAdmin=false;
    app.rerender(tree());
    await act(async () => resolve(Admin));
    expect(await screen.findByText("Sign in")).toBeVisible();
    expect(screen.queryByText("admin content")).toBeNull();
  });
});
