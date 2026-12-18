import { archived } from "./referenceProjects";
import { normalizeBehanceProjectUrl } from "../services/pendingProject";
import { inspectTags } from "./projectAudit";
import { compareTopics, type Study } from "./compareTopics";
import { BEHANCE_PROJECT_TAG_LIMIT } from "./projectTagHelper";

export type Entry = {title:string;field:string;url:string;date:string;tags:string};
export type Sheet = {own:Entry;others:Entry[];sample:boolean};
export type SheetSession = {draft:Sheet;checked?:Sheet;previous?:Sheet;backup?:Sheet};
export const blank:Entry={title:"",field:"",url:"",date:"",tags:""};
export const startSheet:Sheet={own:blank,others:[blank],sample:false};
export const initialSheet:SheetSession={draft:startSheet};
export const searchGuide="https://help.behance.net/hc/en-us/articles/204483624-FAQ-I-published-my-project-but-I-can-t-find-my-project-in-Search-Why-not";
export const labels={
  title:["Название","Title"],url:["Ссылка на проект","Project link"],date:["Дата наблюдения","Date observed"],
  field:["Направления","Creative fields"],tags:["Теги","Tags"],
};
export function sampleSheet(en:boolean):Sheet {
  const title=en?"Linea — coffee packaging":"Linea — упаковка кофе";
  return {sample:true,own:{...blank,title,field:"Packaging",tags:"packaging design, coffee, label design"},
    others:[
      {...blank,title:en?"Ocha — coffee bags":"Ocha — пакеты кофе",field:"Packaging",tags:"coffee packaging, coffee, illustration"},
      {...blank,title:en?"Koyu — coffee labels":"Koyu — этикетки кофе",field:"Packaging",tags:"label design, coffee packaging, typography"},
      {...blank,title:en?"Sabi — tea packaging":"Sabi — упаковка чая",field:"Packaging",tags:"packaging design, tea, illustration"},
    ]};
}
export function localDate(now=new Date()){
  return [String(now.getFullYear()).padStart(4,"0"),String(now.getMonth()+1).padStart(2,"0"),String(now.getDate()).padStart(2,"0")].join("-");
}
type Problem={index:number;key:keyof Entry;message:string};
const words=(s:string)=>/[\p{L}\p{N}]/u.test(s);
function normalize(s:string){return s.trim().replace(/\s+/gu," ");}
export function readEntry(entry:Entry):Study & {url:string;date:string} {
  return {title:normalize(entry.title),field:normalize(entry.field),tags:inspectTags(entry.tags).tags,
    url:normalizeBehanceProjectUrl(entry.url)??"",date:entry.date};
}
export function validateSheet(sheet:Sheet,en:boolean,today=localDate()):Problem|null {
  const ids=new Map<string,number>();
  if(!sheet.others.length || sheet.others.length>3)return {index:1,key:"title",message:en?"Use one to three references.":"Выберите от одной до трёх работ."};
  for(const [index,entry] of [sheet.own,...sheet.others].entries()){
    const error=(key:keyof Entry,ru:string,eng:string):Problem=>({index,key,message:en?eng:ru});
    if(!words(entry.title))return error("title","Впишите название работы.","Enter a project title.");
    if(!sheet.sample && (index>0 || entry.url.trim())){
      const url=normalizeBehanceProjectUrl(entry.url);
      const id=url?.match(/^https:\/\/www\.behance\.net\/gallery\/([1-9]\d*)(?:\/[^/]+)?\/?$/)?.[1];
      if(!id)return error("url","Нужна ссылка на работу вида https://www.behance.net/gallery/123456/Name.","Use a project URL like https://www.behance.net/gallery/123456/Name.");
      if(ids.has(id))return error("url",ids.get(id)===0?"Здесь ссылка на ваш проект. Выберите другую работу.":"Этот проект уже есть в списке. Вставьте другую ссылку.",
        ids.get(id)===0?"This is your own project. Choose another reference.":"This project is already listed. Enter a different link.");
      ids.set(id,index);
      if(!entry.date)return error("date","Укажите, когда вы смотрели проект.","Enter the date you saw the project.");
    }
    if(entry.date){
      const iso=entry.date+"T00:00:00Z";
      const day=new Date(iso);
      if(entry.date.startsWith("0000-")||!/^\d{4}-\d\d-\d\d$/.test(entry.date)||!Number.isFinite(day.getTime())||day.toISOString().slice(0,10)!==entry.date||entry.date>today)
        return error("date","Проверьте дату. Нужен существующий день не позднее сегодняшнего.","Use a real date no later than today.");
    }
    const prepared=inspectTags(entry.tags);
    if(!words(entry.field) && !prepared.tags.length)
      return error("field","Для сравнения впишите направление или теги.","Enter a creative field or tags to compare.");
    if(prepared.overflow||prepared.tags.length>BEHANCE_PROJECT_TAG_LIMIT)
      return error("tags","Оставьте до 10 разных тегов проекта.","Keep up to 10 different project tags.");
    if(prepared.tags.some(t=>!words(t)))return error("tags","Проверьте теги из одних символов.","Check tags made only of symbols.");
  }
  return null;
}
export function compareSheet(sheet:Sheet,en:boolean) {
  const own=readEntry(sheet.own),others=sheet.others.map(readEntry);
  const review=compareTopics(own,others,en);
  const known=review.included.filter(i=>others[i].tags.length);
  const allTagsKnown=known.length===review.included.length;
  const recommendation=allTagsKnown && own.tags.length ? review.suggestion :
    !review.included.length ? review.suggestion : {text:en?
      "Fill the missing tag lists before choosing a change. A blank list means unknown.":
      "Сначала уточните пропущенные списки тегов. Пустое поле означает, что данных нет.",tag:undefined};
  const evidence=review.rows.find(r=>r.tag===recommendation.tag);
  return {own,others,...review,suggestion:recommendation,known,evidence};
}
export type Comparison=ReturnType<typeof compareSheet>;
export function adjustTags(sheet:Sheet,tag:string,replace?:number):Sheet{
  const tags=readEntry(sheet.own).tags;
  if(tags.some(t=>t.normalize("NFKC").toLowerCase()===tag.normalize("NFKC").toLowerCase()))return sheet;
  if(tags.length<BEHANCE_PROJECT_TAG_LIMIT) tags.push(tag);
  else if(replace!==undefined && Number.isInteger(replace) && replace>=0 && replace<tags.length)tags[replace]=tag;
  else return sheet;
  return {...sheet,own:{...sheet.own,tags:tags.join(", ")}};
}
export function comparisonText(view:Comparison,sample:boolean,en:boolean) {
  const l=en?1:0;
  const out=[en?"BeRanked · Project comparison":"BeRanked · Сравнение проектов",
    !sample && view.others.some(r=>archived({...r,tags:r.tags.join(", ")})) ?
      en?"Includes archive data. Verify source links.":"Есть данные из архива. Сверьте ссылки на работы.":
    sample?en?"Fictional practice exercise":"Учебные вымышленные работы":en?"Entered manually. Sources have not been independently verified.":"Внесено вручную. Источники не проверялись сервисом."];
  for(const [i,row] of [view.own,...view.others].entries()){
    out.push("",(i?(en?"Reference ":"Работа ")+i:en?"My project":"Мой проект")+" · "+row.title);
    if(!sample){
      if(i && archived({...row,tags:row.tags.join(", ")}))out.push(en?"BeRanked collection · historical snapshot":"Коллекция BeRanked · архивный срез");
      out.push(row.url|| (en?"My draft":"Мой черновик"));
      if(row.date)out.push(labels.date[l]+" · "+row.date);
    }
    out.push(labels.field[l]+" · "+(row.field||(en?"Unknown":"Нет данных")),labels.tags[l]+" · "+(row.tags.join(", ")||(en?"Unknown":"Нет данных")));
    const match=view.matches[i-1];
    if(i && match)out.push((match.related?en?"Included":"Учтено":en?"Excluded":"Исключено")+" · "+match.reason);
  }
  out.push("",(en?"Included ":"Учтено работ ")+view.included.length+" / "+view.others.length,
    (en?"With known tags ":"Из них с тегами ")+view.known.length);
  for(const row of view.rows)out.push(row.tag+" · "+row.count+"/"+view.known.length+" · № "+row.indices.map(i=>i+1).join(", ")+(row.mine?(en?" · already in my project":" · есть у меня"):""));
  out.push("",en?"One change to consider":"Одна правка для проверки",view.suggestion.text,
    "",en?"No live search or ranking forecast. Verify against the source pages. Change one thing and repeat the measurement with the same queries.":"Живой поиск не выполнялся. Прогноза позиций нет. Сверьте данные с источниками. После одной правки повторите замер по тем же запросам.",searchGuide);
  return out.join("\n");
}
