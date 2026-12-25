import { PlacementPanel } from "./PlacementPanel";
import { EntryPanel, type EntryCounts } from "./EntryPanel";
import { getNetworkMessage } from "../../utils/networkError";
import { sourceLabel } from "./funnelSources";
import {
  TrafficQualityPanel,
  TagGeneratorPanel,
  CaseToolsPanel,
  type CaseToolReport,
  type TrafficQuality,
  type TagGeneratorReport,
} from "./TrafficPanels";
import { AcquisitionFunnel, type AcquisitionReport } from "./AcquisitionFunnel";
import { CtaInteractions, type InteractionReport } from "./CtaInteractions";
import {
  analyticsInternal,
  setAnalyticsInternal,
} from "../../services/acquisition";
import { useCallback, useEffect, useRef, useState } from "react";
import api from "../../api/axios";
interface Funnel {
  placements?: Record<string, string>;
  traffic: { source: string; sessions: number }[];
  since: string;
  trackingSince: string | null;
  stages: { name: string; users: number; conversion: number | null }[];
  paidUsers: number;
  entries?: EntryCounts[];
  acquisition?: AcquisitionReport;
  interactions?: InteractionReport;
  trafficQuality?: TrafficQuality;
  tagGenerator?: TagGeneratorReport;
  caseTools?: CaseToolReport[];
}
interface Operations {
  status: string;
  services: { database: string; scanner: string };
  mail: {
    accepted24h: number;
    failed24h: number;
    lastAttempt: { name: string; source: string; createdAt: string } | null;
  };
  scanner: {
    technicalFailures24h: number;
    failedProjects24h: number;
    stuckProjects: number;
    staleAfterMinutes: number;
  };
}
const labels: Record<string, string> = {
  REGISTERED: "Создали аккаунт",
  EMAIL_VERIFIED: "Подтвердили почту",
  PROJECT_ADDED: "Добавили проект",
  SCAN_COMPLETED: "Получили результат сканирования",
  REPORT_VIEWED: "Открыли готовый отчёт",
};
function currentToken(): string | null {
  try {
    return localStorage.getItem("token");
  } catch {
    return null;
  }
}
export function AdminFunnelTab() {
  const [funnel, setFunnel] = useState<Funnel | null>(null);
  const [operations, setOperations] = useState<Operations | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const generation = useRef(0);
  const [excluded, setExcluded] = useState(analyticsInternal);
  const [preferenceBusy, setPreferenceBusy] = useState(false);
  const [preferenceMessage, setPreferenceMessage] = useState("");
  const [failedPreference, setFailedPreference] = useState<boolean | null>(
    null,
  );
  const load = useCallback(async () => {
    const request = ++generation.current;
    const token = currentToken();
    setLoading(true);
    setError("");
    const results = await Promise.allSettled([
      api.get<Funnel>("/admin/funnel"),
      api.get<Operations>("/admin/operations"),
    ]);
    if (request !== generation.current) return;
    setLoading(false);
    if (token !== currentToken()) return;
    if (results[0].status === "fulfilled") setFunnel(results[0].value.data);
    if (results[1].status === "fulfilled") setOperations(results[1].value.data);
    const failure = results.find(result => result.status === "rejected");
    if (failure) {
      const reason = getNetworkMessage(failure.reason, "ru") ?? "Часть данных недоступна.";
      setError(`${reason} Повторите обновление. Предыдущие значения могут устареть.`);
    }
  }, []);
  const invalidate = useCallback(() => {
    ++generation.current;
  }, []);
  const changePreference = async (value: boolean) => {
    setPreferenceBusy(true);
    setFailedPreference(null);
    setExcluded(value);
    try {
      await setAnalyticsInternal(value);
      setPreferenceMessage(
        value
          ? "Этот браузер исключён. Настройка сохранена в браузере."
          : "Локальное исключение снято. Прошлые итоги не меняются.",
      );
      await load();
    } catch {
      setFailedPreference(value);
      setPreferenceMessage(
        value
          ? "Локальное исключение включено, но настройка сохранена не полностью. Повторите сохранение настройки в браузере."
          : "Измерение включено только в текущей вкладке: настройку не удалось сохранить в браузере. Остальные вкладки могут оставаться исключёнными.",
      );
    } finally {
      setPreferenceBusy(false);
    }
  };
  useEffect(() => {
    const syncPreference = () => setExcluded(analyticsInternal());
    window.addEventListener("storage", syncPreference);
    return () => window.removeEventListener("storage", syncPreference);
  }, []);
  useEffect(() => {
    // Fetch on tab entry; the same callback also supports explicit refresh.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
    return invalidate;
  }, [load, invalidate]);
  return (
    <section className="space-y-6 text-zinc-900 dark:text-white">
      <div className="flex flex-wrap justify-between gap-4">
        <h1 className="text-2xl font-bold">Воронка и состояние сервиса</h1>
        <button
          type="button"
          disabled={loading || preferenceBusy}
          onClick={() => void load()}
          className="rounded-xl bg-blue-600 px-4 py-2 text-white disabled:opacity-50"
        >
          {loading ? "Обновление…" : "Обновить данные"}
        </button>
      </div>
      {error && (
        <p role="alert" className="text-red-500">
          {error}
        </p>
      )}
      <div className="rounded-2xl border border-zinc-300 dark:border-zinc-700 p-4 text-sm space-y-2">
        <h2 className="font-semibold">Внутренние проверки этого браузера</h2>
        <p>
          {excluded
            ? "Локальное исключение этого браузера включено."
            : "Посещения этого браузера могут учитываться. Исключите его перед внутренней проверкой сайта."}
        </p>
        <button
          type="button"
          disabled={preferenceBusy}
          onClick={() => void changePreference(!excluded)}
          className="rounded-xl bg-zinc-200 dark:bg-zinc-800 px-3 py-2 disabled:opacity-50"
        >
          {preferenceBusy
            ? "Сохранение…"
            : excluded
              ? "Включить для будущих посещений"
              : "Исключить этот браузер"}
        </button>
        {failedPreference !== null && (
          <button
            type="button"
            disabled={preferenceBusy}
            onClick={() => void changePreference(failedPreference)}
            className="ml-2 underline"
          >
            {failedPreference
              ? "Повторить сохранение исключения"
              : "Повторить сохранение настройки"}
          </button>
        )}
        {preferenceMessage && <p role="status">{preferenceMessage}</p>}
      </div>
      <p className="rounded-xl bg-amber-500/10 p-4 text-sm">
        Переходы и действия по идентификаторам браузеров здесь относятся к старой версии сайта.
        Для новых просмотров и источников откройте <a className="underline" href="/admin?tab=visits">«Посещения»</a>.
        Новые входы не связываются с регистрациями.
      </p>
      {funnel?.trafficQuality && (
        <TrafficQualityPanel counts={funnel.trafficQuality} />
      )}
      {funnel?.tagGenerator && (
        <TagGeneratorPanel report={funnel.tagGenerator} />
      )}
      {funnel?.caseTools && <CaseToolsPanel reports={funnel.caseTools} />}
      {funnel?.entries && funnel.placements && (
        <PlacementPanel labels={funnel.placements} entries={funnel.entries} groups={funnel.acquisition?.groups} />
      )}
      {funnel?.entries && <EntryPanel rows={funnel.entries} />}
      {funnel && <AcquisitionFunnel report={funnel.acquisition} />}
      {funnel && <CtaInteractions report={funnel.interactions} />}
      <details className="space-y-4">
        <summary className="cursor-pointer font-semibold">
          Регистрации и отдельная разбивка посещений по источникам
        </summary>
        <p className="text-sm text-zinc-500">
          Новые аккаунты за последние 30 дней. Каждый следующий этап требует
          предыдущего. Известные администраторы и отмеченные внутренние проверки
          исключены. Оплаты считаются отдельно: оплатить можно до первого
          отчёта.
        </p>
        {funnel && (
          <>
            <div className="rounded-2xl border border-zinc-300 dark:border-zinc-700 p-5">
              <h2 className="font-bold">
                Отдельный срез идентификаторов посещений
              </h2>
              <p className="text-sm text-zinc-500">
                {funnel.trafficQuality
                  ? "Уникальные идентификаторы браузеров по источникам за 30 дней после фильтрации. Учитываются и повторные посетители."
                  : "Старые события используют идентификаторы разной длительности. Этот срез нельзя сопоставлять со сквозной воронкой."}
              </p>
              <ul>
                {funnel.traffic.length ? (
                  funnel.traffic.map((item) => (
                    <li key={item.source}>
                      {sourceLabel(item.source)} · {item.sessions}
                    </li>
                  ))
                ) : (
                  <li>Пока нет данных</li>
                )}
              </ul>
            </div>
            <p className="text-sm">
              Сбор событий:{" "}
              {funnel.trackingSince
                ? new Date(funnel.trackingSince).toLocaleString("ru-RU")
                : "ещё нет событий"}
              . Исторические просмотры не восстановлены.
            </p>
            <div className="overflow-x-auto rounded-2xl border border-zinc-300 dark:border-zinc-700">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr>
                    <th className="p-4">Этап</th>
                    <th className="p-4">Пользователи</th>
                    <th className="p-4">От регистраций</th>
                  </tr>
                </thead>
                <tbody>
                  {funnel.stages.map((stage) => (
                    <tr
                      key={stage.name}
                      className="border-t border-zinc-200 dark:border-zinc-800"
                    >
                      <td className="p-4">
                        {labels[stage.name] || stage.name}
                      </td>
                      <td className="p-4">{stage.users}</td>
                      <td className="p-4">
                        {stage.conversion === null
                          ? "—"
                          : `${stage.conversion}%`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p>
              Пользователи этой группы с успешной оплатой:{" "}
              <strong>{funnel.paidUsers}</strong>.
            </p>
          </>
        )}
      </details>
      {operations && (
        <div className="grid gap-4 md:grid-cols-3">
          <article className="rounded-2xl border border-zinc-300 dark:border-zinc-700 p-5">
            <h2 className="font-bold">Доступность</h2>
            <p>
              База:{" "}
              {operations.services.database === "up" ? "работает" : "сбой"}
            </p>
            <p>
              Очередь и обработчик:{" "}
              {operations.services.scanner === "up" ? "работают" : "сбой"}
            </p>
          </article>
          <article className="rounded-2xl border border-zinc-300 dark:border-zinc-700 p-5">
            <h2 className="font-bold">Проверки проектов</h2>
            <p>
              Технических сбоев за сутки:{" "}
              {operations.scanner.technicalFailures24h}
            </p>
            <p>
              Проектов с ошибкой за сутки:{" "}
              {operations.scanner.failedProjects24h}
            </p>
            <p>
              Ожидание более {operations.scanner.staleAfterMinutes} минут:{" "}
              {operations.scanner.stuckProjects}
            </p>
            <p className="mt-2 text-xs text-zinc-500">
              Отсутствие новых задач само по себе не считается сбоем.
            </p>
          </article>
          <article className="rounded-2xl border border-zinc-300 dark:border-zinc-700 p-5">
            <h2 className="font-bold">Письма за сутки</h2>
            <p>Принято провайдером: {operations.mail.accepted24h}</p>
            <p>Не удалось отправить: {operations.mail.failed24h}</p>
            <p className="mt-2 text-xs text-zinc-500">
              Принятие провайдером не подтверждает попадание во входящие.{" "}
              {operations.mail.lastAttempt &&
                `Последняя попытка: ${operations.mail.lastAttempt.source}, ${new Date(operations.mail.lastAttempt.createdAt).toLocaleString("ru-RU")}.`}
            </p>
          </article>
        </div>
      )}
    </section>
  );
}
