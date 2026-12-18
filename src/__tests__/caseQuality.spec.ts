import {describe,it,expect} from "vitest";
import {runAudit,emptyAudit,topicSummary} from "../utils/projectAudit";
import {compareTopics} from "../utils/compareTopics";
import {findReferences} from "../utils/referenceProjects";
import {compareSheet,comparisonText,blank,validateSheet} from "../utils/competitorAnalysis";
import {buildCaseTitles} from "../utils/caseTitle";
import {notesToFacts} from "../utils/briefNotes";
import {composeDescription,outputText} from "../utils/caseDescription";
import {detailFrame,containsFocus} from "../utils/coverFocus";

const issues=(title:string,description:string)=>runAudit({...emptyAudit,title,description},false)
  .filter(item=>item.id.startsWith("topic-"));
describe("Topic evidence in a project review",()=>{
  it.each([
    ["Смена — обмен сменами для медсестёр","В этом проекте я спроектировал форму заказа запчастей для грузовых автомобилей."],
    ["Луг — дизайн упаковки чая","Нарисовал план зала филармонии и схему прохода на балкон."],
    ["Север — айдентика бренда уличной одежды","Сделал приложение для вызова такси до аэропорта."],
    ["BeRanked — дашборд аналитики","Я сделал фирменную упаковку для шоколада и конфет."],
    ["Бронирование отелей","Врач видит записи на сегодня."],
    ["Проект школы","Отрисовали серию для пекарни."],
    ["Приложение для питомцев","Подготовил карточки квартир в новом районе."],
    ["Фитнес в зале","Собрали билеты в музей."],
    ["Макияж для сцены","Итогом стал кабинет для пациентов."],
    ["Билеты в театр","Пользователь выбирает модель кроссовок."],
    ["Healthcare appointment booking","We created a pizza delivery app."],
    ["Real estate search","Designed a veterinary service."],
    ["Cosmetics packaging","I designed the layout of a museum."],
    ["Credit cards","An app for fitness trainers."],
    ["Online courses","I built a mobile app for doctors."],
    ["Coffee delivery","We designed a streetwear store."],
    ["Taxi operator","We ship spare parts."],
    ["Travel planner","This project helps students choose a school."],
    ["Car repair","Our final deliverable was a map of the theatre."],
    ["Проект для кофейни","A solution for booking flights."],
  ])("quotes mismatched fields for %s",(title,description)=>{
    const found=issues(title,description);
    expect(found).toHaveLength(1);
    expect(found[0].field).toBe("description");
    expect(found[0].text).toContain("«");
  });
  it.each([
    ["Медицина","We built a tool for nurses."],
    ["Медсёстры","Сервис помогает медсестрам вызвать такси."],
    ["Сервис для врачей","Мы не делали приложение для такси."],
    ["Фитнес","Без доставки еды на дом."],
    ["Mobile banking app","We designed a mobile banking app."],
    ["Nurse shift calendar","We ruled out taxi booking."],
    ["Медицинская клиника","https://demo.test/restaurant restaurant@example.org"],
    ["Сервис такси","Список для водителей в приложении к договору."],
    ["Финтех","Сводка для инвестиций и кредитов."],
    ["Плакат для театра","Выпустили серию афиш для театра."],
    ["Analytics dashboard","We track payments in real time."],
    ["Север","Сделали фирменный знак."],
  ])("avoids guessing about %s",(title,description)=>expect(issues(title,description)).toEqual([]));
  it("reports uncertainty for unknown topics",()=>{
    expect(topicSummary({...emptyAudit,title:"Север",description:"На берегу."},[],false)).toMatch(/не удалось/);
    expect(runAudit({...emptyAudit,title:"Север",description:"Ок."},false).some(i=>i.id==="thin")).toBe(true);
  });
});

