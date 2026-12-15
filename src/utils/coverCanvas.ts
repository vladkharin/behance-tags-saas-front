import { checkCover, coverSize, paintCrop, type CoverReport, type Frame } from "./coverAnalysis";

export function sampleBitmap(square:boolean):Promise<ImageBitmap> {
  const panel = document.createElement("canvas");
  panel.width = square ? 1264 : 1600;
  panel.height = square ? 1264 : 900;
  const g = panel.getContext("2d");
  if (!g || typeof createImageBitmap !== "function") throw Error("browser");
  const w = panel.width, h = panel.height;
  g.fillStyle="#172292";
  g.fillRect(0,0,w,h);
  g.fillStyle="#ff6738";
  g.beginPath(); g.arc(w*.72,h*.45,h*.37,0,Math.PI*2);g.fill();
  g.lineWidth=h*.005;
  g.strokeStyle="#ffe9c9";
  for(let i=0;i<20;i++) {
    g.beginPath();
    g.ellipse(w*.72,h*.47,h*.41,h*.16,i*.095,0,Math.PI*2);
    g.stroke();
  }
  g.fillStyle="#fff6e8";
  g.font="bold "+Math.floor(h*.043)+"px Arial";
  g.fillText("SOUND     /     FORM",w*.092,h*.145);
  g.font="bold "+Math.floor(h*(square ? .193 : .27))+"px Georgia";
  g.fillText("Forma",w*.075,h*.82);
  g.fillStyle="#ffc332";
  g.fillRect(w*.085,h*.89,w*.3,h*.02);
  return createImageBitmap(panel);
}

export function previewCover(bitmap:ImageBitmap,frame:Frame,marked:boolean,example:boolean) {
  const canvas=document.createElement("canvas");
  const report=checkCover(bitmap,frame,canvas);
  return {report,marked,example,thumbnail:canvas.toDataURL("image/png")};
}
export type Snapshot = ReturnType<typeof previewCover>;

export async function exportCover(bitmap:ImageBitmap,r:CoverReport) {
  if(!r.crop.adequate) throw Error("resolution");
  const out=document.createElement("canvas");
  paintCrop(out,bitmap,r.crop,coverSize,r.frame.light);
  const png = await new Promise<Blob>((resolve,reject) =>
    out.toBlob(blob=>blob ? resolve(blob) : reject(Error("export")),"image/png"));
  return png;
}
export function savePng(png:Blob) {
  const a=document.createElement("a");
  const url=URL.createObjectURL(png);
  try {
    a.href=url; a.download="beranked-cover-808x632.png";
    document.body.appendChild(a);a.click();
  } finally { a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000); }
}
