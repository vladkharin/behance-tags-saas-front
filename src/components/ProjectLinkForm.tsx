import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "../context/ToastContext";
import { recordCtaClick, type CtaId } from "../services/acquisition";
import { bindPendingProject, normalizeBehanceProjectUrl, savePendingProject } from "../services/pendingProject";

interface ProjectLinkFormProps {
  idPrefix: string;
  cta: CtaId;
  title: string;
  description: string;
  onAccountContinue?: () => void;
}

/** A local draft only: the dashboard's explicit Add stays in charge. */
export function ProjectLinkForm({ idPrefix, cta, title, description, onAccountContinue }: ProjectLinkFormProps) {
  const demo = cta === "demo_project_submit";
  const { pathname } = useLocation();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { isAuthenticated, isLoading, user: accountId } = useAuth();
  const { showToast } = useToast();
  const [projectUrl, setProjectUrl] = useState("");
  const [invalid, setInvalid] = useState(false);
  const awaitingAccount = isLoading || (isAuthenticated && !accountId);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (awaitingAccount) return;
    const url = normalizeBehanceProjectUrl(projectUrl);
    if (!url) {
      setInvalid(true);
      return;
    }
    const result = savePendingProject(url);
    if (!result.saved) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    setProjectUrl(url);
    if (!result.persisted) showToast(t("pendingProject.notPersisted"), "info", undefined, 8000);

    if (isAuthenticated && accountId) {
      // The signed-in owner explicitly chose this draft. Account switches and
      // dashboard tariff/import checks still apply; nothing is imported here.
      bindPendingProject(accountId);
      onAccountContinue?.();
      navigate("/");
    } else {
      // Only fixed placement metadata is observed; the project URL stays local.
      void recordCtaClick(pathname, cta).catch(() => undefined);
      navigate("/auth?mode=register");
    }
  };

  return (
    <section aria-labelledby={`${idPrefix}-title`} className={`not-prose rounded-3xl border border-blue-200 bg-blue-50 text-zinc-900 dark:border-blue-500/30 dark:bg-blue-950/20 dark:text-white ${demo ? "space-y-2 p-3 sm:p-5" : "my-8 space-y-4 p-5 sm:p-7"}`}>
      <h2 id={`${idPrefix}-title`} className="text-lg font-black sm:text-xl">{title}</h2>
      <p className="text-sm leading-relaxed opacity-75">{description}</p>
      <form onSubmit={handleSubmit} noValidate className="space-y-3">
        <label htmlFor={`${idPrefix}-url`} className="block text-sm font-bold">{t("landing.projectLink.label")}</label>
        <input
          id={`${idPrefix}-url`}
          type="url"
          inputMode="url"
          autoComplete="url"
          autoCapitalize="none"
          spellCheck={false}
          required
          maxLength={2048}
          disabled={awaitingAccount}
          value={projectUrl}
          onChange={(event) => { setProjectUrl(event.target.value); setInvalid(false); }}
          placeholder={t("landing.projectLink.placeholder")}
          aria-invalid={invalid}
          aria-describedby={`${idPrefix}-hint${invalid ? ` ${idPrefix}-error` : ""}`}
          className={`block w-full min-w-0 rounded-2xl border bg-white px-4 py-3 text-base text-zinc-900 dark:bg-[#141418] dark:text-white ${invalid ? "border-red-500" : "border-zinc-300 dark:border-zinc-700"}`}
        />
        <p id={`${idPrefix}-hint`} className="text-xs leading-relaxed opacity-75">
          {t(demo && !isAuthenticated && !awaitingAccount ? "dashboard.demo.guestHint" : `guides.projectLink.${awaitingAccount ? "accountLoading" : isAuthenticated ? "accountHint" : "guestHint"}`)}
        </p>
        {invalid && <p id={`${idPrefix}-error`} role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">{t("landing.projectLink.invalid")}</p>}
        <button type="submit" disabled={awaitingAccount} className="w-full cursor-pointer rounded-2xl bg-behance-blue px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-behance-darkBlue disabled:cursor-wait disabled:opacity-50 sm:w-auto">
          {t(`guides.projectLink.${isAuthenticated ? "accountButton" : "guestButton"}`)}
        </button>
      </form>
    </section>
  );
}
