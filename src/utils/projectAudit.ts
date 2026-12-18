import { titleLength, cleanTitle } from "./caseTitle";
import { reviewDescription, emptyFacts } from "./caseDescription";
import { prepareProjectTags, BEHANCE_PROJECT_TAG_LIMIT as tagLimit } from "./projectTagHelper";
import { recommendation, formatSize, cropCover, center, type CoverReport } from "./coverAnalysis";
import type { Snapshot } from "./coverCanvas";
import { topics, subjectPair } from "./caseSubjects";
import { auditTopics, formatHint } from "./auditTopics";

export const auditSources = {
  publish: "https://help.behance.net/hc/en-us/articles/204483684-Guide-Create-Publish-A-Project",
  tags: "https://help.behance.net/hc/en-us/articles/204483954-Guide-Project-Tags",
  cover: "https://help.behance.net/hc/en-us/articles/204483484-Guide-Cover-Image-Project-Title",
  search: "https://help.behance.net/hc/en-us/articles/204483624-FAQ-I-published-my-project-but-I-can-t-find-my-project-in-Search-Why-not",
};
type AuditCover = Pick<Snapshot,"marked"|"thumbnail"|"report"> & {fixture?:boolean};
export type AuditData = {
  title:string; field:string; description:string; tags:string; caption:string;
  cover:AuditCover|null; example:boolean;
};
export type AuditKey=Exclude<keyof AuditData,"example">;
export type AuditOffer = Partial<Omit<AuditData,"example">> & {example:boolean};
export const emptyAudit:AuditData = {title:"",field:"",description:"",tags:"",caption:"",cover:null,example:false};
export function filled(a:AuditData) {
  return !!a.cover || [a.title,a.field,a.description,a.tags,a.caption].some(x=>x.trim());
}
export type AuditSession = {data:AuditData; checked?:AuditData; previous?:AuditData; offer?:AuditOffer};
export const emptySession:AuditSession={data:emptyAudit};
export function receiveAudit(session:AuditSession,offer:AuditOffer):AuditSession {
  if(!filled(session.data) && !session.checked) return {data:{...emptyAudit,...offer}};
  return {...session,offer};
}
export function acceptAudit(session:AuditSession,replace=false):AuditSession {
  if(!session.offer) return session;
  const {offer,data}=session;
  if(replace) return {data:{...emptyAudit,...offer}};
  // A transferred example keeps subsequent checks out of custom analytics.
  const next={...data,...offer,example:data.example||offer.example};
  if(offer.cover) next.caption="";
  return {...session,data:next,offer:undefined};
}
export function inspectTags(raw:string) {
  const clean=raw.normalize("NFC").replace(/\r\n?|[\u2028\u2029]/gu,"\n").replace(/[;，]/gu,",").replace(/(^|[,\n])[^\S\n]*#+/gu,"$1");
  const parsed=prepareProjectTags(clean,"commas");
  const tags:string[]=[],duplicates:string[]=[];
  const seen=new Set<string>();
  for(const item of clean.split(/[,\n]/u,501)) {
    const value=item.replace(/\s+/gu," ").trim();
    if(!value)continue;
    const k=value.toLowerCase();
    if(seen.has(k)) {duplicates.push(value);continue;}
    seen.add(k);
    tags.push(value);
  }
  return {tags,duplicates,count:tags.length+duplicates.length,overflow:!parsed.ok && parsed.error!=="empty"};
}
export const levels = {
  fix:["Исправить","Fix"],
  missing:["Нет данных","No data"],
  review:["Проверить вручную","Review"],
};
export const labels={
  title:["Название","Title"],field:["Направление","Creative field"],tags:["Теги","Tags"],
  description:["Описание","Description"],cover:["Обложка","Cover"],caption:["Что на обложке","Cover subject"],
};
export type Finding={id:string;field:AuditKey;level:keyof typeof levels;text:string;source?:keyof typeof auditSources};
export function runAudit(data:AuditData,en:boolean) {
  const findings:Finding[]=[];
  const add=(id:string,field:AuditKey,level:Finding["level"],ru:string,eng:string,source?:Finding["source"])=>{
    findings.push({id,field,level,text:en?eng:ru,source});
  };
  const title=cleanTitle(data.title);
  const tags=inspectTags(data.tags);
  const useful=(s:string)=>/[\p{L}\p{N}]/u.test(s);
  if(!title) add("title","title","fix","Впишите название проекта. Начните с названия бренда или вида работы.","Enter a project title. Start with the brand or the type of work.","publish");
  else if(!useful(title) || /^(?:untitled|проект|без названия|project|портфолио|portfolio|кейс|case study)(?:\s*\d+)?$/iu.test(title))
    add("generic","title","review","Уточните, что вы сделали. Например, «Linea — упаковка кофе».","Describe the work in the title, e.g. “Linea — coffee packaging”.","search");
  else if(titleLength(title)>80)
    add("long","title","review","Посмотрите, понятны ли первые слова названия в маленькой карточке. 80 знаков — наш ориентир для проверки.","Check that the opening words make sense on a small card. We use 80 characters as a prompt to review.");
  if(!useful(data.field)) add("field","field","fix","Укажите творческое направление и выберите его в списке Creative Fields на Behance.","Enter your creative field and select it from Creative Fields on Behance.","publish");
  if(tags.overflow) add("overflow","tags","fix","Для проверки оставьте до 500 элементов и 20 000 символов. Список не обрезан.","This checker supports 500 entries and 20,000 characters. Shorten the list and retry.");
  else if(!tags.count) add("tags","tags","missing","Теги необязательны. Для поиска укажите вид работы и конкретный объект, например packaging и coffee packaging.","Tags are optional. For search, combine a discipline such as packaging with a subject like coffee packaging.","tags");
  else {
    if(tags.count>tagLimit) add("limit","tags","fix",
      "В списке "+tags.count+" тегов. Оставьте до "+tagLimit+". "+(tags.tags.length>tagLimit?"После удаления повторов уберите ещё "+(tags.tags.length-tagLimit)+".":"Достаточно убрать повторы."),
      "You have "+tags.count+" tags. Keep up to "+tagLimit+". "+(tags.tags.length>tagLimit?"After deduplication, remove "+(tags.tags.length-tagLimit)+" more.":"Removing repeats will do."),"tags");
    if(tags.duplicates.length) add("duplicates","tags","review",
      "В списке повторяются теги, включая варианты регистра. Проверьте "+tags.duplicates.slice(0,3).join(", ")+".",
      "Check repeats, including case variants. Repeated tags include "+tags.duplicates.slice(0,3).join(", ")+".");
    if(tags.tags.some(t=>!useful(t))) add("symbol","tags","review","Проверьте теги из одних символов.","Check tags made only of symbols.");
  }
  const cover=data.cover;
  if(!cover) add("cover","cover","missing","Для публикации нужна обложка. Выберите файл, чтобы проверить размер и миниатюру.","Publishing requires a cover. Choose an image to check its size and thumbnail.","publish");
  else {
    const {report,marked}=cover;
    if(!report.crop.adequate) {
      const small=report.source.width<808 || report.source.height<632;
      const size=formatSize(small?report.source:report.crop);
      add("size","cover","fix",small ? "Исходник "+size+" px слишком мал. Экспортируйте обложку минимум 808 × 632 px.":"Кадр "+size+" px мал для экспорта. Уменьшите приближение в проверке обложки.",
        small ? "Source "+size+" px is too small. Export at least 808 × 632 px.":"The crop is "+size+" px. Reduce the zoom in the cover checker.","cover");
    }
    if(!cover.fixture) {
      const advisories=recommendation(report,en,marked).filter(t=>t.kind==="review");
      for(const row of advisories){
        const id=/brightness|яркост/i.test(row.text)?"brightness":/point|точка/i.test(row.text)?"focus":"border";
        findings.push({id,field:"cover",level:"review",text:row.text});
      }
      if(report.crop.fraction<.995) add("crop","cover","review","Проверьте, остались ли в миниатюре края надписей и важные детали. В проверке обложки можно вместить картинку целиком.","Check lettering and details at the edges of the thumbnail. Use the cover checker to fit the full image.");
    }
  }
  if(!useful(data.caption)) add("caption","caption","missing","Опишите главный объект на обложке, чтобы сопоставить его с названием. Изображение не распознаётся.","Describe the subject shown on the cover to compare it to the title. No image recognition is used.");
  if(!useful(data.description)) add("description","description","missing","Для читателя добавьте задачу, свою роль и результат. Внутренний поиск Behance не использует описание.","Tell readers about the task, your role and the outcome. Behance search does not use this description.","search");
  else {
    if (data.description.trim().toLowerCase()!==title.toLowerCase() && (data.description.match(/[\p{L}\p{N}]+/gu)?.length ?? 0)<3)
      add("thin","description","review","Описание слишком короткое для проверки. Укажите, кому помогаете и что изменили в проекте.","Too little text to check. Say who this is for and what changed.");
    const review=reviewDescription({facts:{...emptyFacts,result:data.description},language:en?"en":"ru",edited:{result:data.description},compact:true});
    if(review.includes("evidence")) add("evidence","description","review","Если заявлен рост, приведите источник цифр и период сравнения. Если замеров нет, укажите, что передали заказчику.","If you claim an improvement, cite the source and comparison period. Without measurements, describe what you delivered.");
    if(review.includes("generic")) add("vague","description","review","Замените общую оценку на решение. Например, объясните, как цвет этикетки помогает отличать сорта кофе.","Replace broad claims with a decision. For example, explain how label colors distinguish the roasts.");
    if(data.description.trim().toLowerCase()===title.toLowerCase()) add("repeat","description","review","Описание повторяет название. Добавьте исходную задачу и свой вклад.","The description repeats the title. Add the brief and your contribution.");
  }
  for(const item of auditTopics({...data,tags:tags.overflow?[]:tags.tags.slice(0,500)},en)) findings.push({...item,id:"topic-"+item.id,level:"review"});
  const order={fix:0,missing:1,review:2};
  return findings.sort((a,b)=>order[a.level]-order[b.level]);
}

export function changesSince(current:Finding[],old:Finding[]) {
  const next=new Set(current.map(x=>x.id)), prev=new Set(old.map(x=>x.id));
  return {cleared:old.filter(x=>!next.has(x.id)),added:current.filter(x=>!prev.has(x.id))};
}
export function auditExample(en:boolean,after=false):AuditData {
  const source=after?{width:1616,height:1264}:{width:640,height:500};
  // This is a worked sizing example. Do not invent pixel observations.
  const report:CoverReport={source,frame:center,crop:cropCover(source,center),metrics:{range:0,border:0,alpha:0}};
  const tags="coffee packaging, packaging design, coffee, label design, specialty coffee, branding, illustration, typography, coffee bag";
  return {
    example:true, title:en?"Linea — coffee packaging":"Linea — упаковка кофе",
    field:after?"Packaging":"",
    tags:after?tags:tags+", Coffee, label design, packaging design",
    caption:en?"Coffee bags with colored labels":"Пакеты кофе с цветными этикетками",
    description:after
      ? en?"I designed packaging for three coffee varieties. Each bag uses a different label color to make it easier to find the right roast. I delivered the print files.":"Я разработала упаковку для трёх сортов кофе. Чтобы покупатель различал сорта на полке, каждому дала свой цвет этикетки. Передала макеты в печать."
      : en?"I designed a mobile banking app with spending charts.":"Я разработала мобильное банковское приложение с графиками расходов.",
    cover:{report,fixture:true,marked:false,thumbnail:""},
  };
}
export function topicSummary(data:AuditData,items:Finding[],en:boolean) {
  if(items.some(i=>i.id==="topic-description"||i.id==="topic-title"))
    return en?"Possible mismatch. Compare the quoted words before publishing.":"Возможно, здесь смешаны два проекта. Сверьте выделенные фрагменты перед публикацией.";
  const pair=subjectPair(topics(data.title),topics(data.description));
  if(pair?.kind==="shared" && pair.left.toLowerCase()===pair.right.toLowerCase()) return en
    ? `Both mention “${pair.left}”. Check the outcome against the actual work.`
    : `В обоих полях встречается «${pair.left}». Сверьте результат с тем, что показано в кейсе.`;
  if(pair?.kind==="shared") return en
    ? `Common topic in “${pair.left}” and “${pair.right}”. Check the actual claim yourself.`
    : `Общая тема у слов «${pair.left}» и «${pair.right}». Сверьте сами, верно ли описан результат.`;
  const format=formatHint(data.title,data.description,en);
  if(format)return format;
  return en?"Topic uncertain. Compare the subject and audience in your title and opening sentence.":"Тему сопоставить не удалось. Сверьте, совпадают ли продукт и аудитория в названии и первой фразе.";
}
export function auditText(data:AuditData,items:Finding[],en:boolean,old?:Finding[]){
  const l=en?1:0;
  const lines=[en?"BeRanked · Project audit":"BeRanked · Аудит кейса"];
  if(data.example)lines.push(en?"Includes sample data":"Использованы учебные данные");
  for(const key of ["title","field","description","tags","caption"] as const) {
    if(data[key].trim())lines.push("",labels[key][l],data[key].trim());
  }
  if(data.cover) lines.push("",labels.cover[l],formatSize(data.cover.report.source)+" px · "+
    (data.cover.fixture?en?"Sample dimensions":"Учебные размеры":data.cover.report.frame.fit?en?"Full image":"Целиком":(en?"Crop ":"Кадр ")+formatSize(data.cover.report.crop)+" px"));
  lines.push("",topicSummary(data,items,en));
  lines.push("",en?"Checklist":"Что проверить");
  for(const i of items) lines.push("• "+levels[i.level][l]+" · "+labels[i.field][l]+" — "+i.text);
  if(!items.length)lines.push(en?"No triggers in these checks. Review the project before publishing.":"По этим правилам замечаний нет. Просмотрите кейс перед публикацией.");
  if(old){
    const {cleared,added}=changesSince(items,old);
    lines.push("",(en?"No longer flagged ":"Снято замечаний ")+cleared.length+" · "+(en?"new ":"новых ")+added.length);
  }
  lines.push("",en?"Review the thumbnail, rights and field selection in Behance. Visibility is not guaranteed.":"Проверьте миниатюру, права на материалы и выбор направления в Behance. Видимость в выдаче не гарантируется.",...Object.values(auditSources));
  return lines.join("\n");
}
