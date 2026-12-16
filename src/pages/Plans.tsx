import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useTheme } from "../context/ThemeContextInstance";
import { useTranslation, Trans } from "react-i18next";
import { useToast } from "../context/ToastContext";
import { useAuth } from "../hooks/useAuth";
import { Footer } from "../components/Footer";
import { analyticsService } from "../services/analyticsService";
import { getNetworkMessage } from "../utils/networkError";
import { readLocalStorage } from "../utils/browserStorage";
import { authService } from "../api/auth.service";

type Currency = "RUB" | "USD";

interface PlansProps {
  onBack: () => void;
  onNavigateLegal: (view: "help" | "plans" | "terms" | "privacy" | "refund") => void;
}

export const Plans: React.FC<PlansProps> = ({ onBack, onNavigateLegal }) => {
  const navigate = useNavigate();
  const { hash, key } = useLocation();
  const fuelSection = useRef<HTMLElement>(null);
  const { isAuthenticated, user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { t, i18n } = useTranslation();
  const { showToast, confirm, closeConfirm } = useToast();
  const isDark = theme === "dark";
  const [currency, setCurrency] = useState<Currency>("RUB");
  const [loadingTarget, setLoadingTarget] = useState<string | null>(null);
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
      else window.scrollTo(0, 0);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [hash, key]);

  const handlePurchase = async (target: string, type: "PLAN" | "FUEL") => {
    if (loadingTarget) return;
    if (target === "FREE") {
      navigate(isAuthenticated ? "/" : "/auth?mode=register");
      return;
    }

    // A missing price means the provider has no compatible one-time checkout.
    // Never substitute another currency or a recurring subscription.
    const product = type === "PLAN" ? PLANS.find(p => p.id === target) : FUEL_PACKS.find(p => p.id === target);
    const selectedCurrency = currency;
    const price = product?.price[selectedCurrency];
    if (!product || !price) return;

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
      const productName = type === "PLAN" ? (product as typeof PLANS[number]).name : t("plans.fuel.pack", { amount: target });
      checkoutDialogOpen.current = true;
      confirm({
        title: t("plans.checkout.title"),
        message: t("plans.checkout.message", { email: account.email, product: productName, price }),
        confirmText: t("plans.checkout.confirm"),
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
            const res = await analyticsService.createPayment({ target, type, currency: selectedCurrency, expectedUserId: account.id });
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
      id: "FREE",
      name: t("plans.names.free"),
      price: { RUB: "0 ₽", USD: "$0" },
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
      id: "DAILY_FRESH",
      name: t("plans.names.daily"),
      price: { RUB: "390 ₽", USD: null },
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
      id: "PRO_STREAM",
      name: t("plans.names.pro"),
      price: { RUB: "890 ₽", USD: null },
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

  const FUEL_PACKS = [
    { id: "500", amount: "500", price: { RUB: "149 ₽", USD: "$1.49" }, icon: "⛽" },
    { id: "2000", amount: "2000", price: { RUB: "390 ₽", USD: "$3.99" }, icon: "🔥" },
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

          <div className="inline-flex p-1.5 rounded-2xl bg-gray-200/60 dark:bg-white/5 backdrop-blur-md mb-8 shadow-inner text-black dark:text-white font-black">
            <button
              disabled={Boolean(loadingTarget)}
              aria-pressed={currency === "RUB"}
              onClick={() => setCurrency("RUB")}
              type="button"
              className={`px-6 md:px-8 py-2 rounded-xl text-[10px] font-black uppercase transition-all cursor-pointer ${
                currency === "RUB" ? "bg-white dark:bg-behance-blue shadow-md text-behance-black dark:text-white" : "opacity-40 hover:opacity-80"
              }`}
            >
              RUB
            </button>
            <button
              disabled={Boolean(loadingTarget)}
              aria-pressed={currency === "USD"}
              onClick={() => setCurrency("USD")}
              type="button"
              className={`px-6 md:px-8 py-2 rounded-xl text-[10px] font-black uppercase transition-all cursor-pointer ${
                currency === "USD" ? "bg-white dark:bg-behance-blue shadow-md text-behance-black dark:text-white" : "opacity-40 hover:opacity-80"
              }`}
            >
              USD
            </button>
          </div>

          <p className="text-[11px] opacity-40 font-bold uppercase tracking-[0.25em]">
            {t("plans.header.subtitle")}
          </p>
        </div>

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
          <p className="mt-3 text-xs leading-relaxed opacity-70">{t("plans.choice.payment")}</p>
        </section>

        {currency === "USD" && (
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-5 text-sm">
            <p id="usd-plan-notice" role="status" className="max-w-2xl leading-relaxed">
              {t("plans.checkout.usdNotice")}
            </p>
            <button type="button" disabled={Boolean(loadingTarget)} onClick={() => setCurrency("RUB")}
              className="rounded-xl bg-behance-blue px-4 py-3 font-bold text-white disabled:opacity-50">
              {t("plans.checkout.showRub")}
            </button>
          </div>
        )}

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
                {plan.price[currency] ? (
                  <div className="flex items-baseline gap-1">
                    <span className="text-4xl md:text-5xl font-black tracking-tighter">
                      {plan.price[currency]}
                    </span>
                    {plan.period && <span className="text-sm md:text-base opacity-30 font-bold">{plan.period}</span>}
                  </div>
                ) : (
                  <p className="text-base font-bold">{t("plans.checkout.rubOnly")}</p>
                )}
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
                onClick={() => handlePurchase(plan.id, "PLAN")}
                disabled={!!loadingTarget || !plan.price[currency]}
                aria-describedby={plan.price[currency] ? undefined : "usd-plan-notice"}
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
                {plan.buttonText}
              </button>
            </div>
          ))}
        </div>

        {/* FUEL PACKS */}
        <section
          id="fuel"
          ref={fuelSection}
          aria-labelledby="fuel-title"
          className={`scroll-mt-8 p-8 md:p-16 rounded-[3rem] md:rounded-[4rem] border transition-all ${
            isDark ? "bg-[#0d0d0d] border-white/5 shadow-inner" : "bg-white border-behance-border shadow-2xl"
          }`}
        >
          <div className="flex flex-col lg:flex-row justify-between items-center gap-8 md:gap-12 text-center lg:text-left">
            <div className="max-w-md">
              <h2 id="fuel-title" className="text-3xl md:text-4xl font-black uppercase tracking-tighter mb-3 italic">
                {t("plans.fuel.title")}
              </h2>
              <p className="text-[11px] font-bold uppercase opacity-40 tracking-widest leading-loose">
                {t("plans.fuel.desc")}
              </p>
              <p className="mt-3 text-sm leading-relaxed opacity-75">{t("plans.fuel.usage")}</p>
              <p className="mt-2 text-xs leading-relaxed opacity-60">{t("plans.fuel.scheduling")}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 w-full lg:w-auto">
              {FUEL_PACKS.map((pack, i) => (
                <div
                  key={i}
                  className={`p-8 rounded-[2.5rem] border transition-all ${
                    isDark ? "bg-white/5 border-white/5" : "bg-behance-grayBg border-transparent"
                  }`}
                >
                  <span className="text-3xl mb-4 block">{pack.icon}</span>
                  <h4 className="text-[10px] font-black uppercase tracking-widest opacity-40 mb-1">
                    {t("plans.fuel.pack", { amount: pack.amount })}
                  </h4>
                  <p className="text-2xl font-black mb-6">
                    {t("plans.fuel.checks", { count: Number(pack.amount) })}
                  </p>
                  <button
                    onClick={() => handlePurchase(pack.id, "FUEL")}
                    disabled={!!loadingTarget}
                    type="button"
                    className="w-full bg-behance-blue text-white px-8 py-3.5 rounded-2xl text-[10px] font-black uppercase shadow-lg shadow-blue-500/20 hover:scale-105 active:scale-95 disabled:opacity-50 transition-all cursor-pointer"
                  >
                    {t("plans.fuel.buy", { price: pack.price[currency] })}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <Footer onNavigate={onNavigateLegal} />
    </div>
  );
};
