import { layout } from "./coverReview";
export const coverSize = { width:808, height:632 };
export const thumbnailSize = { width:202, height:158 };
export const center = { x:50, y:50, zoom:100, light:true };
export type Frame = typeof center & {fit?:boolean};
export type Dimensions = {width:number; height:number};
export type Crop = Dimensions & {left:number; top:number; fraction:number; adequate:boolean; edgeGap:number; inset?:Dimensions & {left:number;top:number}};
export type CoverMetrics = { range:number; border:number; alpha:number };
export type CoverReport = { source:Dimensions; frame:Frame; crop:Crop; metrics:CoverMetrics; layout?:ReturnType<typeof layout> };
export const clamp = (n:number,min:number,max:number)=>Math.min(max,Math.max(n,min));

// All coordinates refer to the displayed, EXIF-oriented source, including the
// region that will fall outside the export. Never round up to clear the minimum.
export function cropCover(source:Dimensions, frame:Frame):Crop {
  if (![source.width,source.height,frame.x,frame.y,frame.zoom].every(Number.isFinite) ||
    source.width<=0 || source.height<=0) throw new RangeError("dimensions");
  if (frame.fit) {
    // Relative destination coordinates keep the preview and export in sync.
    const scale=Math.min(coverSize.width/source.width,coverSize.height/source.height);
    const width=Math.min(1,source.width*scale/coverSize.width);
    const height=Math.min(1,source.height*scale/coverSize.height);
    return {...source,left:0,top:0,fraction:1,edgeGap:.5,
      adequate:source.width>=coverSize.width && source.height>=coverSize.height,
      inset:{width,height,left:(1-width)/2,top:(1-height)/2}};
  }
  const scale = Math.min(source.width/coverSize.width,source.height/coverSize.height)*100/clamp(frame.zoom,100,300);
  const width = Math.min(source.width,coverSize.width*scale);
  const height = Math.min(source.height,coverSize.height*scale);
  const px = source.width*clamp(frame.x,0,100)/100;
  const py = source.height*clamp(frame.y,0,100)/100;
  const left = clamp(px-width/2,0,source.width-width);
  const top = clamp(py-height/2,0,source.height-height);
  const edgeGap = Math.max(0, Math.min((px-left)/width, (left+width-px)/width, (py-top)/height,(top+height-py)/height));
  return { left,top,width,height,edgeGap, fraction:width*height/(source.width*source.height),adequate:scale>=1-1e-10 };
}

// Evaluate the thumbnail itself, not the full-size file. Use a robust range
// between luminance percentiles, not a WCAG or legibility claim. Composite
// transparency on the selected background for the same result as the PNG.
export function measureThumbnail({data,width,height}:Pick<ImageData,"data"|"width"|"height">,light:boolean):CoverMetrics {
  if (width<2 || height<2 || data.length!==width*height*4) throw new RangeError("pixels");
  const histogram = new Uint32Array(256);
  const pixels = new Uint8Array(width*height);
  let transparency=0, border=0, edges=0;
  const margin = Math.ceil(Math.min(width,height)*.04);
  for (let y=0;y<height;y++) {
    for (let x=0;x<width;x++) {
      const n=y*width+x, i=n*4;
      const a = data[i+3]/255;
      if (a<1) transparency++;
      const l = Math.round((.2126*data[i]+.7152*data[i+1]+.0722*data[i+2])*a + (light?255:24)*(1-a));
      histogram[l]++;
      pixels[n]=l;
      if (x>0 && Math.abs(l-pixels[n-1])>=28) {
        edges++;
        if (x<=margin || y<margin || x>=width-margin || y>=height-margin) border++;
      }
      if (y>0 && Math.abs(l-pixels[n-width])>=28) {
        edges++;
        if (x<margin || y<=margin || x>=width-margin || y>=height-margin) border++;
      }
    }
  }
  function percentile(p:number) {
    let count=0;
    for(let i=0;i<256;i++) {
      count+=histogram[i];
      if(count>=width*height*p) return i;
    }
    return 255;
  }
  return { range:percentile(.95)-percentile(.05), border:edges<100 ? 0 : border/edges, alpha:transparency/(width*height) };
}

export function paintCrop(canvas:HTMLCanvasElement,image:CanvasImageSource,crop:Crop,size:Dimensions,light:boolean) {
  canvas.width=size.width;
  canvas.height=size.height;
  const ctx=canvas.getContext("2d",{willReadFrequently:true});
  if (!ctx) throw Error("browser");
  ctx.imageSmoothingEnabled=true;
  ctx.imageSmoothingQuality="high";
  const rect=crop.inset ?? {left:0,top:0,width:1,height:1};
  ctx.drawImage(image,crop.left,crop.top,crop.width,crop.height,
    rect.left*size.width,rect.top*size.height,rect.width*size.width,rect.height*size.height);
  const pixels = size.width === thumbnailSize.width ? ctx.getImageData(0,0,size.width,size.height) : null;
  ctx.globalCompositeOperation="destination-over";
  ctx.fillStyle=light ? "#ffffff":"#181818";
  ctx.fillRect(0,0,size.width,size.height);
  ctx.globalCompositeOperation="source-over";
  return pixels;
}

