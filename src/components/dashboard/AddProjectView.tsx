import {StoredPhrases, type ListRecipient} from "./StoredPhrases";
import { isBehanceProjectUrl } from "../../utils/behanceUrl";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { useTheme } from "../../context/ThemeContextInstance";
import { useToast } from "../../context/ToastContext";
import { HybridTagInput } from "../ui/HybridTagInput";
import { parseTagsInput } from "../../utils/tagParser";

interface AddProjectViewProps {
  recipient?: ListRecipient;
  balance?: number;
  hasCustomTags: boolean;
  actionLoading: boolean;
  awaitingStatus?: boolean;
  onImport: (url: string, customTags?: string[], isCompetitor?: boolean) => Promise<void>;
  onTryDemo: () => Promise<void>;
  onOpenMobileMenu: () => void;
  onOpenVideoTutorial?: () => void;
  initialUrl?: string;
  onClearPendingProject?: () => void;
}

export const AddProjectView: React.FC<AddProjectViewProps> = ({
  balance,
  hasCustomTags,
  actionLoading,
  awaitingStatus = false,
  onImport,
  onTryDemo,
  onOpenMobileMenu,
  onOpenVideoTutorial,
  recipient,
  initialUrl = "",
  onClearPendingProject,
}) => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { showToast } = useToast();
  const isDark = theme === "dark";

  const [editedUrl, setUrlInput] = useState<string | null>(null);
  const urlInput = editedUrl ?? initialUrl;
  const [isCompetitor, setCompetitor] = useState(false);
  const [tagsInput, setTagsInput] = useState("");
  const [listUrl, setListUrl] = useState("");
  const [showTagsInput, setShowTagsInput] = useState(false);

  const isValidBehanceUrl = isBehanceProjectUrl(urlInput);
  const disabled = actionLoading || awaitingStatus;
  const customTagsList = hasCustomTags ? parseTagsInput(tagsInput) : [];
  const count = customTagsList.length;
  const tooLong = customTagsList.findIndex(tag => [...tag].length > 120);
  const knownBalance = typeof balance === "number" && Number.isSafeInteger(balance) && balance >= 0;
  const changedTarget = listUrl && count>0 && urlInput.trim()!==listUrl;
  const problem = count > 500
    ? t("modals.addProject.limitCount", { extra: count - 500 })
    : tooLong >= 0
      ? t("modals.addProject.limitLength", { index: tooLong + 1 })
      : hasCustomTags && tagsInput.trim() && count === 0
        ? t("dashboard.matrix.addNew")
        : "";

  const handlePasteFromClipboard = async () => {
    try {
      if (!navigator.clipboard) {
        showToast(t("modals.addProject.clipboardWarning"), "warning");
        return;
      }
      const text = await navigator.clipboard.readText();
      if (text && text.trim().length > 0) {
        setUrlInput(text.trim());
        showToast(t("modals.addProject.clipboardSuccess"), "success", undefined, 1500);
      } else {
        showToast(t("modals.addProject.clipboardEmpty"), "info");
      }
    } catch {
      showToast(t("modals.addProject.clipboardError"), "warning");
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidBehanceUrl || disabled || problem) return;

    if (changedTarget && !window.confirm(recipient?.en
      ? "The link changed. Use these phrases for " + urlInput.trim() + "?"
      : "Ссылка изменилась. Использовать текущие фразы для " + urlInput.trim() + "?")) return;
    const tags = customTagsList.length ? customTagsList : undefined;
    if (isCompetitor) void onImport(urlInput.trim(), tags, true);
    else void onImport(urlInput.trim(), tags);
  };

  return (
    <div className="max-w-2xl mx-auto py-6 md:py-12 space-y-6">
      {/* HEADER */}
      <div className="text-center space-y-3">
        <button
          onClick={onOpenMobileMenu}
          type="button"
          className="lg:hidden mx-auto mb-2 p-2 rounded-xl bg-zinc-100 dark:bg-white/5 text-xs font-bold flex items-center gap-2 cursor-pointer"
        >
          <span>☰</span>
          <span>{t("modals.addProject.myProjects")}</span>
        </button>

        <div className="w-12 h-12 rounded-2xl bg-behance-blue/10 text-behance-blue flex items-center justify-center text-xl mx-auto">
          🔗
        </div>

        <h1 className="text-2xl md:text-4xl font-black uppercase tracking-tight">
          {t("modals.addProject.title")}
        </h1>
        <p className="text-xs md:text-sm opacity-60 max-w-md mx-auto leading-relaxed">
          {t("modals.addProject.subtitle")}
        </p>

        {onOpenVideoTutorial && (
          <div className="pt-1">
            <button
              onClick={onOpenVideoTutorial}
              type="button"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-behance-blue/10 hover:bg-behance-blue hover:text-white text-behance-blue text-xs font-bold transition-all cursor-pointer"
            >
              <span>▶️</span>
              <span>{t("modals.addProject.videoGuide")}</span>
            </button>
          </div>
        )}
      </div>

      {/* FORM CARD */}
      <div
        className={`p-6 md:p-8 rounded-2xl border transition-all ${
          isDark ? "bg-[#141418] border-white/10" : "bg-white border-zinc-200 shadow-sm"
        }`}
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs font-bold">
              <label htmlFor="new-project-url">{t("modals.addProject.urlLabel")}</label>
              <button
                type="button"
                onClick={handlePasteFromClipboard}
                disabled={disabled}
                className="text-[10px] uppercase font-bold text-behance-blue hover:underline cursor-pointer flex items-center gap-1"
              >
                <span>📋</span>
                <span>{t("modals.addProject.pasteFromClipboard")}</span>
              </button>
            </div>

            <div className="relative">
              <input
                id="new-project-url"
                type="url"
                aria-describedby="new-project-url-hint"
                placeholder="https://www.behance.net/gallery/19824219/My-Case"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                disabled={disabled}
                className={`w-full rounded-xl px-4 py-3 text-xs font-medium outline-none border transition-all ${
                  isDark
                    ? "bg-black/50 border-white/10 text-white focus:border-behance-blue"
                    : "bg-zinc-50 border-zinc-200 text-zinc-900 focus:border-behance-blue"
                } ${isValidBehanceUrl ? "border-green-500/50 pr-10" : ""}`}
              />
              {isValidBehanceUrl && (
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-green-500 text-xs font-bold">
                  ✓
                </span>
              )}
            </div>
          </div>

          <p id="new-project-url-hint" className="text-xs opacity-60">{t("modals.addProject.urlHint")}</p>

          {initialUrl && onClearPendingProject && (
            <div className="space-y-2 text-xs">
              <p className="opacity-70">{t("pendingProject.prefilled")}</p>
              <button type="button" disabled={disabled} onClick={() => {
                onClearPendingProject();
              }} className="text-behance-blue underline underline-offset-4 disabled:opacity-50">
                {t("pendingProject.clear")}
              </button>
            </div>
          )}

          {/* CUSTOM TAGS ACCORDION */}
          <fieldset className="min-w-0 space-y-2" disabled={disabled}>
            <legend className="text-xs font-bold">{t("modals.addProject.trackAs")}</legend>
            <div className="grid grid-cols-2 gap-2">
              {[false, true].map(value => (
                <label key={String(value)} className={`flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border p-2 text-xs font-semibold ${isCompetitor === value ? "border-blue-500 bg-blue-500/10" : "border-zinc-300 dark:border-zinc-700"}`}>
                  <input type="radio" name="monitor-label" value={value ? "competitor" : "own"} checked={isCompetitor === value} onChange={() => setCompetitor(value)} />
                  {t(value ? "modals.addProject.competitor" : "modals.addProject.mine")}
                </label>
              ))}
            </div>
            {isCompetitor && <p className="text-xs leading-relaxed">{t("modals.addProject.monitorHint")}</p>}
          </fieldset>
          <StoredPhrases key={recipient?.owner} recipient={recipient} disabled={disabled} url={urlInput}
            apply={tags=>{setListUrl(urlInput.trim());setTagsInput(previous=>parseTagsInput([previous,...tags].join("\n")).join("\n"));setShowTagsInput(true)}}/>
          {hasCustomTags && (
            <div className="space-y-2">
              <button
                type="button"
                aria-expanded={showTagsInput}
                onClick={() => setShowTagsInput(!showTagsInput)}
                className="text-[11px] font-bold text-behance-blue hover:underline cursor-pointer flex items-center gap-1"
              >
                <span>{showTagsInput ? "▼" : "▶"}</span>
                <span>{t("modals.addProject.customTagsToggle")}</span>
              </button>

              {showTagsInput && (
                <HybridTagInput
                  value={tagsInput}
                  onChange={setTagsInput}
                  isDark={isDark}
                />
              )}
            </div>
          )}

          <div id="import-cost" role="status" className="space-y-1 rounded-xl border border-blue-500/25 bg-blue-500/5 p-3 text-xs leading-relaxed">
            <p className="font-semibold">{t("modals.addProject.cost", { count })}{" "}
              {knownBalance ? t("modals.addProject.balance", { balance }) : t("modals.addProject.unknown")}
            </p>
            <p>{t("modals.addProject.costHint")}</p>
            {problem && <p className="font-semibold text-red-700 dark:text-red-300">{problem}</p>}
          </div>
          {/* SUBMIT BUTTON */}
          <button
            type="submit"
            aria-describedby="import-cost"
            disabled={disabled || !isValidBehanceUrl || !!problem}
            className="w-full py-3.5 rounded-xl bg-behance-blue hover:bg-behance-darkBlue text-white text-xs font-black uppercase tracking-wider transition-all disabled:opacity-40 shadow-sm shadow-blue-500/20 cursor-pointer"
          >
            {actionLoading ? t("modals.addProject.submittingBtn") : t("modals.addProject.submitBtn")}
          </button>
        </form>

        {/* DEMO BUTTON */}
        <div className="mt-4 text-center">
          <button
            onClick={onTryDemo}
            type="button"
            className="text-xs font-bold text-zinc-500 hover:text-behance-blue transition-colors cursor-pointer"
          >
            {t("modals.addProject.orViewDemo")}
          </button>
        </div>
      </div>
    </div>
  );
};
