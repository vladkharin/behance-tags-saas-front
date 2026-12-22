import { workshopPrice } from "../utils/workshopPrice";
import { PublicationExample } from "../components/PublicationCopy";
import { workshopTools } from "../data/caseTools";
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useTheme } from "../context/ThemeContextInstance";
import { useTranslation, Trans } from "react-i18next";
import { useToast } from "../context/ToastContext";
import { useAuth } from "../hooks/useAuth";
import { WorkshopAccess } from "../components/WorkshopAccess";
import { Footer } from "../components/Footer";
import { analyticsService } from "../services/analyticsService";
import { getNetworkMessage } from "../utils/networkError";
import { readLocalStorage } from "../utils/browserStorage";
import { authService } from "../api/auth.service";
import type { PaymentSelection, BillingAvailability } from "../types/analytics.types";

const RUB_FUEL = [
  { order: { type: "FUEL", currency: "RUB", target: "500" }, checks: 500, price: "149 ₽" },
  { order: { type: "FUEL", currency: "RUB", target: "2000" }, checks: 2000, price: "390 ₽" },
] as const;
const USD_FUEL = [
  { order: { type: "FUEL", currency: "USD", target: "FUEL_USD_2000" }, checks: 2000, price: "$5.96" },
  { order: { type: "FUEL", currency: "USD", target: "FUEL_USD_4000" }, checks: 4000, price: "$7.98" },
] as const;

type Currency = "RUB" | "USD";
interface PlansProps {
  onBack: () => void;
  onNavigateLegal: (view: "help" | "plans" | "terms" | "privacy" | "refund") => void;
}

