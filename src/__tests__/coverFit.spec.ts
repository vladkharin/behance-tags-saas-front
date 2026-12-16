import {describe, expect, it, vi} from "vitest";
import {center, coverReportText, cropCover, coverSize, paintCrop, recommendation, thumbnailSize} from "../utils/coverAnalysis";

describe("fit inside a Behance cover",()=>{
  const frame={...center,zoom:200,x:10,fit:true,light:false};
  it.each([
    [1600,900,28,true],[1264,1264,22,true],[808,632,0,true],[404,316,0,false],[807,1480,57,false],
  ] as const)("keeps all pixels of %ix%i and reports padding",(width,height,padding,adequate)=>{
    const source={width,height};
    const crop=cropCover(source,frame);
    expect(crop).toMatchObject({...source,left:0,top:0,fraction:1,adequate});
    const dest=crop.inset!;
    expect(dest.left*2+dest.width).toBeCloseTo(1);
    expect(dest.top*2+dest.height).toBeCloseTo(1);
    expect(dest.width*808/(dest.height*632)).toBeCloseTo(width/height);
    const report={frame,crop,source,metrics:{alpha:padding/100,range:82,border:0}};
    const ru=coverReportText(report,false,true);
    expect(ru).toContain("Вместить целиком");
    expect(ru).toContain("Тёмный фон");
    expect(ru).not.toMatch(/Масштаб|прозрачные|точка у края/);
    const tips=recommendation(report,true,true);
    expect(tips.some(p=>p.kind==="required")).toBe(!adequate);
    expect(tips.some(p=>p.text.includes("Padding fills "+padding+"%"))).toBe(!!padding);
  });
  it("uses the same placement with padding at thumbnail and output scale",()=>{
    const source={width:1672,height:941};
    const crop=cropCover(source,frame);
    const ctx={drawImage:vi.fn(),getImageData:vi.fn(),fillRect:vi.fn(),fillStyle:""};
    const canvas={getContext:()=>ctx} as unknown as HTMLCanvasElement;
    for(const size of [thumbnailSize,coverSize]) paintCrop(canvas,source as ImageBitmap,crop,size,false);
    const [thumb,png]=ctx.drawImage.mock.calls;
    expect(thumb.slice(0,5)).toEqual([source,0,0,1672,941]);
    expect(png.slice(5)).toEqual(thumb.slice(5).map((n:number)=>n*4));
    expect(ctx.fillStyle).toBe("#181818");
  });
});
