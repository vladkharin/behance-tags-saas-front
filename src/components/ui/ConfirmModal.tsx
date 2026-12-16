import React, { useId, useLayoutEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useToast } from "../../context/ToastContext";
import { useTheme } from "../../context/ThemeContextInstance";

export const ConfirmModal: React.FC = () => {
  const { confirmDialog, closeConfirm } = useToast();
  const { theme } = useTheme();
  const { t } = useTranslation();
  const isDark = theme === "dark";
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!confirmDialog || !dialog) return;
    const trigger = confirmDialog.returnFocus ?? document.activeElement;
    dialog.showModal();
    cancelRef.current?.focus();
    return () => {
      dialog.close();
      // Checkout re-enables its trigger in the same commit that closes the dialog.
      queueMicrotask(() => {
        if (!dialog.open && trigger instanceof HTMLElement && trigger.isConnected) trigger.focus();
      });
    };
  }, [confirmDialog]);

  if (!confirmDialog) return null;

  const handleConfirm = () => {
    confirmDialog.onConfirm();
    closeConfirm();
  };

  const handleCancel = () => {
    confirmDialog.onCancel?.();
    closeConfirm();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDialogElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      handleCancel();
    } else if (event.key === "Tab") {
      // Keep Tab inside the dialog even at the browser's first and last tab stops.
      event.preventDefault();
      const buttons = [cancelRef.current, confirmRef.current];
      const index = buttons.findIndex(button => button === document.activeElement);
      buttons.at((index + (event.shiftKey ? -1 : 1)) % buttons.length)?.focus();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onKeyDown={handleKeyDown}
      onCancel={(event) => { event.preventDefault(); handleCancel(); }}
      className={`m-auto max-h-[calc(100%-2rem)] overflow-y-auto [overflow-wrap:anywhere] max-w-md w-[calc(100%-2rem)] p-5 sm:p-8 rounded-[2.5rem] border shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm animate-in fade-in duration-200 ${
        isDark ? "bg-[#111111] border-white/10 text-white" : "bg-white border-behance-border text-behance-black"
      }`}
    >
      <h3 id={titleId} className="text-xl font-black uppercase tracking-tight mb-3">
        {confirmDialog.title}
      </h3>
      <div id={descriptionId} className="text-sm opacity-80 leading-relaxed font-medium mb-8">
        <p>{confirmDialog.message}</p>
        {confirmDialog.note && <p className="mt-3 text-xs leading-relaxed">{confirmDialog.note}</p>}
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3">
        <button
          type="button"
          ref={cancelRef}
          onClick={handleCancel}
          className="px-6 py-3 rounded-xl text-xs font-black uppercase tracking-wider opacity-75 hover:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 transition-all"
        >
          {confirmDialog.cancelText || t("modals.confirm.cancel")}
        </button>
        <button
          type="button"
          ref={confirmRef}
          onClick={handleConfirm}
          className="px-6 py-3 rounded-xl bg-behance-blue text-white text-xs font-black uppercase tracking-wider shadow-lg shadow-blue-500/20 hover:scale-105 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-behance-blue transition-all"
        >
          {confirmDialog.confirmText || t("modals.confirm.confirm")}
        </button>
      </div>
    </dialog>
  );
};
