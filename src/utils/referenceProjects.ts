import references from "../data/referenceProjects.json";
import { describeProject } from "./describeProject";
import { topics, subjectPair } from "./caseSubjects";
import type { Entry } from "./competitorAnalysis";

// Explicit tags and title phrases outrank inferred formats. Broad disciplines
// alone cannot justify a reference from this small, dated collection.
const signals=[
  ["dashboard",/(?:\bdashboards?\b|дашборд|панел[ьи] (?:управления|аналитики))/iu],
  ["SaaS",/\bsaas\b/iu],
  ["data visualization",/\b(?:data visuali[sz]ation|dataviz|infographics?)\b|инфографик|визуализаци[яию] данных/iu],
  ["web app",/\bweb app(?:lication)?\b|веб[- ]приложени/iu],
  ["mobile app",/\bmobile app(?:lication)?\b|мобильн\p{L}* приложени/iu],
  ["book design",/\bbook design\b|дизайн книги|книжный дизайн/iu],
  ["energy",/\b(?:energy|smart home)\b|энергетик|умный дом/iu],
  ["fintech",/\bfintech\b|финтех/iu],
] as const;

function features(entry:Entry) {
  const title=entry.title.trim();
  const raw=[title,entry.tags].join(". ");
  const explicit=entry.tags.split(/[,;\n]/u).map(s=>s.trim().toLowerCase());
  const inferred=describeProject(title).tags.map(t=>t.tag);
  const hits=new Map<string,number>();
  for (const [label,pattern] of signals) {
    if (pattern.test(title) && !/(?:\bno\b|without|ни |без |не )/iu.test(title)) hits.set(label,3);
    else if(explicit.some(t=>pattern.test(t))) hits.set(label,2);
    else if(inferred.includes(label.toLowerCase())) hits.set(label,1);
  }
  return {hits,topics:topics(raw)};
}
const library=references.map(entry=>({entry, ...features(entry)}));

export function findReferences(own:Entry) {
  const source=features(own);
  return library.flatMap(candidate=>{
    if (own.url.match(/gallery\/(\d+)/)?.[1]===candidate.entry.url.match(/gallery\/(\d+)/)?.[1] ||
      own.title.trim().toLowerCase()===candidate.entry.title.toLowerCase() ||
      subjectPair(source.topics,candidate.topics)?.kind==="different")return [];
    const matches=[...source.hits.keys()].filter(k=>candidate.hits.has(k));
    if(!matches.length)return [];
    const score=matches.reduce((n,k)=>n+source.hits.get(k)!*candidate.hits.get(k)!,0);
    return [{entry:candidate.entry,matches,score}];
  }).sort((a,b)=>b.score-a.score).slice(0,3);
}

export function archived(entry:Entry){
  return references.some(r=>r.url===entry.url && r.date===entry.date && r.tags===entry.tags &&
    r.title===entry.title && !entry.field);
}
