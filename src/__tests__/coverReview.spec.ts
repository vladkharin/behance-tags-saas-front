import {describe,it,expect} from "vitest";
import {designReview,goals,layout,type Goal} from "../utils/coverReview";
import {center,cropCover,measureThumbnail} from "../utils/coverAnalysis";

function fixture(side:number,seed:number){
  const w=202,h=158;
  const data=new Uint8ClampedArray(w*h*4);
  for(let i=0;i<w*h;i++){
    const cell=Math.floor(i%w*3/w)+3*Math.floor(Math.floor(i/w)*3/h);
    const color=cell===side&&i%(2+seed%5)===0?255:seed;
    data.set([color,color,color,255],i*4);
  }
  return {width:w,height:h,data};
}
describe("design critique",()=>{
  it.each(Array.from({length:54},(_,i)=>i))("localises a synthetic patch without naming it %i",n=>{
    const source={width:1600,height:900};
    const img=fixture(n%9,n);
    const d=layout(img,true);
    expect(d.cells.indexOf(Math.max(...d.cells))).toBe(n%9);
    expect(d.cells.reduce((a,b)=>a+b)).toBe(d.changes);
    const report={source,layout:d,metrics:measureThumbnail(img,true),frame:center,crop:cropCover(source,center)};
    for(const en of [false,true]){
      const goal=(Object.keys(goals) as Goal[])[n%8];
      const review=designReview(report,goal,true,en,"no")!;
      expect(review.text).toContain(goals[goal].label[en?1:0]);
      expect(review.text).toContain(goals[goal].question[en?1:0]);
      expect(review.text).toContain("28%");
      expect(review.text).not.toMatch(/undefined|NaN|guarantee|гаранти/);
    }
  });
  it("composites alpha and abstains on a blank image",()=>{
    const img=fixture(2,5);
    img.data.fill(0);
    const d=layout(img,false);
    expect(d.flat).toBe(true);
    expect(d.palette).toEqual([{hex:"#181818",share:1}]);
    expect(layout(img,true).palette[0].hex).toBe("#FFFFFF");
    const result=designReview({source:img,layout:d,frame:center,crop:cropCover(img,center),metrics:measureThumbnail(img,false)},"ui",false,false,"yes")!;
    expect(result.change+result.tip+result.result).toBe("");
    expect(result.text).toContain("один цвет");
  });
});
