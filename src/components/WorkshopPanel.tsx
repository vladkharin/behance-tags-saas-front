import { PublicationCopy, PublicationExample } from "./PublicationCopy";
import { useEffect, useRef, useState } from "react";
import { openWorkshop, WorkshopFailure, type Owner, type Version, type VersionInput, type WorkshopData } from "../api/workshop";
import { copyText } from "../utils/clipboard";
import "../styles/workshop.css";

const labels = {
  title: ["Название", "Title"], description: ["Описание", "Description"],
  cover: ["Проверка обложки", "Cover check"], audit: ["Аудит кейса", "Project audit"],
  competitor: ["Сравнение проектов", "Project comparison"],
};
type Props = Omit<VersionInput, "caseName"> & { en: boolean; owner: Owner; dismissCarry?: () => void };
type Review = VersionInput & { requestId: string };
type Session = ReturnType<typeof openWorkshop>;

function remaining(until: string | null) {
  return until ? Math.max(Date.parse(until) - Date.now(), 0) : 0;
}

function useActive(until: string | null) {
  const [expired, expire] = useState<string | null>(null);
  useEffect(() => {
    if (!until) return;
    let timer: ReturnType<typeof setTimeout>;
    function check() {
      const ms = remaining(until);
      if (!ms) expire(until);
      else timer = setTimeout(check, Math.min(ms, 86_400_000));
    }
    timer = setTimeout(check, Math.min(remaining(until), 86_400_000));
    return () => clearTimeout(timer);
  }, [until]);
  return !!until && until !== expired && remaining(until) > 0;
}

// Highlight the changed span between a common prefix and suffix. Linear
// memory and time even for two 12,000-character reports.
function compareText(left: string, right: string) {
  const a = Array.from(left);
  const b = Array.from(right);
  let start = 0, end = 0;
  const length = Math.min(a.length, b.length);
  while (start < length && a[start] === b[start]) start++;
  while (end < length - start && a[a.length - end - 1] === b[b.length - end - 1]) end++;
  return [a, b].map(text => <>{text.slice(0, start).join("")}
    <mark>{text.slice(start, text.length - end).join("")}</mark>{text.slice(text.length - end).join("")}</>);
}

function VersionComparison({ versions, en }: { versions: Version[]; en: boolean }) {
  const [selected, setSelected] = useState<[string,string]>([versions[1].id, versions[0].id]);
  const first = versions.find(v => v.id === selected[0]) ?? versions[1];
  const second = versions.find(v => v.id === selected[1] && v !== first) ?? versions.find(v => v !== first)!;
  const pair = [first, second];
  const same = first.content === second.content;
  const text = compareText(first.content, second.content);
  return <details className="ws-comparison">
    <summary>{en ? "Compare versions" : "Сравнить версии"}</summary>
    <p>{same ? en ? "The texts are identical." : "Тексты совпадают." : en
      ? "Highlight runs from the first to the last change." : "Выделен фрагмент от первого до последнего изменения."}</p>
    <div className="ws-pair">
      {pair.map((version, side) => <div key={side}>
        <label>{(en ? "Version " : "Версия ") + (side + 1)}
          <select value={version.id} onChange={event => setSelected(side
            ? [first.id, event.target.value] : [event.target.value, second.id])}>
            {versions.map((v, i) => <option key={v.id} value={v.id} disabled={v === pair[1 - side]}>
              №{versions.length - i} · {labels[v.tool][en ? 1 : 0]} · {new Date(v.createdAt).toLocaleString(en ? "en-GB" : "ru-RU")}
            </option>)}
          </select>
        </label>
        <pre tabIndex={0}>{text[side]}</pre>
      </div>)}
    </div>
  </details>;
}