it("keeps the task in the lead title and composes an editable description from unordered notes",()=>{
  const [lead]=buildCaseTitles({brand:"Смена",work:"Мобильное приложение",subject:"Медицина",detail:"Обмен сменами между медсёстрами",language:"ru"});
  expect(lead.text).toBe("Смена — обмен сменами между медсёстрами");
  const notes=notesToFacts("Роль: UX-дизайнер\nупростить обмен сменами\nОбъединил выбор даты и поиск коллеги. В прототипе осталось 3 экрана вместо 7.","ru");
  expect(notes).toMatchObject({role:"UX-дизайнер",task:"упростить обмен сменами",result:"В прототипе осталось 3 экрана вместо 7."});
  expect(outputText(composeDescription(notes,"ru"))).toContain("Нужно было упростить обмен сменами.");
  expect(notesToFacts("Goal: simplify scheduling\nI merged the steps. We delivered the prototype.","en")).toMatchObject({task:"simplify scheduling",process:"I merged the steps.",result:"We delivered the prototype."});
});
it("does not mistake the same UI field for the same product",()=>{
  const source={title:"Смена — приложение для медсестёр",field:"UI/UX",tags:["mobile app","healthcare"]};
  const match=compareTopics(source,[{...source,title:"Pizza delivery",tags:["mobile app","pizza delivery","restaurant"]}],false);
  expect(match.included).toEqual([]);
  expect(match.rows).toEqual([]);
});
it("selects real dated references while excluding unrelated projects and the project itself",()=>{
  const own={...blank,title:"BeRanked — SaaS Dashboard UI/UX for Behance Search",tags:"dashboard, web app, data visualization"};
  const others=findReferences(own).map(r=>r.entry);
  expect(others).toHaveLength(3);
  const sheet={own,others,sample:false};
  expect(validateSheet(sheet,false,"2026-12-18")).toBeNull();
  const view=compareSheet(sheet,false);
  expect(view.included).toHaveLength(3);
  expect(comparisonText(view,false,false).match(/архивный срез/g)).toHaveLength(3);
  expect(findReferences(others[0]).some(r=>r.entry.url===others[0].url)).toBe(false);
  expect(findReferences({...blank,title:"Логотип пекарни",tags:"design, Figma"})).toEqual([]);
});
it("moves toward high-contrast detail when useful and avoids inventing a focus on an empty image",()=>{
  const width=320,height=180,data=new Uint8ClampedArray(width*height*4);
  const src={width:1600,height:900};
  expect(detailFrame({width,height,data},src,true)).toBeNull();
  for(let y=36;y<120;y++)for(let x=15;x<38;x+=2)data[(y*width+x)*4+3]=255;
  const result=detailFrame({width,height,data},src,true)!;
  expect(result.frame.x).toBeLessThan(50);
  expect(result.after).toBeGreaterThan(result.before);
  expect(detailFrame({width,height,data},{width:600,height:335},true)).toBeNull();
});
it("respects a manually selected focal point even when the background has stronger edges",()=>{
  const selected={x:10,y:50,zoom:100,light:true};
  const source={width:1600,height:900};
  expect(containsFocus(source,{...selected,x:61},selected)).toBe(false);
  expect(containsFocus(source,{...selected,x:35},selected)).toBe(true);
});
it.each([
  ["Брендинг кофейни","Logo and identity for a coffee shop","Общая тема"],
  ["Bank app","Упаковка для банки варенья","Возможно"],
  ["Typo poster","Типографический плакат","Формат работы совпадает"],
  ["Не UI, а моушн","Motion graphics for app launch","Формат работы совпадает"],
  ["Apple Studio rebrand","Фотосъёмка яблок для фермы","неясна"],
  ["Mockup Pack","Иллюстрации к детской книге","неясна"],
])("distinguishes format evidence from subject evidence for %s",(title,description,expected)=>{
  const data={...emptyAudit,title,description};
  expect(topicSummary(data,runAudit(data,false),false)).toContain(expected);
});
