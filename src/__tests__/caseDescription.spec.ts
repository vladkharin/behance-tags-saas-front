import { afterEach, describe, expect, it } from "vitest";
import {
  addedNumbers, baseParagraph, composeDescription, descriptionIssue, descriptionLength,
  emptyFacts, factLimits, outputText, reviewDescription, samples, textForTags,
} from "../utils/caseDescription";
import { readDescription, saveDescription } from "../utils/descriptionSession";

describe("Fact-only case descriptions", () => {
  afterEach(()=>sessionStorage.clear());
  it("preserves sample origin after rewriting, saving and restoring a walkthrough", () => {
    const original = composeDescription(samples.ru[0],"ru");
    const facts = {...emptyFacts,task:"Изменить таблицу",role:"Собрал прототип"};
    expect(saveDescription(composeDescription(facts,"ru",original))).toBe(true);
    expect(readDescription()?.sample).toBe(true);
    expect(composeDescription(facts,"ru").sample).toBeUndefined();
  });
  for (const language of ["ru","en"] as const) {
    for (const example of samples[language]) {
      it("preserves input facts and adds no numbers for " + example.title, () => {
        for (const result of ["",example.result,language==="ru"?"Концепт для iOS 17. Эффект не проверен.":"Concept for iOS 17. Impact has not been measured."]) {
          const facts = {...example,result};
          const draft = composeDescription(facts,language);
          for (const compact of [false,true]) {
            const variant = {...draft,compact};
            expect(addedNumbers(variant)).toEqual([]);
            expect(outputText(variant)).not.toContain("undefined");
            expect(outputText(variant)).not.toContain(example.title);
            if (result) expect(outputText(variant)).toContain(result);
            else expect(outputText(variant)).not.toContain(example.result);
            expect(textForTags(variant)).toBe(facts.title+"\n\n"+outputText(variant));
          }
        }
      });
    }
  }

  it.each([
    ["UX designer","I worked as a UX designer."],
    ["Illustrator","I worked as an Illustrator."],
    ["I led the editorial team","I led the editorial team."],
    ["My task was to design the cover.","My task was to design the cover."],
  ])("handles English roles without doubling the subject %s",(role,expected)=>{
    expect(baseParagraph(composeDescription({...samples.en[0],role},"en"),"role")).toBe(expected);
  });

  it.each([
    ["Сделать витрину понятнее","Нужно было сделать витрину понятнее."],
    ["Сеть кофеен искала свой стиль","Сеть кофеен искала свой стиль."],
    ["iOS без рекламы","iOS без рекламы."],
    ["Я отвечала за витрину.","Я отвечала за витрину."],
  ])("uses a lead-in only when suitable for %s",(task,expected)=>{
    expect(baseParagraph(composeDescription({...samples.ru[0],task},"ru"),"task")).toBe(expected);
  });

  it("distinguishes known measurements from newly edited numbers",()=>{
    const draft=composeDescription({...samples.ru[0],result:"Время сократилось на 4,5%."},"ru");
    expect(reviewDescription(draft)).toContain("evidence");
    expect(addedNumbers(draft)).toEqual([]);
    draft.edited.result="Рост продаж на 45%. Было 4,5%.";
    expect(addedNumbers(draft)).toEqual(["45%"]);
    const revised=composeDescription({...samples.ru[0],task:"Помочь отличать сорта"},"ru",draft);
    expect(outputText(revised)).toContain("Рост продаж на 45%.");
    expect(addedNumbers(revised)).toEqual(["45%","4,5%"]);
  });

  it("keeps facts, edited blocks and the selected length in the tab draft",()=>{
    const draft=composeDescription(samples.ru[0],"ru");
    draft.edited.task="В магазине покупатели путали этикетки.";
    draft.compact=true;
    expect(saveDescription(draft)).toBe(true);
    expect(readDescription()).toEqual(draft);
    expect(localStorage.getItem("beranked:case-description:v1")).toBeNull();
    expect(saveDescription(null)).toBe(true);
    expect(readDescription()).toBeNull();
  });

  it("rejects malformed or oversized session snapshots",()=>{
    for (const raw of ["{","null",JSON.stringify({facts:emptyFacts,language:"ru",edited:{},compact:false}),
      JSON.stringify({...composeDescription(samples.ru[0],"ru"),edited:{role:"x".repeat(2001)}})]) {
      sessionStorage.setItem("beranked:case-description:v1",raw);
      expect(readDescription()).toBeNull();
    }
  });

  it("counts paragraph breaks and multi-code-point emoji in the actual copied text",()=>{
    expect(descriptionLength("Роль.\n\nТекст.")).toBe(13);
    if (typeof Intl.Segmenter==="function") expect(descriptionLength("👩‍🎨")).toBe(1);
  });

  it.each([
    ["task","","task"],["task","---","invalid"],["role","https://example.com","link"],
    ["role","aa@example.com","link"],["result","Моя работа.","duplicate"],
    ["process","я".repeat(factLimits.process+1),"length"],
  ])("validates %s without putting content in telemetry",(field,input,reason)=>{
    const facts = { ...samples.ru[0], task:"Моя работа", [field]:input };
    expect(descriptionIssue(facts)).toEqual({ field, reason });
    expect(()=>composeDescription(facts,"ru")).toThrow();
  });
});