export default function WorkshopPanel({ en, owner, tool, content: source, dismissCarry }: Props) {
  const session = useRef<Session | null>(null);
  const [data, setData] = useState<WorkshopData | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [edit, setEdit] = useState<{ source: string; text: string } | null>(null);
  const content = edit?.source === source ? edit.text : source;
  const [name, setName] = useState("");
  const [review, setReview] = useState<Review | null>(null);
  const previewRef = useRef<HTMLPreElement>(null);
  useEffect(() => {
    if (review) previewRef.current?.focus();
  }, [review]);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [manual, setManual] = useState<string | null>(null);
  const active = useActive(data?.activeUntil ?? null);
  const index = en ? 1 : 0;
  const format = (iso: string) => new Date(iso).toLocaleString(en ? "en-GB" : "ru-RU");
  const caseName = name.trim();
  const length = Array.from(content).length;
  const names = [...new Set(data?.versions.map(v => v.caseName))];
  const changed = review && (review.content !== content || review.tool !== tool);
  const blocked = !active || !data || data.versions.length >= 100;
  const valid = !blocked && !!caseName && caseName.length <= 80 && !!content.trim() && length <= 12000;

  useEffect(() => () => { session.current?.close(); session.current = null; }, []);

  function clearFeedback() {
    setStatus(""); setError(""); setManual(null);
  }
  function close() {
    session.current?.close();
    session.current = null;
    setBusy(false); setEdit(null); setData(null); setName(""); setReview(null); setDeleting(null); clearFeedback();
  }
  function lost() {
    close();
    setError(en ? "Check your account and reopen the workshop." : "Проверьте аккаунт и заново откройте мастерскую.");
  }
  async function perform(client: Session, action: () => Promise<void>) {
    if (!client.current()) return lost();
    if (busy) return;
    clearFeedback();
    setBusy(true);
    try {
      await action();
    } catch (reason) {
      if (session.current !== client) return;
      const code = reason instanceof WorkshopFailure ? reason.status : 0;
      if (code === 401 || !client.current()) return lost();
      if (code === 403) {
        setData(old => old && { ...old, activeUntil: null });
        setReview(null);
        setError(en ? "Saving is unavailable. Refresh to check access." : "Сохранение недоступно. Обновите список для проверки доступа.");
      } else if (code === 404 || code === 409) {
        setError(en ? "The collection changed or reached its limit. Refresh the list." : "Список изменился или заполнен. Обновите его.");
      } else if (code === 400) {
        setError(en ? "Check the case name and text before retrying." : "Проверьте название кейса и текст перед повторной отправкой.");
      } else {
        setError(en ? "No confirmation from the server. Retry or refresh the list. Your local result is unchanged."
          : "Сервер не подтвердил операцию. Повторите её или обновите список. Локальный результат не изменился.");
      }
    } finally {
      if (session.current === client) setBusy(false);
    }
  }
  function load() {
    if (busy) return;
    session.current?.close();
    const client = openWorkshop(owner);
    session.current = client;
    setDeleting(null);
    void perform(client, async () => {
      const fresh = await client.load();
      if (session.current !== client) return;
      setData(fresh);
      setReview(null);
    });
  }
  function preview() {
    if (!valid || busy) return;
    if (!session.current?.current()) return lost();
    clearFeedback();
    if (!crypto.randomUUID) {
      setError(en ? "Use a secure browser connection to save." : "Для сохранения откройте страницу по защищённому соединению.");
      return;
    }
    setDeleting(null);
    setReview({ caseName, tool, content, requestId: crypto.randomUUID() });
  }
  function save() {
    const client = session.current;
    if (!client || !review || changed || !valid || !data || !remaining(data.activeUntil)) return;
    void perform(client, async () => {
      const version = await client.save(review);
      if (session.current !== client) return;
      setData({ ...data, versions: [version, ...data.versions.filter(v => v.id !== version.id)] });
      setReview(null);
      dismissCarry?.();
      setStatus(en ? "Version saved to “" + version.caseName + "”." : "Версия сохранена в кейсе «" + version.caseName + "».");
    });
  }
  function remove(version: Version) {
    const client = session.current;
    if (!client || deleting !== version.id || !data) return;
    void perform(client, async () => {
      await client.remove(version.id);
      if (session.current !== client) return;
      setData({ ...data, versions: data.versions.filter(v => v.id !== version.id) });
      setDeleting(null);
      setStatus(en ? "Version deleted." : "Версия удалена.");
    });
  }
  async function copy(version: Version) {
    const client = session.current;
    if (!client?.current()) return lost();
    clearFeedback();
    const done = await copyText(version.content);
    if (session.current !== client || !client.current()) return;
    if (done) setStatus(en ? "Text copied." : "Текст скопирован.");
    else setManual(version.id);
  }

  return <section className="tg-card workshop ym-hide-content ym-disable-clickmap" aria-labelledby="ws-title" aria-busy={busy}>
    <div className="ws-line">
      <div>
        <h2 id="ws-title">{en ? "Workshop" : "Мастерская"}</h2>
        <p>{en ? "Save a title and description under the same case name to check and export them together. All five tools are free."
          : "Сохраните название и описание под одним именем кейса, чтобы проверить и скачать их вместе. Все пять помощников бесплатны."}</p>
        <a href="/plans#workshop" target="_blank" rel="noopener noreferrer">
          {en ? "Workshop pricing · 30 days ↗" : "Стоимость Мастерской · 30 суток ↗"}
        </a>
      </div>
      <div className="ws-buttons">
        <button type="button" className={data ? "" : "ws-primary"} disabled={busy} onClick={load}>
          {busy ? en ? "Please wait…" : "Подождите…" : data ? en ? "Refresh" : "Обновить"
            : content ? en ? "Review & save" : "Проверить и сохранить" : en ? "My versions" : "Мои версии"}
        </button>
        {data && <button type="button" disabled={busy} onClick={close}>{en ? "Close" : "Закрыть"}</button>}
      </div>
    </div>
    {dismissCarry && <div className="ws-account">
      <b>{en ? "Text from before sign-in" : "Текст до входа"} · {owner.email}</b>
      <p>{en ? "Review this copy before saving. It stays in this tab until you leave the page or reload. Changes to the tool above do not change this copy."
        : "Проверьте эту копию перед сохранением. Она останется во вкладке до ухода со страницы или перезагрузки. Правки в помощнике выше её не меняют."}</p>
      <pre tabIndex={0}>{source}</pre>
      <button type="button" disabled={busy} onClick={() => {setReview(null); setEdit(null); setName(""); clearFeedback(); dismissCarry();}}>
        {en ? "Discard transferred copy" : "Убрать перенесённую копию"}
      </button>
    </div>}
    {!source && !active && !data?.versions.length && <PublicationExample en={en}/>}
    {error && <p role="alert">{error}</p>}
    {status && <p role="status">{status}</p>}
    {data && <>
      <div className="ws-account">
        <b>{owner.email}</b>
        <p>{active && data.activeUntil
          ? (en ? "Saving available until " : "Можно сохранять до ") + format(data.activeUntil)
          : en ? "Saving is inactive. You can still read, copy and delete your versions."
            : "Сохранение недоступно. Вы можете читать, копировать и удалять свои версии."}</p>
        <p>{en ? "Text stays on the server until you delete the version or your account. Images stay on this device."
          : "Текст хранится на сервере до удаления версии или аккаунта. Изображения остаются на устройстве."}</p>
      </div>
      {!active && !!source && <p>{en
        ? "Already paid? Refresh here. To activate saving, check the price and account in the new tab, then return here. Do not pay again if you were charged."
        : "Если уже оплатили, нажмите «Обновить». Чтобы подключить сохранение, проверьте цену и аккаунт в новой вкладке, затем вернитесь сюда. Если деньги списались, повторно не платите."}</p>}
      {active && (data.versions.length >= 100
        ? <p>{en ? "100 versions saved. Delete one to free up space." : "Сохранено 100 версий. Удалите ненужную версию, чтобы освободить место."}</p>
        : !source.trim()
          ? <p>{en ? "Complete your own project above to save a current result. Examples stay local."
            : "Подготовьте свой результат выше. Учебные примеры остаются во вкладке."}</p>
          : Array.from(source).length > 12000
            ? <p role="alert">{en ? "Over 12,000 characters. Shorten the result above or copy it locally."
              : "Больше 12 000 символов. Сократите результат выше или скопируйте его локально."}</p>
            : <div className="ws-editor">
              <h3>{labels[tool][index]}</h3>
              <label htmlFor="ws-name">{en ? "Case name" : "Название кейса"}</label>
              <input id="ws-name" className="ym-disable-keys" autoComplete="off" maxLength={80}
                list="ws-names" placeholder={en ? "New or existing case" : "Новый или существующий кейс"}
                disabled={busy || !!review} value={name} onChange={event => { setName(event.target.value); clearFeedback(); }}/>
              <datalist id="ws-names">{names.map(n => <option key={n} value={n}/>)}</datalist>
              {!review && <>
                <label htmlFor="ws-text">{en ? "Version text" : "Текст версии"}</label>
                <textarea className="ym-disable-keys" id="ws-text" rows={4} disabled={busy}
                  value={content} onChange={event => { setEdit({ source, text: event.target.value }); clearFeedback(); }}/>
                <p>{en ? "Editing this copy does not change the original result." : "Редактирование этой копии не меняет исходный результат."} {length}/12 000</p>
                {!content.trim() && <p role="alert">{en ? "Enter the version text." : "Введите текст версии."}</p>}
                {length > 12000 && <p role="alert">{en ? "Shorten the version to 12,000 characters." : "Сократите текст до 12 000 символов."}</p>}
                {content !== source && <button type="button" disabled={busy} onClick={() => { setEdit(null); clearFeedback(); }}>
                  {en ? "Restore tool result" : "Вернуть результат помощника"}
                </button>}
              </>}
              {!review ? <button type="button" className="ws-primary" disabled={busy || !valid} onClick={preview}>
                {en ? "Preview version" : "Предпросмотр версии"}</button> : <>
                <p><b>{owner.email}</b> · <b>{review.caseName}</b></p>
                <pre ref={previewRef} tabIndex={0}>{review.content}</pre>
                {changed ? <p role="alert">{en ? "The result changed. Go back and preview again." : "Результат изменился. Вернитесь и повторите предпросмотр."}</p>
                  : <p>{en ? "Send this case name and the text above to the BeRanked server as a new version?"
                    : "Отправить название кейса и показанный текст на сервер BeRanked как новую версию?"}</p>}
                <div className="ws-buttons">
                  <button type="button" className="ws-primary" onClick={save} disabled={busy || !!changed || !valid}>
                    {en ? "Confirm and save to server" : "Подтвердить и сохранить на сервере"}</button>
                  <button type="button" disabled={busy} onClick={() => { setReview(null); clearFeedback(); }}>
                    {en ? "Back" : "Назад"}</button>
                </div>
              </>}
            </div>)}
      <h3>{en ? "Saved versions" : "Сохранённые версии"} · {data.versions.length}/100</h3>
      {!names.length && <p>{en ? "No saved versions yet." : "Пока нет сохранённых версий."}</p>}
      {names.map(n => {
        const versions = data.versions.filter(v => v.caseName === n);
        return <div key={n} className="ws-case">
        <h4>{n}</h4>
        <PublicationCopy versions={versions} en={en} verify={() => {
          if (session.current?.current()) return true;
          lost();
          return false;
        }}/>
        {versions.length > 1 && <VersionComparison versions={versions} en={en}/>}
        {versions.map(v => <details key={v.id}>
          <summary>{labels[v.tool][index]} · {format(v.createdAt)}</summary>
          <pre tabIndex={0}>{v.content}</pre>
          {manual === v.id && <textarea readOnly rows={4} className="ym-disable-keys"
            aria-label={en ? "Copy manually" : "Скопируйте вручную"} value={v.content}
            onFocus={event => event.currentTarget.select()}/>}
          {deleting === v.id ? <>
            <p>{en ? "Permanently delete this version?" : "Удалить эту версию без возможности восстановления?"} <b>{owner.email} · {n}</b></p>
            <div className="ws-buttons">
              <button type="button" className="ws-danger" disabled={busy} onClick={() => remove(v)}>
                {en ? "Confirm deletion" : "Подтвердить удаление"}</button>
              <button type="button" disabled={busy} onClick={() => setDeleting(null)}>{en ? "Cancel" : "Отмена"}</button>
            </div>
          </> : <div className="ws-buttons">
            <button type="button" disabled={busy} onClick={() => void copy(v)}>{en ? "Copy version" : "Скопировать версию"}</button>
            <button type="button" className="ws-danger" disabled={busy}
              onClick={() => { clearFeedback(); setReview(null); setDeleting(v.id); }}>
              {en ? "Delete version" : "Удалить версию"}</button>
          </div>}
        </details>)}
      </div>; })}
    </>}
  </section>;
}
