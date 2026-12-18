import { center, cropCover, type Dimensions } from "./coverAnalysis";

type Pixels = Pick<ImageData,"width"|"height"|"data">;

// At minimum zoom only one axis is cropped. Slide a window along it and
// discount details touching the cut line. Equal scores prefer the center.
export function detailFrame(image:Pixels, source:Dimensions, light:boolean) {
  const {data,width:w,height:h}=image;
  if(w<3 || h<3 || data.length!==w*h*4)return null;
  const crop=cropCover(source,center);
  if(!crop.adequate || crop.fraction>.98)return null;
  const horizontal=crop.width<source.width-.01;
  const n=horizontal?w:h;
  const span=Math.round(n*crop.fraction);
  if(span<4)return null;
  const bins=new Float64Array(n);
  const luma=new Uint8Array(w*h);
  let total=0;
  for(let i=0;i<luma.length;i++){
    const j=i*4, alpha=data[j+3]/255;
    luma[i]=Math.round(alpha*(.2126*data[j]+.7152*data[j+1]+.0722*data[j+2])+(1-alpha)*(light?255:24));
  }
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
    const i=y*w+x;
    const edge=Math.max(Math.abs(luma[i]-luma[i-1]),Math.abs(luma[i]-luma[i-w]));
    if(edge<28)continue;
    bins[horizontal?x:y]+=edge;
    total+=edge;
  }
  if(total<28*50)return null;
  const margin=Math.max(1,Math.floor(span*.04));
  function score(offset:number) {
    let mass=0;
    for(let i=0;i<span;i++)mass+=bins[offset+i]*Math.min(1,i/margin,(span-1-i)/margin);
    return Math.round(100*mass/total);
  }
  const initial=Math.round((n-span)/2);
  let best=initial;
  const before=score(initial);
  let after=before;
  for(let i=0;i<=n-span;i++){
    const s=score(i);
    if(s>after || (s===after && Math.abs(initial-i)<Math.abs(initial-best))){best=i;after=s;}
  }
  const position=Math.round((best+span/2)*100/n);
  const actual=Math.max(0,Math.min(n-span,Math.round(position*n/100-span/2)));
  after=score(actual);
  if(after-before<5)return null;
  return {before,after,frame:{...center,light,[horizontal?"x":"y"]:position}};
}

export function inspectDetail(image:ImageBitmap) {
  const canvas=document.createElement("canvas");
  const scale=Math.min(1,400/Math.max(image.width,image.height));
  canvas.width=Math.max(1,Math.round(image.width*scale));
  canvas.height=Math.max(1,Math.round(image.height*scale));
  const ctx=canvas.getContext("2d");
  if(!ctx)return null;
  ctx.drawImage(image,0,0,canvas.width,canvas.height);
  const data=ctx.getImageData(0,0,canvas.width,canvas.height);
  return {light:detailFrame(data,image,true),dark:detailFrame(data,image,false)};
}

// Protect a point explicitly chosen by the author. A high-contrast background
// must never override a marked logo, even when it would improve the edge score.
export function containsFocus(source:Dimensions, proposed:typeof center, point:typeof center) {
  const box=cropCover(source,proposed);
  const x=(source.width*point.x/100-box.left)/box.width;
  const y=(source.height*point.y/100-box.top)/box.height;
  return x>=.04 && x<=.96 && y>=.04 && y<=.96;
}