export const Plans: React.FC<PlansProps> = ({ onBack, onNavigateLegal }) => {
  const navigate = useNavigate();
  const { hash, key, state } = useLocation();
  const workshopSection = useRef<HTMLElement>(null);
  const fuelSection = useRef<HTMLElement>(null);
  const { isAuthenticated, user, profile } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { t, i18n } = useTranslation();
  const { showToast, confirm, closeConfirm } = useToast();
  const isDark = theme === "dark";
  const [loadingTarget, setLoadingTarget] = useState<string | null>(null);
  const [fuelCurrency, setFuelCurrency] = useState<"RUB" | "USD">("RUB");
  const en = i18n.language.startsWith("en");
  const [catalogue, setCatalogue] = useState<BillingAvailability>({ usdFuel: [] });
  const [workshopCurrency, setWorkshopCurrency] = useState<Currency>(state?.workshopCurrency === "USD" ? "USD" : "RUB");
  const [availability, setAvailability] = useState<"loading" | "ready" | "error">("loading");
  const [refresh, setRefresh] = useState(0);
  const usdSelected = fuelCurrency === "USD";
  const workshop = availability === "ready" ? catalogue.workshop : undefined;
  const priceForWorkshop = workshopPrice(workshop, workshopCurrency);
  const usdPacks = USD_FUEL.filter(pack => availability === "ready" && catalogue.usdFuel.includes(pack.order.target));
  const packs = usdSelected ? usdPacks : RUB_FUEL;

  useEffect(() => {
    let current = true;
    analyticsService.getBillingAvailability().then(result => {
      if (!current) return;
      setCatalogue(result);
      setAvailability("ready");
    }).catch(() => {
      if (current) setAvailability("error");
    });
    return () => { current = false; };
  }, [refresh]);

  const checkout = useRef(0);
  const checkoutDialogOpen = useRef(false);
  const sessionToken = readLocalStorage("token");

  // Clear the old account's dialog before the next account is displayed.
  useLayoutEffect(() => () => {
    ++checkout.current;
    setLoadingTarget(null);
    if (checkoutDialogOpen.current) {
      checkoutDialogOpen.current = false;
      closeConfirm();
    }
  }, [isAuthenticated, user, sessionToken, closeConfirm]);

  useEffect(() => {
    // Wait until route effects finish before positioning the mounted section.
    // A new location key also handles selecting the same Fuel anchor again.
    const frame = window.requestAnimationFrame(() => {
      if (hash === "#fuel") fuelSection.current?.scrollIntoView({ block: "start" });
      else if (hash === "#workshop") {
        workshopSection.current?.scrollIntoView({ block: "start" });
        workshopSection.current?.focus({ preventScroll: true });
      } else window.scrollTo(0, 0);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [hash, key]);

  const handlePurchase = async (order: PaymentSelection, trigger: HTMLButtonElement) => {
    const isWorkshop = order.type === "WORKSHOP";
    if (loadingTarget || order.currency !== (isWorkshop ? workshopCurrency : fuelCurrency)) return;
    const { target, type, currency } = order;
    const plan = type === "PLAN" ? PLANS.find(p => p.id === target) : undefined;
    const pack = type === "FUEL" ? packs.find(p => p.order.target === target) : undefined;
    const price = isWorkshop ? priceForWorkshop : plan?.priceRub ?? pack?.price;
    const productName = isWorkshop
      ? (en ? "Workshop · 30 days of saving, up to 100 text versions in total" : "Мастерская · 30 суток для сохранения, до 100 текстовых версий суммарно")
      : plan
      ? t("plans.checkout.plan", { name: plan.name, amount: plan.checks })
      : pack && t("plans.fuel.product", { amount: pack.checks });
    if (!price || !productName) return;
    const provider = currency === "USD" ? "Lava.top" : "Robokassa";

    if (!isAuthenticated && isWorkshop) {
      navigate("/auth", { state: { workshopCurrency: currency } });
      return;
    }
    if (!isAuthenticated) {
      showToast(
        i18n.language === "ru"
          ? "Для выбора тарифа создайте бесплатный аккаунт или войдите!"
          : "Please log in or register to select a plan!",
        "info"
      );
      navigate("/auth");
      return;
    }

    const request = ++checkout.current;
    const token = readLocalStorage("token");
    const isCurrent = () => request === checkout.current && token === readLocalStorage("token");
    const finish = () => {
      if (request !== checkout.current) return;
      ++checkout.current;
      checkoutDialogOpen.current = false;
      setLoadingTarget(null);
    };
    setLoadingTarget(target);
    try {
      const account = await authService.getProfile();
      if (!isCurrent() || (user && account.id !== user)) {
        if (request === checkout.current) showToast(t("plans.checkout.accountChanged"), "error");
        finish();
        return;
      }
      if (!account.id || !account.email) throw new Error("Account unavailable");
      checkoutDialogOpen.current = true;
      confirm({
        title: t("plans.checkout.title"),
        message: t("plans.checkout.message", { email: account.email, product: productName, price, currency, provider }) + (type === "PLAN" ? (en
          ? " Renewing the same plan adds 30 days to any remaining time. Switching plans starts 30 days from payment and forfeits unused days."
          : " Продление того же тарифа добавит 30 дней к остатку. При смене тарифа 30 дней отсчитываются с оплаты, прежний срок не переносится.") : ""),
        note: isWorkshop
          ? (en ? "No auto-renewal. If access doesn’t update, don’t pay again. Email dom.craft.digital@gmail.com."
            : "Без автопродления. Если доступ не обновился, не платите повторно. Напишите на dom.craft.digital@gmail.com.")
          : currency === "USD" ? t("plans.checkout.usdNote") : undefined,
        returnFocus: trigger,
        confirmText: t("plans.checkout.confirm", { currency }),
        cancelText: t("plans.checkout.cancel"),
        onCancel: finish,
        onConfirm: async () => {
          if (request !== checkout.current || !checkoutDialogOpen.current) return;
          checkoutDialogOpen.current = false;
          try {
            if (!isCurrent()) {
              showToast(t("plans.checkout.accountChanged"), "error");
              return;
            }
            // Availability can change while the confirmation is open. Never
            // substitute another pack or currency if this one has disappeared.
            if (order.type === "WORKSHOP" || order.currency === "USD") {
              const fresh = await analyticsService.getBillingAvailability().catch(() => null);
              if (!isCurrent()) return;
              setCatalogue(fresh ?? { usdFuel: [] });
              setAvailability(fresh ? "ready" : "error");
              if (order.type === "WORKSHOP") {
                if (workshopPrice(fresh?.workshop, currency) !== price) {
                  showToast(en ? "Workshop price could not be verified. No order was placed."
                    : "Не удалось подтвердить цену Мастерской. Заказ не создан.", "error");
                  return;
                }
              } else if (!fresh?.usdFuel.includes(order.target)) {
                showToast(t("plans.checkout.unavailable"), "error");
                return;
              }
            }
            const res = await analyticsService.createPayment({ ...order, expectedUserId: account.id });
            if (!isCurrent()) return;
            if (!res.url) throw new Error("Payment URL unavailable");
            window.location.href = res.url;
          } catch (error) {
            if (!isCurrent()) return;
            const status = (error as { response?: { status?: number } })?.response?.status;
            const reason = getNetworkMessage(error, i18n.language);
            if (reason) {
              const advice = i18n.language === "ru"
                ? "Заказ мог быть создан. Перед повторной оплатой проверьте, было ли списание."
                : "An order may have been created. Check for a charge before paying again.";
              showToast(`${reason} ${advice}`, "error", undefined, 9000);
            } else {
              showToast(t(status === 409 ? "plans.checkout.accountChanged" : "plans.checkout.failed"), "error");
            }
          } finally {
            finish();
          }
        },
      });
    } catch (error) {
      if (isCurrent()) {
        const reason = getNetworkMessage(error, i18n.language);
        const advice = i18n.language === "ru"
          ? "Не удалось проверить аккаунт. Выберите тариф или пакет ещё раз."
          : "Could not verify your account. Select the plan or pack again.";
        showToast(reason ? `${reason} ${advice}` : advice, "error");
      }
      finish();
    }
  };

  const PLANS = [
    {
      id: "FREE" as const,
      name: t("plans.names.free"),
      priceRub: "0 ₽",
      description: t("plans.descriptions.free"),
      features: [
        { label: t("plans.features.slot1"), status: true },
        { label: t("plans.features.update7"), status: true },
        { label: t("plans.features.limit90"), status: true },
        { label: t("plans.features.customTags"), status: false },
      ],
      buttonText: t(isAuthenticated ? "plans.buttons.openAccount" : "plans.buttons.freeAccess"),
      highlight: false,
    },
    {
      id: "DAILY_FRESH" as const,
      name: t("plans.names.daily"),
      priceRub: "390 ₽",
      checks: 1500,
      period: t("common.monthShort"),
      description: t("plans.descriptions.daily"),
      features: [
        { label: t("plans.features.slot3"), status: true },
        { label: t("plans.features.update3"), status: true },
        { label: t("plans.features.limit1500"), status: true },
        { label: t("plans.features.customTags"), status: true },
        { label: t("plans.features.charts"), status: false },
      ],
      buttonText: t("plans.buttons.selectDaily"),
      highlight: true,
    },
    {
      id: "PRO_STREAM" as const,
      name: t("plans.names.pro"),
      priceRub: "890 ₽",
      checks: 6000,
      period: t("common.monthShort"),
      description: t("plans.descriptions.pro"),
      features: [
        { label: t("plans.features.slot10"), status: true },
        { label: t("plans.features.updateDaily"), status: true },
        { label: t("plans.features.limit6000"), status: true },
        { label: t("plans.features.customTags"), status: true },
        { label: t("plans.features.charts"), status: true },
      ],
      buttonText: t("plans.buttons.getPro"),
      highlight: false,
      premium: true,
    },
  ];

  return (
    <div
      className={`min-h-screen transition-colors duration-500 flex flex-col ${
        isDark ? "bg-[#0a0a0a] text-white" : "bg-behance-grayBg text-behance-black"
      }`}
    >
      {/* HEADER */}
      <header className="py-8 px-6 md:px-16 flex justify-between items-center max-w-7xl mx-auto w-full">
        <div
          className="flex items-center gap-4 cursor-pointer transition-all hover:opacity-70"
          onClick={onBack}
        >
          <span className="text-xl font-black uppercase tracking-[0.35em] text-behance-blue">
            BeRanked
          </span>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => i18n.changeLanguage(i18n.language === "ru" ? "en" : "ru")}
            type="button"
            className={`text-[10px] font-black w-9 h-9 rounded-full shadow-sm flex items-center justify-center cursor-pointer ${
              isDark ? "bg-white/5 text-blue-400" : "bg-white"
            }`}
          >
            {i18n.language.toUpperCase().substring(0, 2)}
          </button>
          <button
            onClick={toggleTheme}
            type="button"
            className={`w-9 h-9 rounded-full shadow-sm flex items-center justify-center cursor-pointer text-xs ${
              isDark ? "bg-white/5 text-yellow-400" : "bg-white"
            }`}
          >
            {isDark ? "☀️" : "🌙"}
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full px-6 md:px-16 py-8 md:py-12">
        <div className="text-center mb-12 md:mb-16">
          <h1 className="text-4xl md:text-6xl font-black tracking-tighter uppercase mb-6 leading-tight">
            <Trans i18nKey="plans.header.title" />
          </h1>

          <p id="checkout-currency" className="mb-5 text-sm font-semibold leading-relaxed">
            {t("plans.checkout.currencyNotice")}
            {usdSelected && (
              <Link to="#fuel" className="ml-2 underline underline-offset-4">{t("plans.checkout.switchHint")}</Link>
            )}
          </p>

          <p className="text-[11px] opacity-70 font-bold uppercase tracking-[0.25em]">
            {t("plans.header.subtitle")}
          </p>
        </div>

        {isAuthenticated && profile?.id && profile.email && profile.id === user &&
          <WorkshopAccess owner={profile} en={en} />}

        <section aria-labelledby="plan-choice-title" className={`mb-10 rounded-3xl border p-5 sm:p-7 ${isDark ? "bg-white/5 border-white/10" : "bg-white border-behance-border"}`}>
          <h2 id="plan-choice-title" className="text-lg font-black mb-3">{t("plans.choice.title")}</h2>
          <ul className="space-y-2 text-sm leading-relaxed">
            <li>{t("plans.choice.free")}</li>
            <li>{t("plans.choice.daily")}</li>
            <li>{t("plans.choice.pro")}</li>
          </ul>
          <p className="mt-4 text-sm leading-relaxed">
            {t("plans.choice.fuelIntro")}{" "}
            <Link to="#fuel" className="font-bold text-behance-blue underline underline-offset-4">{t("plans.choice.fuelLink")}</Link>
          </p>
          <p className="mt-3 text-sm leading-relaxed">
            <Link to="#workshop" className="font-bold text-behance-blue dark:text-blue-300 underline underline-offset-4">
              {en ? "Workshop · save and compare case versions ↓" : "Мастерская · сохранить и сравнить версии кейса ↓"}
            </Link>
          </p>
          <p className="mt-3 text-xs leading-relaxed opacity-70">{t("plans.choice.payment")}</p>
        </section>

        {/* PLANS GRID */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8 mb-20 md:mb-32 items-stretch">
          {PLANS.map((plan, i) => (
            <div
              key={i}
              className={`p-8 md:p-12 rounded-[2.5rem] md:rounded-[3.5rem] border transition-all duration-300 flex flex-col ${
                plan.highlight
                  ? "border-behance-blue bg-behance-blue/5 shadow-2xl md:scale-105 z-10"
                  : isDark
                    ? "bg-[#111111] border-white/5 shadow-inner"
                    : "bg-white border-behance-border shadow-sm"
              }`}
            >
              <div className="mb-8">
                <h3 className="text-xs font-black uppercase tracking-[0.2em] mb-3 opacity-40">
                  {plan.name}
                </h3>
                <div className="flex items-baseline gap-1">
                  <span className="text-4xl md:text-5xl font-black tracking-tighter">
                    {plan.priceRub}
                  </span>
                  {plan.period && <span className="text-sm md:text-base opacity-30 font-bold">{plan.period}</span>}
                </div>
                <p className="mt-4 text-[10px] font-bold leading-relaxed opacity-60 uppercase">
                  {plan.description}
                </p>
              </div>

              <ul className="space-y-4 mb-10 flex-1">
                {plan.features.map((feat, j) => (
                  <li key={j} className="flex items-start gap-3 text-[11px] font-black uppercase tracking-tight">
                    {feat.status ? (
                      <span className="text-green-500 shrink-0">✓</span>
                    ) : (
                      <span className="text-red-500 shrink-0">✕</span>
                    )}
                    <span className={feat.status ? "opacity-100" : "opacity-30"}>
                      {feat.label}
                    </span>
                  </li>
                ))}
              </ul>

              <button
                onClick={(event) => plan.id === "FREE"
                  ? navigate(isAuthenticated ? "/" : "/auth?mode=register")
                  : handlePurchase({ type: "PLAN", target: plan.id, currency: "RUB" }, event.currentTarget)}
                disabled={!!loadingTarget || (usdSelected && plan.id !== "FREE")}
                aria-describedby={plan.id === "FREE" ? undefined : "checkout-currency"}
                type="button"
                className={`w-full py-4 md:py-5 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                  loadingTarget === plan.id ? "animate-pulse" : ""
                } ${
                  plan.premium
                    ? "bg-white text-black hover:bg-behance-blue hover:text-white"
                    : plan.highlight
                      ? "bg-behance-blue text-white shadow-xl shadow-blue-500/25"
                      : "bg-black text-white hover:bg-behance-blue dark:bg-white/10 dark:hover:bg-behance-blue"
                }`}
              >
                {usdSelected && plan.id !== "FREE" ? t("plans.checkout.rubOnly") : plan.buttonText}
              </button>
            </div>
          ))}
        </div>

        {/* FUEL PACKS */}
        <section
          id="fuel"
          ref={fuelSection}
          aria-labelledby="fuel-title"
          className={`scroll-mt-8 p-4 sm:p-8 lg:p-10 rounded-[3rem] md:rounded-[4rem] border transition-all ${
            isDark ? "bg-[#0d0d0d] border-white/5 shadow-inner" : "bg-white border-behance-border shadow-2xl"
          }`}
        >
          <div className="grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-10">
            <div className="min-w-0">
              <h2 id="fuel-title" className="text-3xl md:text-4xl font-black uppercase tracking-tighter mb-3">
                {t("plans.fuel.title")}
              </h2>
              <p className="text-sm leading-relaxed">{t("plans.fuel.desc")}</p>
              <div role="group" aria-label={t("plans.fuel.currency")} className="mt-5 inline-flex gap-1 rounded-2xl bg-zinc-200 p-1 dark:bg-white/10">
                {(["RUB", "USD"] as const).map(code => (
                  <button
                    key={code}
                    type="button"
                    disabled={!!loadingTarget || (code === "USD" && !usdPacks.length)}
                    aria-pressed={fuelCurrency === code}
                    aria-describedby="fuel-options"
                    onClick={() => setFuelCurrency(code)}
                    className={`rounded-xl px-6 py-3 text-xs font-black transition-colors disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 ${
                      code === fuelCurrency ? "bg-behance-blue text-white" : "hover:bg-white/30"
                    }`}
                  >{code}</button>
                ))}
              </div>
              <p id="fuel-options" role="status" className="mt-3 text-sm leading-relaxed">
                {t(availability === "loading" ? "plans.fuel.loading" : availability === "error"
                  ? "plans.fuel.error" : usdPacks.length ? "plans.fuel.currencies" : "plans.fuel.noUsd")}
              </p>
              {(availability === "error" || (availability === "ready" && !usdPacks.length)) && (
                <button type="button" disabled={!!loadingTarget} className="py-2 text-sm font-bold underline underline-offset-4"
                  onClick={() => { setAvailability("loading"); setRefresh(n => n + 1); }}>
                  {t("plans.fuel.retry")}
                </button>
              )}
            </div>

            <div className={`grid gap-4 ${packs.length > 1 ? "sm:grid-cols-2" : ""}`}>
              {packs.map(pack => (
                <div
                  key={pack.order.target}
                  className={`flex min-w-0 flex-col justify-center rounded-[2rem] border p-5 sm:p-6 ${
                    isDark ? "bg-white/5 border-white/5" : "bg-behance-grayBg border-transparent"
                  }`}
                >
                  <h3 className="mb-3 text-xs font-bold tracking-wider">Fuel · {pack.order.currency}</h3>
                  <p className="mb-3 text-2xl font-black [overflow-wrap:anywhere]">
                    {t("plans.fuel.checks", { count: pack.checks })}
                  </p>
                  <p className="mb-5 text-xs leading-relaxed">{t("plans.fuel.oneOff", {
                    provider: pack.order.currency === "USD" ? "Lava.top" : "Robokassa",
                  })}</p>
                  <button
                    onClick={(event) => handlePurchase(pack.order, event.currentTarget)}
                    disabled={!!loadingTarget}
                    aria-describedby="fuel-options"
                    type="button"
                    className="mt-auto w-full rounded-2xl bg-behance-blue px-3 py-3.5 text-sm font-bold text-white disabled:opacity-50"
                  >
                    {t("plans.fuel.buy", { price: pack.price })}
                  </button>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-7 border-t border-zinc-300 pt-5 dark:border-white/10">
            <p className="text-sm leading-relaxed opacity-80">{t("plans.fuel.usage")}</p>
            <p className="mt-2 text-xs leading-relaxed opacity-75">{t("plans.fuel.scheduling")}</p>
          </div>
        </section>
        <section id="workshop" ref={workshopSection} tabIndex={-1} aria-labelledby="workshop-title"
          className={`mt-10 scroll-mt-8 grid gap-6 rounded-[2rem] border p-5 sm:p-8 lg:grid-cols-[minmax(0,1.4fr)_minmax(16rem,1fr)] lg:gap-10 lg:p-10 ${
            isDark ? "bg-[#0d0d0d] border-white/10" : "bg-white border-behance-border"
          }`}>
          <div className="min-w-0">
            <h2 id="workshop-title" className="mb-3 text-3xl font-black tracking-tight sm:text-4xl">{en ? "Workshop" : "Мастерская"}</h2>
            <p className="mb-4 text-base leading-relaxed">{en
              ? "Save and compare text versions of your titles, descriptions, cover reports, audits and competitor comparisons. All five tools remain free."
              : "Сохраняйте и сравнивайте названия, описания и текстовые отчёты по обложке, аудиту и конкурентам. Все пять помощников остаются бесплатными."}</p>
            <PublicationExample en={en}/>
            <p className="mb-4 text-sm leading-relaxed">{en
              ? "Save a title and a description under the same case name. Pick one version of each, check the text and export both parts in one TXT file. Separate reports stay out of the file."
              : "Сохраните название и описание под одним именем кейса. Выберите по одной версии, проверьте текст и скачайте обе части одним файлом TXT. Отдельные отчёты в него не попадут."}</p>
            <ul className="mb-5 list-disc space-y-2 pl-5 text-sm leading-relaxed">
              <li>{en ? "Each payment adds 30 days of saving. No automatic renewal."
                : "Каждая покупка добавляет 30 суток для сохранения. Автопродления нет."}</li>
              <li>{en ? "Up to 100 text versions per account across all cases. Files stay on your device."
                : "До 100 текстовых версий на аккаунт по всем кейсам. Файлы остаются на устройстве."}</li>
              <li>{en ? "After expiry, you can still read, compare, copy and delete versions."
                : "После окончания срока можно читать, сравнивать, копировать и удалять версии."}</li>
            </ul>
            <nav aria-label={en ? "Workshop tools" : "Помощники Мастерской"}>
              <p className="text-sm font-bold">{en ? "Open Workshop in a tool" : "Открыть Мастерскую в помощнике"}</p>
              <div className="mt-1 flex flex-wrap gap-x-4">
                {workshopTools.map(tool => (
                  <Link key={tool.id} to={tool.to + "#workshop"}
                    className="inline-flex min-h-11 items-center rounded text-sm font-bold text-behance-blue underline underline-offset-4 focus-visible:outline-2 dark:text-blue-300">
                    {en ? tool.workshopEn : tool.workshopRu}
                  </Link>
                ))}
              </div>
            </nav>
          </div>
          <div className="min-w-0 self-center rounded-3xl bg-zinc-100 p-4 dark:bg-white/5 sm:p-6">
            <div role="group" aria-label={en ? "Workshop currency" : "Валюта Мастерской"} className="flex flex-wrap gap-2">
              {(["RUB","USD"] as const).map(code => <button key={code} type="button"
                aria-pressed={workshopCurrency === code}
                aria-label={(en ? "Workshop · " : "Мастерская · ") + code}
                disabled={!!loadingTarget || !workshopPrice(workshop, code)}
                onClick={() => setWorkshopCurrency(code)}
                className={`rounded-xl px-5 py-3 text-sm font-bold disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 ${
                  workshopCurrency === code ? "bg-behance-blue text-white" : "bg-zinc-200 dark:bg-white/10"
                }`}>{en ? "Pay in " + code : "В " + code}</button>)}
            </div>
            <div role="status" id="workshop-price" className="my-4 text-sm">
              {priceForWorkshop ? <>
                <p className="mb-2 text-3xl font-black">{priceForWorkshop} <span className="text-base font-semibold">{en ? "/ 30 days" : "/ 30 суток"}</span></p>
                <p>{t("plans.fuel.oneOff", { provider: workshopCurrency === "USD" ? "Lava.top" : "Robokassa" })}</p>
              </> : availability === "loading" ? (en ? "Checking prices…" : "Проверяем цены…")
                : availability === "error" ? (en ? "Could not verify Workshop prices." : "Не удалось проверить цены Мастерской.")
                : workshopPrice(workshop, workshopCurrency === "USD" ? "RUB" : "USD")
                ? (en ? "This currency is unavailable. Select the other currency above." : "Эта валюта недоступна. Выберите другую валюту выше.")
                : (en ? "Purchases are currently unavailable. Your versions are still accessible." : "Покупка пока недоступна. Сохранённые версии по-прежнему доступны.")}
            </div>
            {priceForWorkshop ? <button type="button" disabled={!!loadingTarget} aria-describedby="workshop-price"
              onClick={event => handlePurchase({ type:"WORKSHOP", target:"WORKSHOP_30D", currency:workshopCurrency }, event.currentTarget)}
              className="w-full rounded-2xl bg-behance-blue px-3 py-3.5 text-sm font-bold text-white disabled:opacity-50">
              {loadingTarget === "WORKSHOP_30D" ? (en ? "Checking…" : "Проверяем…")
                : (isAuthenticated ? (en ? "Add 30 days" : "Добавить 30 суток") : (en ? "Sign in to buy" : "Войти для покупки")) + " · " + workshopCurrency}
            </button> : availability !== "loading" && <button type="button" disabled={!!loadingTarget}
              onClick={() => { setAvailability("loading"); setRefresh(n => n + 1); }}
              className="py-2 text-sm font-bold underline underline-offset-4">
              {en ? "Check Workshop prices again" : "Проверить цены Мастерской ещё раз"}
            </button>}
          </div>
        </section>
      </main>

      <Footer onNavigate={onNavigateLegal} />
    </div>
  );
};
