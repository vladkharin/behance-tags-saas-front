import { cleanFact, emptyFacts, type Facts, type Language } from "./caseDescription";

const labels = {
  title:/^(?:проект|название|title|project)$/iu,
  task:/^(?:цель|задача|проблема|task|brief|problem|goal)$/iu,
  role:/^(?:моя роль|роль|role|my role)$/iu,
  process:/^(?:процесс|решение|подход|сделано|process|solution|approach)$/iu,
  result:/^(?:результат|итог|передано|deliverables?|result|outcome)$/iu,
};

function classify(text:string):keyof Facts|undefined {
  if(/^(?:я\s+|i\s+)?(?:продуктовый дизайнер|иллюстратор|арт-директор|дизайнер|ux designer|product designer|worked as |was responsible for |отвечал[аи]? за|вёл |моя роль|my role)/iu.test(text))return "role";
  if(/^(?:(?:я|мы|we|i)\s+)?(?:передал|подготовил|готов[оы] |в итоге|в результате|теперь |в прототипе|получил|итог|вышл|после |delivered|shipped|handed off|now |as a result|in the prototype|the final)/iu.test(text))return "result";
  if(/^(?:цель|нужн|задача|хотел|помочь|упростить|создать|снизить|сократить|разработать|показать|клиент |the goal|the brief|help |simplify |reduce |we needed|design |create )/iu.test(text))return "task";
  if(/^(?:я |мы |i |we |собрал|объединил|изменил|пров[её]л|заменил|добавил|сделал|нарисовал|сравнил|designed |built |merged )/iu.test(text))return "process";
}

export function notesToFacts(raw:string,language:Language):Facts {
  const groups:Record<keyof Facts,string[]>={title:[],task:[],role:[],process:[],result:[]};
  const lines=raw.split(/\r?\n/u).map(s=>s.trim().replace(/^(?:[-*•] |\d+[.)] )/u,"")).filter(Boolean);
  for(const line of lines){
    const pair=line.match(/^([^:—]{1,28})\s*[:—]\s*(.+)$/u);
    const field=pair && (Object.keys(labels) as (keyof Facts)[]).find(k=>labels[k].test(pair[1].trim()));
    if(field && pair){groups[field].push(pair[2]);continue;}
    const parts=typeof Intl.Segmenter==="function"?
      Array.from(new Intl.Segmenter(language,{granularity:"sentence"}).segment(line),s=>s.segment.trim()):[line];
    for(const text of parts){
      const key=classify(text) ?? (groups.task.length?"process":"task");
      groups[key].push(text);
    }
  }
  const facts={...emptyFacts};
  for(const key of Object.keys(groups) as (keyof Facts)[]){
    facts[key]=groups[key].map((s,i,all)=>cleanFact(s)+(i<all.length-1&&!/[.!?…]$/u.test(s)?".":"")).join(" ");
  }
  return facts;
}
