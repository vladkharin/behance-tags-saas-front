import goals from "./coverGoals.json";
import type { CoverReport } from "./coverAnalysis";

const pct=(v:number)=>Math.round(v*100);
export {goals};
export type Goal=keyof typeof goals;
export type Recall="yes"|"no"|"unsure";
export const responses={
  yes:["Узнали","Recognised"],
  no:["Не узнали","Missed"],
  unsure:["Не уверены","Unsure"]
};
const zones=[
  ["сверху слева","top left"],["сверху по центру","top centre"],["сверху справа","top right"],
  ["слева по центру","middle left"],["в центре","centre"],["справа по центру","middle right"],
  ["снизу слева","bottom left"],["снизу по центру","bottom centre"],["снизу справа","bottom right"]
];

export function layout({data,width:w,height:h}:Pick<ImageData,"data"|"width"|"height">,light:boolean) {
  if(w<2 || h<2 || data.length!==w*h*4) throw Error("pixels");
  const bins=new Map<number,number[]>(), cells=Array<number>(9).fill(0);
  const grey=new Uint8Array(w*h);
  let changes=0, flat=true;
  const first:number[]=[];
  for(let n=0;n<w*h;n++){
    const a=data[4*n+3]/255,bg=(1-a)*(light?255:24);
    const r=Math.round(data[n*4]*a+bg),g=Math.round(data[n*4+1]*a+bg),b=Math.round(data[n*4+2]*a+bg);
    if(!n) first.push(r,g,b);
    else if(r!==first[0]||g!==first[1]||b!==first[2]) flat=false;
    const k=(r>>5)*64+(g>>5)*8+(b>>5);
    let bin=bins.get(k);
    if(!bin) {bin=[0,0,0,0];bins.set(k,bin);}
    bin[0]++;bin[1]+=r;bin[2]+=g;bin[3]+=b;
    grey[n]=Math.round(.2126*r+.7152*g+.0722*b);
    const x=n%w,y=Math.floor(n/w);
    const count=Number(x>0 && Math.abs(grey[n]-grey[n-1])>=28)+Number(y>0 && Math.abs(grey[n]-grey[n-w])>=28);
    cells[Math.floor(3*y/h)*3+Math.floor(3*x/w)]+=count;
    changes+=count;
  }
  const palette=Array.from(bins.values()).sort((a,b)=>b[0]-a[0]).slice(0,3).map(([count,...rgb])=>({
    hex:"#"+rgb.map(v=>Math.round(v/count).toString(16).padStart(2,"0")).join("").toUpperCase(),
    share:count/(w*h)
  }));
  return {palette,flat,changes,cells};
}
export function designReview(r:CoverReport,goal:Goal,marked:boolean,en:boolean,recall?:Recall) {
  const d=r.layout;
  if(!d)return;
  const l=en?1:0,g=goals[goal],subject=g.subject[l];
  const peak=Math.max(...d.cells),where=d.cells.indexOf(peak);
  const strong=d.changes>=100 && peak/d.changes>=.23 && d.cells.lastIndexOf(peak)===where;
  const share=pct(peak/(d.changes||1));
  const composition=d.flat?(en?"The preview is a single colour. Check the visible layers and background.":"В миниатюре один цвет. Проверьте видимость слоёв и фон."):
    d.changes<100?(en?"Too few sharp transitions to single out an area.":"Слишком мало резких перепадов для оценки распределения деталей."):
    strong?(en?`Most sharp transitions are in one cell (${zones[where][l]}, ${share}%).`:`Больше всего резких перепадов ${zones[where][l]} — ${share}% от всех переходов.`):
    en?"No single cell dominates the detail map.":"На карте деталей нет одной явно выделенной зоны.";
  const {crop:c,frame:f,source:s}=r;
  const cell=Math.min(2,Math.floor(3*(s.height*f.y/100-c.top)/c.height))*3+Math.min(2,Math.floor(3*(s.width*f.x/100-c.left)/c.width));
  const anchor=marked&&!f.fit;
  const risk=anchor&&c.edgeGap<.08;
  const framing=anchor?(en?`Your point is in the ${zones[cell][l]} cell. Nearest edge is ${pct(c.edgeGap)}% away along its axis.`:`Ваша точка ${zones[cell][l]}. Минимальный отступ от края по соответствующей оси — ${pct(c.edgeGap)}%.`):"";
  const tip=d.flat?"":risk?(en?`Keep the entire ${subject} visible. Try fitting the full image and compare the edges.`:`Проверьте, помещается ли в кадр важная деталь. Включите «Вместить целиком» и сравните края.`):
    anchor&&strong&&cell!==where?(en?`Your point and the busiest cell differ. Cover the busy cell briefly. Is the ${subject} easier to find?`:`Самая контрастная по числу перепадов зона не совпадает с отмеченной. Прикройте её. Стало ли проще заметить ${subject}?`):
    r.metrics.range<48?(en?`Narrow brightness range (${r.metrics.range}/255). Check the ${subject} in greyscale before changing the whole palette.`:`Узкий разброс яркости (${r.metrics.range}/255). Сначала проверьте ${subject} в чёрно-белом виде. Менять всю палитру пока рано.`):
    c.fraction<.97?(en?`The crop removes about ${100-pct(c.fraction)}% of the image area. Compare the ${subject} with the full image before zooming in.`:`За рамкой около ${100-pct(c.fraction)}% площади. Сравните ${subject} с оригиналом, прежде чем увеличивать масштаб.`):
    en?`Check the ${subject} in this thumbnail with the project title hidden.`:`Проверьте ${subject} в этой миниатюре без названия проекта.`;
  const check=d.flat?"":g.question[l]+" "+g.success[l];
  const change=d.flat?"":g.change[l];
  const result=!recall||d.flat?"":(en?"Your test result · ":"Ваша отметка · ")+responses[recall][l]+". "+(recall==="yes"?
    en?"Keep this version as a baseline for comparison.":"Сохраните эту версию для сравнения.":
    en?"Try the proposed change and ask a new viewer.":"Проверьте предложенную правку на новом зрителе.");
  const palette=d.palette.map(p=>p.hex+" "+(pct(p.share)||"<1")+"%").join(" · ");
  const text=[en?"Design review":"Дизайнерский разбор",(en?"Your goal · ":"Выбранная задача · ")+g.label[l],
    (en?"Source area outside frame · ":"Площадь исходника за рамкой · ")+(100-pct(c.fraction))+"%",composition,framing,(en?"Approximate thumbnail palette · ":"Примерная палитра миниатюры · ")+palette,
    tip,change,check,result].filter(Boolean).join("\n");
  return {composition,framing,tip,change,check,result,palette,text};
}
