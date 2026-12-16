import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { i18n } from "../test/setup";
import { PrivacyPage } from "../pages/PrivacyPage";
import { OfferPage } from "../pages/OfferPage";
import { RefundPage } from "../pages/RefundPage";
import { NicheTagDetailPage } from "../pages/NicheTagDetailPage";
import { TagsCatalogPage } from "../pages/TagsCatalogPage";
import { NICHE_TAGS_DATA } from "../data/nicheTagsData";
import { ThemeProvider } from "../context/ThemeContext";
import { ToastContainer } from "../components/ui/ToastContainer";
import { ToastProvider } from "../context/ToastContext";
import { Routes, Route } from "react-router-dom";

function renderPublic(node: React.ReactNode, path = "/") {
  return render(<MemoryRouter initialEntries={[path]}><ThemeProvider><ToastProvider>{node}<ToastContainer /></ToastProvider></ThemeProvider></MemoryRouter>);
}
afterEach(async () => {
  cleanup();
  await i18n.changeLanguage("ru");
  vi.restoreAllMocks();
});

describe("Public audit regressions", () => {
  it.each(["ru", "en"])("links the catalogue and its niches to the generator in %s", async language => {
    await i18n.changeLanguage(language);
    const catalogue = renderPublic(<TagsCatalogPage />, "/tags");
    const link = screen.getByRole("link", { name: language === "en" ? "Build your own tag list for free" : "Собрать свой список тегов бесплатно" });
    expect(link).toHaveAttribute("href", "/behance-tag-generator");
    expect(link).toHaveAccessibleDescription(language === "en" ? /Describe your project.*manually/ : /по описанию проекта или вручную/);
    catalogue.unmount();
    for (const { slug } of NICHE_TAGS_DATA) {
      const niche = renderPublic(<Routes><Route path="/tags/:slug" element={<NicheTagDetailPage />} /></Routes>, `/tags/${slug}?private=ignore`);
      const choice = screen.getByRole("link", { name: language === "en" ? "Choose tags for this niche" : "Подобрать теги для этого направления" });
      expect(choice).toHaveAttribute("href", `/behance-tag-generator?niche=${slug}`);
      niche.unmount();
    }
  });

  it.each(["ru", "en"])("explains Workshop storage, price, expiry and support in %s", async (language) => {
    await i18n.changeLanguage(language);
    const ru = language === "ru";
    const terms = renderPublic(<OfferPage onBack={vi.fn()} />);
    expect(screen.getByText(ru ? /249 ₽.*5 долларов США/ : /249 RUB.*5 USD/)).toBeInTheDocument();
    expect(screen.getByText(ru ? /100 текстовых версий/ : /100 text versions/)).toBeInTheDocument();
    expect(screen.getByText(ru ? /Автопродления нет.*копировать и удалять/ : /No automatic renewal.*copy or delete/)).toBeInTheDocument();
    terms.unmount();
    const privacy = renderPublic(<PrivacyPage onBack={vi.fn()} />);
    expect(screen.getByText(ru ? /текст версий не попадают в события/ : /version text stay out of analytics/)).toBeInTheDocument();
    privacy.unmount();
    renderPublic(<RefundPage onBack={vi.fn()} />);
    expect(screen.getByText(ru ? /оплатили заказ дважды/ : /paid twice/)).toBeInTheDocument();
  });

  it("renders the English offer and links to the shared refund policy", async () => {
    await i18n.changeLanguage("en");
    renderPublic(<OfferPage onBack={vi.fn()} />);
    expect(screen.getByRole("heading", {name: "3. Prices and payments"})).toBeInTheDocument();
    expect(screen.getByText(/service is considered provided when credits are added/i)).toBeInTheDocument();
    expect(screen.getAllByRole("link", {name: "Refund Policy"})[0]).toHaveAttribute("href", "/refund");
    expect(screen.queryByText(/99.5%/)).not.toBeInTheDocument();
    expect(screen.getByText(/plans and Fuel packs in RUB.*Robokassa.*Selected Fuel packs.*USD through Lava.top/)).toBeInTheDocument();
    expect(screen.queryByText(/euros/i)).toBeNull();
  });
  it("renders English refund eligibility and each numbered instruction", async () => {
    await i18n.changeLanguage("en");
    renderPublic(<RefundPage onBack={vi.fn()} />);
    expect(screen.getByRole("heading", {name: "1. Withdrawing from services"})).toBeInTheDocument();
    expect(screen.getByText(/used credits are not refundable/)).toBeInTheDocument();
    expect(screen.getByText("Step 3")).toBeInTheDocument();
    expect(screen.getByText(/Once approved, the funds are returned/)).toBeInTheDocument();
    expect(screen.queryByText(/14 calendar days/)).not.toBeInTheDocument();
  });
  it("presents tag suggestions as examples without fabricated measured scores", () => {
    renderPublic(<Routes><Route path="/tags/:slug" element={<NicheTagDetailPage />} /></Routes>, "/tags/ui-ux-design");
    expect(screen.getByText(/Частотность и конкуренция не измерялись/)).toBeInTheDocument();
    expect(screen.queryByRole("columnheader", {name:"Конкуренция"})).not.toBeInTheDocument();
    expect(screen.queryByRole("columnheader", {name:"Потенциал"})).not.toBeInTheDocument();
  });
  it("does not claim a successful copy when clipboard access is denied", async () => {
    Object.defineProperty(navigator, "clipboard", {configurable:true, value:{writeText:vi.fn().mockRejectedValue(new Error("denied"))}});
    renderPublic(<TagsCatalogPage />);
    fireEvent.click(screen.getAllByRole("button", {name:/Скопировать/})[0]);
    await waitFor(() => expect(screen.getByText(/Не удалось скопировать/)).toBeInTheDocument());
    expect(screen.queryByText(/Скопировано.*тегов в буфер/)).not.toBeInTheDocument();
  });
});
