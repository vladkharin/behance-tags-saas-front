import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../context/ToastContext";
import { GUIDE_PROJECT_CTAS, recordCtaClick } from "../../services/acquisition";
import { bindPendingProject, normalizeBehanceProjectUrl, savePendingProject } from "../../services/pendingProject";

/** A local draft only: authentication and the dashboard's explicit Add stay in charge. */
export function GuideProjectLinkForm() {
  const { pathname } = useLocation();
  const cta = GUIDE_PROJECT_CTAS[pathname as keyof typeof GUIDE_PROJECT_CTAS];
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { isAuthenticated, user: accountId } = useAuth();
  const { showToast } = useToast();
  const [projectUrl, setProjectUrl] = useState("");
  const [invalid, setInvalid] = useState(false);
  const awaitingAccount = isAuthenticated && !accountId;

  if (!cta) return null;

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
      navigate("/");
    } else {
      // Only fixed placement metadata is observed; the project URL stays local.
      void recordCtaClick(pathname, cta).catch(() => undefined);
      navigate("/auth?mode=register");
    }
  };

  const context = cta === "guide_tags_project_submit" ? "tags" : "stats";
  return (
    <section aria-labelledby="guide-project-title" className="not-prose my-8 space-y-4 rounded-3xl border border-blue-200 bg-blue-50 p-5 text-zinc-900 sm:p-7 dark:border-blue-500/30 dark:bg-blue-950/20 dark:text-white">
      <h2 id="guide-project-title" className="text-lg font-black sm:text-xl">{t(`guides.projectLink.${context}Title`)}</h2>
      <p className="text-sm leading-relaxed opacity-75">{t(`guides.projectLink.${context}Description`)}</p>
      <form onSubmit={handleSubmit} noValidate className="space-y-3">
        <label htmlFor="guide-project-url" className="block text-sm font-bold">{t("landing.projectLink.label")}</label>
        <input
          id="guide-project-url"
          type="url"
          inputMode="url"
          autoComplete="url"
          autoCapitalize="none"
          spellCheck={false}
          required
          maxLength={2048}
          value={projectUrl}
          onChange={(event) => { setProjectUrl(event.target.value); setInvalid(false); }}
          placeholder={t("landing.projectLink.placeholder")}
          aria-invalid={invalid}
          aria-describedby={`guide-project-hint${invalid ? " guide-project-error" : ""}`}
          className={`block w-full min-w-0 rounded-2xl border bg-white px-4 py-3 text-base text-zinc-900 dark:bg-[#141418] dark:text-white ${invalid ? "border-red-500" : "border-zinc-300 dark:border-zinc-700"}`}
        />
        <p id="guide-project-hint" className="text-xs leading-relaxed opacity-75">
          {t(`guides.projectLink.${awaitingAccount ? "accountLoading" : isAuthenticated ? "accountHint" : "guestHint"}`)}
        </p>
        {invalid && <p id="guide-project-error" role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">{t("landing.projectLink.invalid")}</p>}
        <button type="submit" disabled={awaitingAccount} className="w-full cursor-pointer rounded-2xl bg-behance-blue px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-behance-darkBlue disabled:cursor-wait disabled:opacity-50 sm:w-auto">
          {t(`guides.projectLink.${isAuthenticated ? "accountButton" : "guestButton"}`)}
        </button>
      </form>
    </section>
  );
}
