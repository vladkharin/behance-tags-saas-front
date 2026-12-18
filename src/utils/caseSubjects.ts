// Concrete topics, independent of the medium (two apps can solve different problems).
// Keep matched spans for review. Unknown, mixed or negated subjects are not conflicts.
const lexicon = {
  health: /медс[её]ст\p{L}*|медицин\p{L}*|больниц\p{L}*|клиник\p{L}*|пациент\p{L}*|врач\p{L}*|аптек\p{L}*|стоматолог\p{L}*|nurs(?:e[sd]?|ing)|medical|health\s?care|doctors?|hospitals?|clinics?|dental|patients?|pharmacy/u,
  vehicles: /запчаст\p{L}*|автомобил\p{L}*|грузовик\p{L}*|автосервис\p{L}*|автозапчаст\p{L}*|auto(?:motive|mobile| parts)|car parts|spare parts|trucks?|car repair/u,
  transport: /такси|таксопарк\p{L}*|каршеринг\p{L}*|метрополитен\p{L}*|автобус\p{L}*|taxi[s]?|ride[- ](?:hail\p{L}*|sharing)|car sharing|bus routes?/u,
  food: /ча[йяюе]|чайны\p{L}*|кофе(?:йн\p{L}*|вар\p{L}*)?|ресторан\p{L}*|пицц\p{L}*|шоколад\p{L}*|кондитер\p{L}*|конфет\p{L}*|пекарн\p{L}*|доставк\p{L}* еды|coffee|tea|café|cafe|bakery|restaurants?|pizza|chocolate|food|grocer(?:y|ies)/u,
  fashion: /одежд\p{L}*|кроссов\p{L}*|обув\p{L}*|футболк\p{L}*|джинс\p{L}*|streetwear|sneakers?|apparel|clothing|fashion|footwear|sportswear/u,
  culture: /филармони\p{L}*|театр\p{L}*|музе[йеяю]\p{L}*|концерт\p{L}*|фестивал\p{L}*|кинотеатр\p{L}*|museum\p{L}*|concerts?|theat(?:er|re)s?|cinema|festivals?|philharmonic/u,
  finance: /финтех\p{L}*|банковск\p{L}*|кредит\p{L}*|инвестиц\p{L}*|ипотек\p{L}*|платеж\p{L}*|платёж\p{L}*|fintech|banking|investments?|mortgages?|payme?nts?|credit cards?|loans?/u,
  education: /образовани\p{L}*|образовательн\p{L}*|школ\p{L}*|университет\p{L}*|студент\p{L}*|онлайн[- ]курс\p{L}*|edtech|e-learning|education|schools?|universit(?:y|ies)|students?|online courses?/u,
  housing: /недвижимост\p{L}*|застройщик\p{L}*|квартир\p{L}*|real estate|realtors?|apartments?|property listings?/u,
  beauty: /парфюм\p{L}*|косметик\p{L}*|макияж\p{L}*|уход\p{L}* за кожей|perfumes?|cosmetics?|skin ?care|makeup/u,
  travel: /отел\p{L}*|путешестви\p{L}*|авиабилет\p{L}*|гостиниц\p{L}*|туризм\p{L}*|travel|tourism|hotels?|flights?/u,
  sport: /фитнес\p{L}*|трениров\p{L}*|спортзал\p{L}*|футбол(?:а|у|ом|е)?|fitness|workouts?|gyms?|football|soccer/u,
  pets: /питомц\p{L}*|собак\p{L}*|ветеринар\p{L}*|pets?|dogs?|veterinary/u,
  analytics: /дашборд\p{L}*|аналитик[аиу]|статистик\p{L}*|data visualization|analytics|dashboards?/u,
};
type Topic = keyof typeof lexicon;
const patterns = Object.entries(lexicon).map(([id, re]) => ({
  id: id as Topic, pattern: new RegExp("(?<![\\p{L}\\p{N}])(?:" + re.source + ")(?![\\p{L}\\p{N}])", "giu"),
}));

export function topics(raw:string) {
  const clean = raw.slice(0,10000).replace(/(?:https?:\/\/|www\.)\S+|\S+@\S+/giu," ");
  const hits = new Map<Topic,string>();
  for (const { id,pattern } of patterns) {
    for (const m of clean.matchAll(pattern)) {
      const before = clean.slice(Math.max(0,m.index-80),m.index);
      const after = clean.slice(m.index+m[0].length,m.index+m[0].length+80);
      if (/(?:^|[^\p{L}])(?:не|без|нет|исключили|отказал\p{L}* от|вместо|no|not|never|instead of|without|didn['’]t|excluded|ruled out)(?:\s+[\p{L}-]+){0,5}\s+$/iu.test(before) ||
          /^(?:\s+[\p{L}-]+){0,3}\s+(?:не вход|не нуж|не включ|(?:is|was) not |wasn['’]t|out of scope)/iu.test(after)) continue;
      hits.set(id,m[0]);
      break;
    }
  }
  // An analytics dashboard may be about any one of the more specific topics.
  if(hits.size>1) hits.delete("analytics");
  return hits;
}

export function subjectPair(a:ReturnType<typeof topics>,b:ReturnType<typeof topics>) {
  for (const [id,left] of a) {
    const right=b.get(id);
    if(right) return {kind:"shared" as const,left,right};
  }
  if(a.size!==1 || b.size!==1 || a.has("analytics") || b.has("analytics")) return;
  return {kind:"different" as const,left:[...a.values()][0],right:[...b.values()][0]};
}
