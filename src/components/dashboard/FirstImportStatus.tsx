import { useTranslation } from "react-i18next";

interface Props {
  projectUrl: string;
  failed: boolean;
  reason?: string;
  disabled: boolean;
  onRetry: () => void;
  onOpenMenu: () => void;
  onDelete: () => void;
}

export function FirstImportStatus({ projectUrl, failed, reason, disabled, onRetry, onOpenMenu, onDelete }: Props) {
  const { t } = useTranslation();
  return (
    <section aria-labelledby="first-import-title" className="mx-auto w-full max-w-2xl space-y-5">
      <div className="flex items-center justify-between gap-3">
        <button type="button" onClick={onOpenMenu} className="lg:hidden min-h-11 px-2 text-sm font-bold">
          ☰ {t("dashboard.firstImport.menu")}
        </button>
        <a href={projectUrl} target="_blank" rel="noopener noreferrer"
          className="ml-auto py-3 text-sm font-bold text-behance-blue dark:text-blue-300 underline underline-offset-4">
          {t("dashboard.header.viewOnBehance")} ↗
        </a>
      </div>
      <div className="space-y-4 rounded-3xl border border-zinc-200 bg-white p-5 dark:border-white/10 dark:bg-behance-darkCard sm:p-8">
        <div role="status" className="space-y-3">
          <h1 id="first-import-title" className="text-xl font-black tracking-tight sm:text-2xl">
            {t(failed ? "dashboard.firstImport.failed" : "dashboard.firstImport.busy")}
          </h1>
          <p className="text-sm leading-relaxed">
            {failed && reason ? reason : t(failed ? "dashboard.firstImport.help" : "dashboard.firstImport.wait")}
          </p>
        </div>
        {failed && <>
          <p id="first-import-limits" className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
            {t("dashboard.firstImport.limits")}
          </p>
          <button type="button" disabled={disabled} onClick={onRetry} aria-describedby="first-import-limits"
            className="w-full rounded-xl bg-behance-blue px-5 py-3 font-bold text-white disabled:opacity-50 sm:w-auto">
            {t("dashboard.firstImport.retry")}
          </button>
        </>}
      </div>
      {failed && (
        <button type="button" disabled={disabled} onClick={onDelete}
          className="min-h-11 px-2 text-sm font-semibold text-red-700 dark:text-red-300 disabled:opacity-50">
          {t("dashboard.header.deleteProject")}
        </button>
      )}
    </section>
  );
}
