import { useEffect, useRef, useState } from "react";
import { recordCtaClick } from "../services/acquisition";
import { copyText } from "../utils/clipboard";
import {
  prepare,
  readList,
  storeList,
  downloadText,
} from "../utils/searchList";
const sample =
  "dashboard\ndashboard design\nweb app\nweb app design\nanalytics\nanalytics dashboard\nsaas dashboard\nb2b saas\nsaas platform\nproduct design\nmarketing dashboard\nmarketing analytics\nmarketing analytics dashboard\nmarketing analytics platform\nmarketing saas\ncampaign analytics\ncampaign dashboard\nadvertising dashboard\nad performance dashboard\nmarketing reporting\ndata visualization\ndata dashboard\nchart design\nanalytics interface\ndashboard ui\ndashboard ux\nweb application ui\nkpi dashboard\nreport design\nreporting dashboard";
const share =
  "https://beranked.domcraft.digital/?utm_source=beranked&utm_medium=share&utm_campaign=beranked-compare#compare";
const button =
  "min-h-11 rounded-xl border border-blue-500/40 font-semibold text-sm px-4 py-2 hover:bg-blue-500/10 focus-visible:outline-blue-500 disabled:opacity-50 disabled:cursor-not-allowed";
const primary = button + " bg-blue-700 text-white hover:bg-blue-800";
export function SearchPlanner({
  en,
  plans,
  start,
  owner,
}: {
  owner?: string;
  en: boolean;
  plans: () => void;
  start: () => void;
}) {
  const t = (ru: string, eng: string) => (en ? eng : ru);
  const [saved, setSaved] = useState(() => readList(owner));
  const [input, edit] = useState(() => saved?.phrases.join("\n") || "");
  const [projects, count] = useState(saved?.projects || 3);
  const [status, tell] = useState("");
  const [demo, example] = useState(false);
  const [fallback, showLink] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const { phrases, bad, duplicates, valid } = prepare(input);
  const lines = phrases.join("\n"),
    cost = projects * phrases.length;
  const ready =
    !!saved &&
    valid &&
    lines === saved.phrases.join("\n") &&
    projects === saved.projects;
  const dirty = !ready && !!input.trim() && lines !== sample;
  const seen = useRef(false);
  useEffect(() => {
    const open = () => {
      if (location.hash === "#compare")
        panel.current?.scrollIntoView({ block: "start" });
    };
    const frame = requestAnimationFrame(open);
    window.addEventListener("hashchange", open);
    const observer =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver((es) => {
            if (!owner && !seen.current && es.some((e) => e.isIntersecting)) {
              seen.current = true;
              void recordCtaClick("/", "landing_compare").catch(
                () => undefined,
              );
            }
          })
        : undefined;
    if (panel.current) observer?.observe(panel.current);
    return () => {
      observer?.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", open);
    };
  }, [owner]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    const guard = (event: MouseEvent) => {
      const el =
        event.target instanceof Element
          ? event.target.closest("a,button")
          : null;
      if (
        !el ||
        panel.current?.contains(el) ||
        event.ctrlKey ||
        event.metaKey ||
        el.getAttribute("target") === "_blank"
      )
        return;
      if (
        el.matches("a[href^='#']") ||
        (el.closest("header") &&
          /^(RU|EN|🌙|☀️|☰|✕)$/.test(el.textContent?.trim() || ""))
      )
        return;
      if (
        !window.confirm(
          en
            ? "Unsaved list edits will be lost. Continue?"
            : "Несохранённые правки списка будут потеряны. Продолжить?",
        )
      ) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", warn);
    document.addEventListener("click", guard, true);
    return () => {
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("click", guard, true);
    };
  }, [dirty, en]);
  function save(now: number) {
    if (!valid) return;
    const next = { phrases, projects, expires: now + 86400000 };
    if (!storeList({ ...next, owner }, owner)) {
      tell(
        t(
          "Хранилище недоступно или занято другим аккаунтом. Скачайте TXT.",
          "Storage is unavailable or reserved for another account. Download TXT.",
        ),
      );
      return;
    }
    setSaved({ ...next, owner });
    edit(lines);
    tell("");
    if (!owner && !demo && lines !== sample)
      void recordCtaClick("/", "landing_list_saved").catch(() => undefined);
  }
  function leave(toPlans: boolean) {
    if (
      dirty &&
      !window.confirm(
        t(
          "Несохранённые правки будут потеряны. Продолжить?",
          "Unsaved edits will be lost. Continue?",
        ),
      )
    )
      return;
    if (toPlans) {
      if (!owner && ready && !demo && lines !== sample)
        void recordCtaClick("/", "landing_list_plans").catch(() => undefined);
      plans();
    } else start();
  }
  return (
    <div
      id="compare"
      tabIndex={-1}
      ref={panel}
      className="scroll-mt-24 px-4 py-12 md:py-16 bg-slate-50 text-slate-900 dark:bg-zinc-950 dark:text-zinc-100"
    >
      <div className="max-w-6xl mx-auto grid gap-8 lg:grid-cols-2 items-start text-left">
        <div className="space-y-5 min-w-0">
          <p className="uppercase text-xs tracking-widest font-bold text-blue-700 dark:text-blue-300">
            BeRanked ·{" "}
            {owner
              ? t("Ваша вкладка", "Your workspace")
              : t("Без регистрации", "No sign-up")}
          </p>
          <h2 className="font-black text-3xl sm:text-4xl tracking-tight">
            {t(
              "По каким запросам ваш кейс обходит конкурентов на Behance?",
              "Which Behance searches put you ahead of competitors?",
            )}
          </h2>
          <div className="text-sm space-y-2">
            <strong>
              {t(
                "30 фраз × 3 проекта = 90 проверок. Daily Fresh · 390 ₽ за 30 дней.",
                "30 phrases × 3 projects = 90 credits. Daily Fresh · 390 ₽ for 30 days.",
              )}
            </strong>
            <button
              type="button"
              className="lg:hidden block min-h-11 font-bold underline"
              onClick={() => document.getElementById("br-phrases")?.focus()}
            >
              {t("К расчёту", "Go to calculator")} ↓
            </button>
          </div>
          <p>
            {t(
              "Соберите общий список фраз. Проверьте по нему свой проект и похожие работы в поиске без входа. Меньший номер означает более высокое место.",
              "Build one list for your project and similar work. Check positions in signed-out search. A smaller number means a higher position.",
            )}
          </p>
          <div className="rounded-2xl p-4 bg-white dark:bg-zinc-900 border border-slate-400/30">
            <table className="w-full text-sm text-right">
              <caption className="text-xs font-bold pb-3 text-left">
                {t(
                  "Учебный пример · позиции вымышлены",
                  "Illustration · fictional positions",
                )}
              </caption>
              <thead>
                <tr>
                  <th className="text-left">{t("Запрос", "Search")}</th>
                  <th>{t("Вы", "Yours")}</th>
                  <th>{t("Конкурент", "Competitor")}</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ["dashboard", "10", "1"],
                  ["web app", "3", t("Вне 100", "Outside 100")],
                ].map(([name, a, b]) => (
                  <tr key={name} className="border-t border-slate-400/25">
                    <td className="py-3 text-left">{name}</td>
                    <td>{a}</td>
                    <td>{b}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="text-sm">
              {t(
                "По web app вы впереди. По dashboard стоит повторить замер после правок. Позиция сама по себе не доказывает, что сработала смена тегов.",
                "You lead for web app. Recheck dashboard after editing. A change in position alone cannot tell you what caused it.",
              )}
            </p>
          </div>
          <p className="text-sm">
            {t(
              "Бесплатно можно проверить опубликованные теги одного кейса. Свои фразы и несколько проектов доступны на платных тарифах. Сравнение сохранённых замеров бесплатно.",
              "Check published tags of one project for free. Custom phrases and multiple projects require a paid plan. Compare saved results at no cost.",
            )}
          </p>
          <button
            type="button"
            className={button}
            onClick={async () => {
              const ok = await copyText(share);
              showLink(!ok);
              tell(
                ok
                  ? t(
                      "Ссылка без ваших фраз скопирована.",
                      "Public link copied without your phrases.",
                    )
                  : t("Скопируйте ссылку вручную.", "Copy the link manually."),
              );
            }}
          >
            {t("Скопировать ссылку на пример", "Copy public example link")}
          </button>
          {fallback && <p className="break-all select-all text-sm">{share}</p>}
        </div>
        <div className="min-w-0 rounded-3xl bg-white dark:bg-zinc-900 border border-slate-400/30 shadow-sm p-5 sm:p-7 space-y-4 text-sm">
          <label className="block font-bold text-lg" htmlFor="br-phrases">
            {t("Вставьте фразы из Excel", "Paste phrases from Excel")}
          </label>
          <p id="br-format">
            {t(
              "По одной в строке или через запятую. До 500 фраз по 120 символов. Повторы объединим.",
              "One per line or comma-separated. Up to 500 phrases of 120 characters each. Duplicates are merged.",
            )}
          </p>
          <textarea
            disabled={typeof window === "undefined"}
            spellCheck={false}
            autoComplete="off"
            rows={4}
            id="br-phrases"
            aria-describedby="br-format"
            placeholder={"dashboard\nweb app\nanalytics"}
            className="ym-disable-keys ym-hide-content block w-full rounded-xl border border-slate-400/60 bg-transparent p-3 text-base"
            value={input}
            onChange={(e) => {
              edit(e.target.value);
              if (!e.target.value) example(false);
              tell("");
            }}
          />
          <div className="flex flex-wrap gap-3 justify-between items-center">
            {!input ? (
              <button
                className="underline min-h-11"
                type="button"
                onClick={() => {
                  edit(sample);
                  example(true);
                  tell("");
                }}
              >
                {t("Пример из 30 фраз", "Try 30 sample phrases")}
              </button>
            ) : (
              <button
                className="underline min-h-11"
                type="button"
                onClick={() => {
                  edit("");
                  example(false);
                  tell("");
                }}
              >
                {t("Очистить поле", "Clear input")}
              </button>
            )}
            <label>
              {t("Всего проектов", "Total projects")}{" "}
              <select
                value={projects}
                onChange={(e) => count(Number(e.target.value))}
                className="min-h-11 px-2 border rounded-lg bg-white dark:bg-zinc-900"
              >
                {Array.from({ length: 10 }, (_, i) => (
                  <option key={i}>{i + 1}</option>
                ))}
              </select>
            </label>
          </div>
          {input && !valid && (
            <p
              role="alert"
              className="ym-hide-content break-words text-red-700 dark:text-red-300"
            >
              {bad
                ? t(
                    "Уберите ссылку, лишние символы или сократите фразу",
                    "Remove links, special characters or shorten the phrase",
                  ) +
                  " — " +
                  bad.slice(0, 125)
                : phrases.length > 500
                  ? t("Оставьте до 500 фраз.", "Keep up to 500 phrases.")
                  : t("Введите поисковую фразу.", "Enter a search phrase.")}
            </p>
          )}
          {valid && (
            <details className="ym-hide-content">
              <summary className="cursor-pointer">
                {t("Проверить список", "Review list")} · {phrases.length} ·{" "}
                {t("повторов", "duplicates")} {duplicates}
              </summary>
              <p className="mt-2 whitespace-pre-wrap break-words max-h-40 overflow-auto select-all">
                {lines}
              </p>
            </details>
          )}
          <div
            className="bg-blue-50 text-blue-950 dark:bg-blue-950 dark:text-blue-100 p-4 rounded-xl space-y-2"
            aria-live="polite"
          >
            {valid ? (
              <>
                <strong className="text-lg">
                  {phrases.length} × {projects} = {cost}{" "}
                  {t("проверок за замер", "credits per round")}
                </strong>
                <p>
                  {t("За два замера", "Two rounds")} — {cost * 2}.{" "}
                  {t(
                    "Одна проверка за фразу для каждого проекта.",
                    "One credit per phrase per project.",
                  )}
                </p>
              </>
            ) : (
              <p>
                {t(
                  "Введите список для расчёта. Ничего не спишется.",
                  "Enter a list for an estimate. No credits will be used.",
                )}
              </p>
            )}
            <p>
              {projects <= 3
                ? "Daily Fresh · 390 ₽ · 1 500"
                : "Pro Stream · 890 ₽ · 6 000"}{" "}
              {t("проверок на 30 дней", "credits for 30 days")} ·{" "}
              {t("до", "up to")} {projects <= 3 ? 3 : 10}{" "}
              {t("проектов", "projects")}
            </p>
            {valid && cost * 2 > (projects <= 3 ? 1500 : 6000) && (
              <strong>
                {t(
                  "На второй замер понадобится пополнение или меньший список.",
                  "A second round requires more credits or fewer phrases.",
                )}
              </strong>
            )}
          </div>
          <p>
            {t(
              "Расчёт только по вашему списку. При импорте каждого проекта выберите «Только мои фразы» и подтвердите итог отдельно. Расписание расходует проверки дополнительно.",
              "Estimate for your list only. Select “My phrases only” and confirm each project separately. Scheduled scans use extra credits.",
            )}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              className={primary}
              type="button"
              disabled={!valid || ready}
              onClick={() => save(Date.now())}
            >
              {t("Сохранить в этой вкладке", "Save in this tab")}
            </button>
            <button
              type="button"
              className={button}
              disabled={!valid}
              onClick={() =>
                tell(
                  downloadText(lines, "beranked.txt")
                    ? t("Скачивание запрошено.", "Download requested.")
                    : t(
                        "Скопируйте список вручную.",
                        "Copy the list manually.",
                      ),
                )
              }
            >
              TXT
            </button>
            {saved && (
              <button
                type="button"
                className={button}
                onClick={() => {
                  if (storeList(undefined, owner)) {
                    setSaved(undefined);
                    tell(
                      t(
                        "Черновик удалён. Поле можно очистить отдельно.",
                        "Draft deleted. Clear the input separately.",
                      ),
                    );
                  }
                }}
              >
                {t("Удалить черновик", "Delete draft")}
              </button>
            )}
          </div>
          <p role="status">
            {status ||
              (ready
                ? owner
                  ? t(
                      "Список готов. Вернитесь в кабинет и выберите проект.",
                      "List ready. Return to the dashboard and choose a project.",
                    )
                  : t(
                      "Сохранено. Войдите в этой вкладке. При добавлении кейса укажите ссылку и примените список.",
                      "Saved. Sign in here, enter a project link and apply your list.",
                    )
                : t(
                    "Список хранится только в этой вкладке до 24 часов. Для другого устройства скачайте TXT.",
                    "Saved lists stay in this tab for up to 24 hours. Download TXT for other devices.",
                  ))}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={button}
              onClick={() => leave(false)}
            >
              {owner
                ? t("Вернуться в кабинет", "Return to dashboard")
                : t(
                    "Проверить теги кейса бесплатно",
                    "Check project tags for free",
                  )}
            </button>
            <button
              type="button"
              className={ready ? primary : button}
              onClick={() => leave(true)}
            >
              {t("Сравнить тарифы", "Compare plans")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
