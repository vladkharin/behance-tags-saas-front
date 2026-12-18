// Run from the repository root only when revising the artwork. PNGs are checked in.
// npm install --prefix node_modules/.share-renderer --ignore-scripts --no-save @resvg/resvg-js@2.6.2
// NODE_PATH="$PWD/node_modules/.share-renderer/node_modules" node scripts/render-share.mjs
// Never render project data, URL parameters or live rankings here.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
const { Resvg } = createRequire(import.meta.url)('@resvg/resvg-js');
const blue = '#0753eb', ink = '#111c37', white = '#ffffff', lime = '#d5ff78';
const root='public/images/share/v2';
mkdirSync(root,{recursive:true});
const rect=(x,y,w,h,r,c)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
const text=(x,y,sz,s,c=ink,stroke=0,space=0)=>`<text x="${x}" y="${y}" font-family="Manrope" font-weight="600" font-size="${sz}" fill="${c}" stroke="${c}" stroke-width="${stroke}" letter-spacing="${sz*space}">${s}</text>`;
const line=(d,w,c=ink)=>`<path d="${d}" stroke="${c}" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-width="${w}"/>`;
const check=(x,y)=>`<g transform="translate(${x} ${y})">${rect(0,0,66,66,33,lime)}${line('M16 33l12 12 23-26',7)}</g>`;
const bluePencil=`<g transform="translate(326 219) rotate(38)">
 ${rect(-21,-98,42,145,5,blue)}${rect(-21,-82,42,7,white)}
 <path d="M-21 45L0 90 21 45" fill="#ffb772"/><path d="M-7 75L0 90 7 75" fill="${ink}"/></g>`;
const bars=rect(38,106,291,14,7,'#c7d4ee')+rect(38,148,220,14,7,'#c7d4ee');
const page=(title,body)=>rect(0,0,420,336,29,white)+text(38,68,35,title,ink,1)+body;
const sheets={
 home:()=>rect(0,0,420,336,29,white)+rect(35,34,350,181,15,'#a1c8ff')+
  '<circle cx="294" cy="93" r="36" fill="#fff"/><path d="M35 187L141 79 277 215H50Q35 215 35 200Z" fill="#0753eb"/><path d="M181 215L288 131 385 188V200Q385 215 370 215Z" fill="#102046"/>'+
  rect(35,246,211,15,7,ink)+rect(35,282,149,12,6,'#a6bfe9')+check(319,235),
 tags:()=>rect(0,0,420,336,29,white)+text(34,80,48,'# streetwear',ink,1)+text(34,167,48,'# branding',ink,1)+
  rect(22,208,377,95,21,lime)+text(37,272,48,'+ lookbook',ink,1),
 title:()=>rect(0,0,420,336,29,white)+text(38,84,48,'Coffee',ink,1.4)+text(38,145,48,'packaging',ink,1.4)+
  rect(38,192,218,87,9,lime)+text(54,251,48,'Linea',ink,1.4)+bluePencil,
 description:en=>page(en?'Project brief':'Задача',bars+rect(37,200,242,14,7,'#c7d4ee')+
  rect(37,238,172,40,5,lime)+rect(37,251,172,14,7,ink)+bluePencil),
 cover:()=>rect(0,0,420,336,29,white)+rect(51,44,318,248,4,ink)+
  '<circle cx="210" cy="168" r="99" fill="#b3d5ff"/><circle cx="240" cy="143" r="63" fill="#0753eb"/><circle cx="190" cy="192" r="49" fill="#d5ff78"/>'+
  line('M32 44h67M51 25v69M321 44h67M369 25v69M32 292h67M51 242v69M321 292h67M369 242v69',10,blue),
 audit:()=>rect(0,0,420,336,29,white)+check(29,31)+text(116,81,44,'UI Design',ink,1)+
  rect(29,134,66,66,33,'#ffded3')+line('M49 155l26 26m0-26l-26 26',6,'#cb3c19')+text(116,181,44,'ui design','#8291b1')+line('M111 169h194',5,'#cb3c19')+
  check(29,237)+text(116,286,44,'dashboard',ink,1),
 compare:()=>rect(0,0,420,336,29,white)+
  ['#0753eb','#ff793f','#162040'].map((c,i)=>rect(30+i*125,35,111,130,12,c)+
   `<circle cx="${85+i*125}" cy="98" r="${39-i*7}" fill="${[lime,ink,white][i]}"/>`).join('')+
  line('M85 180v24h125v-24m0 24v27',5,blue)+rect(22,229,376,78,12,lime)+text(45,282,40,'coffee packaging',ink,1)
};
const headlines={
 home:[['Кейс для','Behance','От идеи до публикации'],['Behance','projects','Prepare and track your work']],
 tags:[['Теги для','Behance','По описанию проекта'],['Behance','tags','From a project description']],
 title:[['Название','для кейса','Варианты для Behance'],['Project','titles','Compare ideas for Behance']],
 description:[['Описание','проекта','От заметок к кейсу'],['Project','description','Turn notes into a case study']],
 cover:[['Обложка','Behance','Проверьте кадрирование'],['Behance','cover','Preview the crop']],
 audit:[['Аудит','кейса','До публикации на Behance'],['Project','audit','Before publishing on Behance']],
 compare:[['Сравнение','проектов','Найдите общие теги'],['Compare','projects','Find tags in common']]
};
function draw(id,en){
 const [first,second,subtitle]=headlines[id][+en];
 const headline=(s,y)=>text(68,y,s.length>10?88:s.length===10?91:s.length===9?98:110,s,white,1.8,0);
 return `<svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
 ${rect(0,0,1200,630,0,blue)}
 <g transform="translate(913 312) rotate(-17)">
 ${Array.from({length:13},(_,i)=>`<circle r="${230+26*i}" stroke="#3677fd" stroke-width="2" fill="none"/>`).join('')}
 </g>
 ${rect(72,59,64,64,17,white)}${text(90,106,42,'B',blue,2)}
 ${text(153,107,45,'BeRanked',white,1.5)}
 ${headline(first,292)}${headline(second,410)}
 ${text(74,539,38,subtitle,white,0.65)}
 <g transform="translate(686 147)">
 <g transform="rotate(-13 210 168)">${rect(-4,1,420,336,29,'#142350')}</g>
 <g transform="rotate(-4 210 168)">${rect(-2,0,420,336,29,lime)}</g>
 <g transform="rotate(6 210 168)">${sheets[id](en)}</g>
 </g></svg>`;
}
const font={loadSystemFonts:false,fontFiles:['public/fonts/manrope-600.ttf'],defaultFontFamily:'Manrope'};
for(const id of Object.keys(headlines))for(const lang of ['ru','en']){
 const png=new Resvg(draw(id,lang==='en'),{font}).render().asPng();
 writeFileSync(`${root}/${id}-${lang}.png`,png);
 if(id==='home'&&lang==='ru')writeFileSync('public/og-image.png',png);
}
