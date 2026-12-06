import { useCallback, useEffect, useState } from "react";
import api from "../../api/axios";
interface Funnel {
  traffic: { source: string; sessions: number }[];
  since: string;
  trackingSince: string | null;
  stages: { name: string; users: number; conversion: number | null }[];
  paidUsers: number;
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
export function AdminFunnelTab() {
  const [funnel, setFunnel] = useState<Funnel | null>(null);
  const [operations, setOperations] = useState<Operations | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const results = await Promise.allSettled([
      api.get<Funnel>("/admin/funnel"),
      api.get<Operations>("/admin/operations"),
    ]);
    if (results[0].status === "fulfilled") setFunnel(results[0].value.data);
    if (results[1].status === "fulfilled") setOperations(results[1].value.data);
    if (results.some((r) => r.status === "rejected"))
      setError(
        "Часть данных недоступна. Повторите обновление; предыдущие значения могут устареть.",
      );
    setLoading(false);
  }, []);
  useEffect(() => {
    // Fetch on tab entry; the same callback also supports explicit refresh.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);
  return (
    <section className="space-y-6 text-zinc-900 dark:text-white">
      <div className="flex flex-wrap justify-between gap-4">
        <h1 className="text-2xl font-bold">Воронка и состояние сервиса</h1>
        <button
          type="button"
          disabled={loading}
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
      <p className="text-sm text-zinc-500">
        Новые аккаунты за последние 30 дней. Каждый следующий этап требует
        предыдущего. Администраторы и технические проверки исключены. Оплаты
        считаются отдельно: оплатить можно до первого отчёта.
      </p>
      {funnel && (
        <>
          <div className="rounded-2xl border border-zinc-300 dark:border-zinc-700 p-5">
            <h2 className="font-bold">
              Входы на публичные страницы за 30 дней
            </h2>
            <p className="text-sm text-zinc-500">
              Сессии браузера, без авторизованных посетителей. Это отдельная
              метрика, а не процент от регистраций; блокировщики и боты могут
              влиять на данные.
            </p>
            <ul>
              {funnel.traffic.length ? (
                funnel.traffic.map((item) => (
                  <li key={item.source}>
                    {(
                      {
                        direct: "Прямой / источник не передан",
                        google: "Google",
                        yandex: "Яндекс",
                        referral: "Другие сайты",
                      } as Record<string, string>
                    )[item.source] || item.source}
                    : {item.sessions}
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
                    <td className="p-4">{labels[stage.name] || stage.name}</td>
                    <td className="p-4">{stage.users}</td>
                    <td className="p-4">
                      {stage.conversion === null ? "—" : `${stage.conversion}%`}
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
