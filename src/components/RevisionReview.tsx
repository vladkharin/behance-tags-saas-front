import { recordCaseToolAction, type CaseToolMode } from "../services/acquisition";
import { useEffect, useMemo, useState } from "react";
import type { Version } from "../api/workshop";
import { copyText } from "../utils/clipboard";
import { downloadDescription } from "../utils/descriptionSession";
import { revisionDiff, revisionLabels as labels } from "../utils/revisionDiff";

type ReviewProps = {
  en: boolean;
  before: string;
  after: string;
  verify?: () => boolean;
  sample?: boolean;
  headings?: string[];
};

function Review({ en, before, after, verify, sample, headings }: ReviewProps) {
  const { rows, coarse } = useMemo(() => revisionDiff(before, after), [before, after]);
  // Server history is private. Only the public trial uses the guest funnel.
  const mode = verify ? undefined : sample ? "example" : "custom";
  useEffect(() => {
    if (mode && before !== after) void recordCaseToolAction(window.location.pathname, "revision_compare", mode);
  }, [before, after, mode]);
  const titles = headings ?? (en ? ["Before", "After"] : ["Было", "Стало"]);
  const text = mode === "custom" ? after : (sample ? (en ? "Sample\n\n" : "Учебный пример\n\n") : "") +
    titles[0] + "\n" + before + "\n\n" + titles[1] + "\n" + after;
  return <div className="ws-report">
    <p role="status">{before === after ? en ? "The texts are identical." : "Тексты совпадают." : coarse
      ? en ? "Long comparison. The highlight spans the first to last change." : "Длинный текст. Выделен фрагмент от первой до последней правки."
      : en ? "Edits highlighted, including changes to spacing." : "Подсвечены правки, включая изменения пробелов."}</p>
    <div className="ws-pair">
      {rows.map((row, i) => <div key={i}>
        <strong>{titles[i]}</strong>
        <pre tabIndex={0} aria-label={titles[i]}>{row.map((part, k) =>
          part.changed ? <mark key={k}>{part.text}</mark> : part.text)}</pre>
      </div>)}
    </div>
    {before !== after && <Export mode={mode} key={text} text={text} en={en} verify={verify}/>}
  </div>;
}

function Export({ en, text, verify, mode }: Pick<ReviewProps,"en"|"verify"> & { text:string; mode?:CaseToolMode }) {
  const single = mode === "custom";
  const [notice,setNotice] = useState<"copy"|"download"|"manual"|null>(null);
  async function copy() {
    if (verify && !verify()) return;
    const ok = await copyText(text);
    if (ok && mode) void recordCaseToolAction(window.location.pathname, "revision_copy", mode);
    if (!verify || verify()) setNotice(ok ? "copy" : "manual");
  }
  function download() {
    if (verify && !verify()) return;
    try {
      downloadDescription(text,single ? "behance-revised.txt" : "behance-revisions.txt");
      if (mode) void recordCaseToolAction(window.location.pathname, "revision_download", mode);
      setNotice("download");
    } catch { setNotice("manual"); }
  }
  return <>
    <p>{single ? en ? "Free export includes the revised text. Get both dated drafts together by comparing saved versions in Workshop."
      : "Бесплатно можно забрать исправленный текст. Чтобы получить файл с обеими редакциями и датами, сравните сохранённые версии в Мастерской."
      : en ? "Includes both texts in full. Check for private details before sharing." :
      "В копию войдут оба текста целиком. Перед отправкой проверьте, нет ли в них личных данных."}</p>
    <div className="ws-buttons">
      <button type="button" onClick={copy}>{single ? en ? "Copy revised text" : "Скопировать исправленный текст" : en ? "Copy comparison" : "Скопировать сравнение"}</button>
      <button type="button" onClick={download}>{single ? en ? "Download revised text · TXT" : "Скачать исправленный текст · TXT" : en ? "Download comparison · TXT" : "Скачать сравнение · TXT"}</button>
    </div>
    {notice === "manual" ? <>
      <p role="alert">{en ? "Select and copy the text below." : "Выделите и скопируйте текст ниже."}</p>
      <textarea className="ym-disable-keys" readOnly aria-label={single ? en ? "Revised copy" : "Исправленный текст" : en ? "Comparison" : "Сравнение"}
        rows={6} value={text} onFocus={e => e.currentTarget.select()}/>
    </> : notice && <p role="status">{notice === "copy"
      ? single ? en ? "Revised text copied." : "Исправленный текст скопирован." : en ? "Comparison copied." : "Сравнение скопировано."
      : en ? "Download started. Check the file." : "Скачивание началось. Проверьте файл."}</p>}
  </>;
}

type Access = { en:boolean; verify:()=>boolean };