export function checkCover(image:ImageBitmap,frame:Frame,canvas:HTMLCanvasElement):CoverReport {
  const source={width:image.width,height:image.height};
  const crop=cropCover(source,frame);
  const data=paintCrop(canvas,image,crop,thumbnailSize,frame.light);
  if (!data) throw Error("browser");
  return { source,crop,frame,metrics:measureThumbnail(data,frame.light), layout:layout(data,frame.light) };
}

export const pixels=(n:number)=>Math.floor(n+1e-6);
export const pct=(n:number)=>Math.round(n*100);
export function formatSize(size:Dimensions) {return pixels(size.width)+" × "+pixels(size.height);}
export function recommendation(r:CoverReport,en:boolean,marked:boolean) {
  const {crop:c,metrics:m,source:s}=r;
  const problems:{kind:"required"|"review"|"info";text:string}[]=[];
  if (!c.adequate) {
    const maxZoom=Math.floor(Math.min(s.width/808,s.height/632)*100);
    problems.push({kind:"required", text:maxZoom<100
      ? en ? "Re-export the source at 808 × 632 px or larger. Increasing the size of this preview will not restore detail."
        : "Выгрузите исходник заново с размером от 808 × 632 пикселей. Растягивание миниатюры не восстановит детали."
      : en ? "Reduce zoom to "+maxZoom+"% or less to keep at least 808 × 632 source pixels."
        : "Уменьшите масштаб до "+maxZoom+"% или ниже, чтобы сохранить в кадре минимум 808 × 632 пикселя."});
  }
  if (marked && !c.inset && c.edgeGap<.08-1e-10) problems.push({kind:"review",text:en
    ? "The selected point is close to an edge. Check that the entire subject fits, or add space around it in the source."
    : "Отмеченная точка у края. Проверьте, помещается ли объект целиком. При необходимости добавьте поля в исходнике."});
  if (m.range<48) problems.push({kind:"review",text:en
    ? "Most pixels are similar in brightness. Check the subject at thumbnail size. Try a lighter or darker background if it blends in."
    : "У большинства пикселей близкая яркость. Проверьте, выделяется ли объект в миниатюре. Если он сливается с фоном, измените яркость фона."});
  if(m.border>.34) problems.push({kind:"review",text:en
    ? "Many sharp edges sit near the frame. Check for cropped lettering or a cut-off logo."
    : "Много резких границ по краям кадра. Проверьте, сохранились ли целиком надпись или знак."});
  if (c.inset) {
    const padding=100-pct(c.inset.width*c.inset.height);
    if(padding>0) problems.push({kind:"info",text:en
      ? "Padding fills "+padding+"% of the cover. The whole image fits, but the subject is smaller. Check the lettering at thumbnail size."
      : "Поля занимают "+padding+"% обложки. Картинка помещается целиком, но объект стал меньше. Проверьте, читается ли текст на миниатюре."});
  }
  if (m.alpha>0 && !c.inset) problems.push({kind:"info",text:en ? "The image contains transparency. Try both backgrounds. The PNG includes the selected one."
    :"Есть прозрачные пиксели. Сравните оба фона. В PNG попадёт выбранный фон."});
  if (c.fraction<.995) problems.push({kind:"info",text:en
    ? "The frame excludes "+(100-pct(c.fraction))+"% of the original area. Check the shaded parts for important details."
    : "За рамкой осталось "+(100-pct(c.fraction))+"% площади. Проверьте, нет ли в затемнённой части важных деталей."});
  if (!problems.some(p=>p.kind!=="info")) problems.unshift({kind:"info",text:en
    ? "Enough pixels for export. Check the thumbnail by eye. Is the subject recognizable and the title readable?"
    : "Разрешения хватает. Посмотрите на миниатюру. Можно ли узнать главный объект и прочитать название?"});
  return problems;
}
export function coverReportText(r:CoverReport,en:boolean,marked:boolean) {
  const label=en?"Cover check":"Проверка обложки";
  return [label+" · BeRanked",
    (en?"Source ":"Исходник ")+formatSize(r.source)+" px",
    (en?"Crop ":"Кадр ")+formatSize(r.crop)+" px · "+pct(r.crop.fraction)+"%",
    (en?"Top left ":"Левый верхний угол ")+pixels(r.crop.left)+", "+pixels(r.crop.top)+" px",
    r.frame.fit ? en?"Fit entire image":"Вместить целиком" : (en?"Zoom ":"Масштаб ")+r.frame.zoom+"%",
    (en?"Thumbnail brightness range ":"Разброс яркости миниатюры ")+r.metrics.range+" / 255",
    r.frame.light ? en?"White background":"Белый фон" : en?"Dark background":"Тёмный фон",
    ...recommendation(r,en,marked).map(p=>"• "+p.text),
    "https://help.behance.net/hc/en-us/articles/204483484-Guide-Cover-Image-Project-Title",
  ].join("\n");
}
