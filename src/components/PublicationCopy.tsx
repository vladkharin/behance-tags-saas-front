import { useState } from "react";
import type { Version } from "../api/workshop";
import { recordCtaClick } from "../services/acquisition";
import { copyText } from "../utils/clipboard";
import { downloadDescription } from "../utils/descriptionSession";
import { emptyAudit, runAudit } from "../utils/projectAudit";
import "../styles/publication-copy.css";

function checkPair(title: string, description: string, en: boolean) {
  return runAudit({ ...emptyAudit, title, description }, en)
    .filter(item => item.field === "title" || item.field === "description");
}

export function PublicationExample({ en, track = false }: { en: boolean; track?: boolean }) {
  const [revised, setRevised] = useState(false);
  const title = en ? "Linea — coffee packaging" : "Linea — упаковка кофе";
  const description = revised
    ? en ? "I designed three coffee bags for Linea. Each roast has a different label color so buyers can tell them apart on the shelf."
      : "Для Linea я разработала упаковку трёх сортов кофе. Чтобы покупатель различал их на полке, каждому сорту дала свой цвет этикетки."
    : en ? "I redesigned the payments screen for a mobile banking app."
      : "Я переработала экран платежей в мобильном приложении банка.";
  const issue = checkPair(title, description, en)[0];
  return <div className="publication-example">
    <strong>{en ? "Sample · Which draft goes on Behance?" : "Учебный пример · Какой текст пойдёт на Behance?"}</strong>
    <div className="publication-switch" role="group" aria-label={en ? "Sample description" : "Учебные версии описания"}>
      {[false, true].map((next, i) => <button key={i} type="button" aria-pressed={next === revised}
        onClick={() => {
          if (track && revised !== next) void recordCtaClick(window.location.pathname, "workshop_example");
          setRevised(next);
        }}>{next ? en ? "Revision 2" : "Версия 2" : en ? "Revision 1" : "Версия 1"}</button>)}
    </div>
    <div aria-live="polite" aria-atomic="true">
      <b>{title}</b>
      <p>{description}</p>
      <p className="publication-note">{issue ? issue.text
        : en ? "The copy now explains how the labels help buyers. Check the facts before publishing."
          : "Теперь понятно, зачем этикеткам разные цвета. Перед публикацией сверьте факты."}</p>
    </div>
  </div>;
}

type Access = { en: boolean; verify: () => boolean };
type Parts = "title" | "description";

export function PublicationCopy({ en, versions, verify }: Access & { versions: Version[] }) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState({ title: "", description: "" });
  const titles = versions.filter(v => v.tool === "title");
  const descriptions = versions.filter(v => v.tool === "description");
  if (!versions.length || versions.some(v => v.caseName !== versions[0].caseName)) return null;
  if (!titles.length && !descriptions.length) return null;
  if (!titles.length || !descriptions.length) {
    return <p>{en ? "To assemble the text, save both parts under this same case name. " :
      "Чтобы собрать текст, сохраните обе части под этим же названием кейса. "}
      <a target="_blank" rel="noopener noreferrer" href={titles.length ? "/behance-description-generator" : "/behance-title-generator"}>
        {titles.length ? en ? "Write a description ↗" : "Составить описание ↗" : en ? "Write a title ↗" : "Придумать название ↗"}</a>
    </p>;
  }
  // Never silently switch the user's choice on deletion, refresh or a new save.
  const title = titles.find(v => v.id === selected.title);
  const description = descriptions.find(v => v.id === selected.description);
  function picker(field: Parts, options: Version[]) {
    const current = options.find(v => v.id === selected[field]);
    return <label>{field === "title" ? en ? "Saved title" : "Сохранённое название" : en ? "Saved description" : "Сохранённое описание"}
      <select value={current?.id ?? ""} onChange={event => setSelected({ ...selected, [field]: event.currentTarget.value })}>
        <option value="">{en ? "Select a version" : "Выберите версию"}</option>
        {options.map((v, i) => <option key={v.id} value={v.id}>
          №{options.length - i} · {new Date(v.createdAt).toLocaleString(en ? "en-GB" : "ru-RU")} · {v.content.slice(0,55)}
        </option>)}
      </select>
    </label>;
  }
  return <details onToggle={event => setOpen(event.currentTarget.open)}>
    <summary>{en ? "Assemble your Behance copy" : "Собрать текст для Behance"}</summary>
    {open && <div className="publication-editor">
      <p>{en ? "Choose two versions of this case. Only the title and description go into the file. Nothing is published automatically."
        : "Выберите две версии этого кейса. В файл попадут только название и описание. Автоматической публикации нет."}</p>
      {picker("title", titles)}{picker("description", descriptions)}
      {title && description ? <Pair key={JSON.stringify([title.id, description.id])} en={en}
        title={title.content} description={description.content} verify={verify}/>
        : <p>{en ? "Select both parts to check the text." : "Для проверки выберите обе части."}</p>}
    </div>}
  </details>;
}

function Pair({ title, description, en, verify }: Access & Record<Parts, string>) {
  const [message, setMessage] = useState("");
  const [manual, setManual] = useState(false);
  const text = title.trim() + "\n\n" + description.trim();
  const issues = checkPair(title, description, en);
  async function copy() {
    if (!verify()) return;
    const ok = await copyText(text);
    if (!verify()) return;
    setManual(!ok);
    setMessage(ok ? en ? "Text copied." : "Текст скопирован." : en ? "Select and copy the text below." : "Выделите и скопируйте текст ниже.");
  }
  function download() {
    if (!verify()) return;
    try {
      downloadDescription(text, "behance-publication.txt");
      setMessage(en ? "Download started." : "Началось скачивание.");
    } catch { setMessage(en ? "Download unavailable. Copy the text instead." : "Скачивание недоступно. Скопируйте текст."); }
  }
  return <>
    <pre tabIndex={0}>{text}</pre>
    <div aria-live="polite">
      {issues.length ? <><b>{en ? "Review or choose another version" : "Проверьте текст или смените версию"}</b>
        {issues.map(item => <p key={item.id}>{item.text}</p>)}</> :
        <p>{en ? "No flags in the text rules. Check facts, visuals and tags separately."
          : "По правилам проверки текста замечаний нет. Сверьте факты, обложку и теги отдельно."}</p>}
    </div>
    <div className="ws-buttons">
      <button className="ws-primary" type="button" onClick={() => void copy()}>{en ? "Copy both parts" : "Скопировать обе части"}</button>
      <button type="button" onClick={download}>{en ? "Download text · TXT" : "Скачать текст · TXT"}</button>
    </div>
    {message && <p role="status">{message}</p>}
    {manual && <textarea readOnly rows={5} value={text} className="ym-disable-keys" onFocus={e => e.currentTarget.select()}
      aria-label={en ? "Publication text" : "Текст для публикации"}/>}
  </>;
}