export function VersionComparison({ versions, en, verify }: Access & {versions:Version[]}) {
  const [selected, setSelected] = useState(() => {
    const latest = versions.find(v => versions.some(w => w !== v && w.tool === v.tool)) ?? versions[0];
    const previous = versions.find(v => v !== latest && v.tool === latest.tool) ?? versions[1];
    return [previous.id, latest.id];
  });
  const [open, setOpen] = useState(false);
  const pair = selected.map(id => versions.find(v => v.id === id));
  const [left, right] = pair;
  const matched = left && right && left.tool === right.tool;
  const sideLabels = matched ? en ? ["Before", "After"] : ["Было", "Стало"]
    : en ? ["Version 1","Version 2"] : ["Версия 1","Версия 2"];
  const name = (v:Version) => labels[v.tool][en ? 1 : 0] + " · " +
    new Date(v.createdAt).toLocaleString(en ? "en-GB" : "ru-RU");
  return <details className="ws-comparison" onToggle={e => setOpen(e.currentTarget.open)}>
    <summary>{en ? "Compare versions" : "Сравнить версии"}</summary>
    <div className="ws-pair">
      {pair.map((v, i) => <label key={i}>{sideLabels[i]}
        <select value={v?.id ?? ""} onChange={event => {
          const id = event.currentTarget.value;
          setSelected(selected.map((old,j) => i === j ? id : old));
        }}>
          {!v && <option value="" disabled>{en ? "Choose again" : "Выберите заново"}</option>}
          {versions.map((w, j) => <option key={w.id} value={w.id} disabled={w === pair[1-i]}>
            №{versions.length-j} · {name(w)}
          </option>)}
        </select>
      </label>)}
    </div>
    {left && right ? <>
      {!matched && <p>{en ? "Different tools. Check that you meant to compare these two results."
        : "Разные помощники. Проверьте, что выбрали нужные результаты."}</p>}
      {matched && Date.parse(left.createdAt) > Date.parse(right.createdAt) && <p>{en
        ? "The newer version comes first." : "Более новая версия стоит первой."}</p>}
      <button type="button" onClick={() => setSelected([right.id,left.id])}>{en ? "Swap versions" : "Поменять местами"}</button>
      {open && <Review en={en} before={left.content} after={right.content} verify={verify}
        headings={[sideLabels[0]+" · "+name(left),sideLabels[1]+" · "+name(right)]}/>}
    </> : <p role="alert">{en ? "One version is no longer available. Choose a replacement."
      : "Одна версия больше недоступна. Выберите другую."}</p>}
  </details>;
}

// Keep trial inputs independent of the tool and the sign-in handoff. Never
// replace a draft when the result above changes or when the user opens a sample.
export function TrialComparison({ en, source }: { en:boolean; source:string }) {
  const [values,setValues] = useState(["",""]);
  const [show,setShow] = useState(false);
  const [sample,setSample] = useState(false);
  const [before,after] = values;
  const long = values.some(text => Array.from(text).length > 12000);
  const valid = !long && !!before.trim() && !!after.trim();
  const names = en ? ["Previous text", "Revised text"] : ["Исходный текст","Текст после правок"];
  function change(index:number, text:string) {
    setValues(values.map((old,i) => index === i ? text : old));
    setShow(false);
  }
  return <details className="ws-trial ym-hide-content ym-disable-clickmap">
    <summary>{en ? "Compare two drafts for free" : "Сравнить две редакции бесплатно"}</summary>
    <div className="ws-editor">
      <p>{en ? "Compare for free and take the revised text. The dated two-version file requires saved drafts in Workshop. These fields stay on this page. Copy your work before leaving, reloading or signing in."
        : "Бесплатно сравните тексты и заберите исправленный вариант. Общий файл с датами доступен из истории Мастерской. Поля останутся только на странице. Скопируйте тексты до перехода, обновления или входа."}</p>
      {!before && !after && !sample && <button type="button" onClick={() => setSample(true)}>
        {en ? "Try the timetable example" : "Показать пример с расписанием"}
      </button>}
      {sample ? <>
        <strong>{en ? "Sample · Which classroom and time changed?" : "Учебный пример · Как изменились кабинет и время?"}</strong>
        <Review en={en} sample headings={en
          ? ["Before · Description · 17 Dec 2026, 14:30", "After · Description · 18 Dec 2026, 09:00"]
          : ["Было · Описание · 17.12.2026, 14:30", "Стало · Описание · 18.12.2026, 09:00"]} before={en ? "Room 204. The next class starts at 14:00." : "Кабинет 204. Следующий урок начнётся в 14:00."}
          after={en ? "Room 312. The next class starts at 15:00." : "Кабинет 312. Следующий урок начнётся в 15:00."}/>
        <button type="button" onClick={() => setSample(false)}>{en ? "Use my texts" : "Перейти к своим текстам"}</button>
      </> : <>
        <div className="ws-pair">
          {values.map((text,i) => <label key={i}>{names[i]}
            <textarea autoComplete="off" className="ym-disable-keys" rows={4} value={text}
              onChange={event => change(i,event.currentTarget.value)}/>
          </label>)}
        </div>
        {source.trim() && !after && <button type="button" onClick={() => change(1,source)}>
          {en ? "Use current result as revised text" : "Вставить результат помощника в «После правок»"}
        </button>}
        {long ? <p role="alert">{en ? "Shorten each text to 12,000 characters." : "Сократите каждый текст до 12 000 знаков."}</p>
          : !valid && <p>{en ? "Fill in both fields to compare." : "Для сравнения заполните оба поля."}</p>}
        <button type="button" disabled={!valid} className="ws-primary" onClick={() => setShow(true)}>
          {en ? "Show changes" : "Показать правки"}
        </button>
        {show && valid && <Review en={en} before={before} after={after}/>}
      </>}
      <p>{en ? "To come back after client feedback, save results from the tools in Workshop. A 30-day pass lets you add versions. You can still compare and export saved texts after it expires."
        : "Чтобы вернуться к кейсу после отзыва клиента, сохраняйте результаты помощников в Мастерской. Добавлять версии можно 30 суток после оплаты. Сравнение и выгрузка сохранённых текстов останутся доступны и потом."}</p>
    </div>
  </details>;
}
