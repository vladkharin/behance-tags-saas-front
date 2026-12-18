import {afterEach,expect,it,vi} from "vitest";
import {cleanup,fireEvent,render,screen} from "@testing-library/react";
import {AuthContext,type AuthContextType} from "../context/AuthContextInstance";
import {CaseOwner} from "../context/caseOwner";
import {MonitoredCase} from "../components/MonitoredCase";
import {analyticsService,type BehanceProject} from "../services/analyticsService";

vi.mock("../services/analyticsService",()=>({analyticsService:{getUserProjects:vi.fn()}}));
const load=vi.mocked(analyticsService.getUserProjects);
const take=vi.fn();
const user={id:"test",email:"designer@example.test"};
const entry={id:"p",userId:"test",title:"Test project",behanceId:"101",
  tags:["a","b","c"].map((name,i)=>({projectId:i===2?"other":"p",tag:{name}}))} as BehanceProject;
function picker(suspended=false){
  return <AuthContext.Provider value={{profile:user,user:"test",isAuthenticated:true} as AuthContextType}>
    <CaseOwner.Provider value={{epoch:1,owner:"account:test",suspended}}>
      <MonitoredCase en disabled={false} replacing onSelectCase={take}/>
    </CaseOwner.Provider>
  </AuthContext.Provider>;
}
afterEach(()=>{cleanup();load.mockReset();take.mockClear();});
it("reads only after opt-in and imports only checked tags from this exact project",async()=>{
  load.mockResolvedValueOnce([entry]);
  render(picker());
  expect(load).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText("Choose from monitoring"));
  fireEvent.change(await screen.findByRole("combobox"),{target:{value:"p"}});
  expect(screen.queryByText("c")).toBeNull();
  fireEvent.click(screen.getByRole("button",{name:"a"}));
  expect(take).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText(/Use title and selected tags/));
  expect(take).toHaveBeenCalledWith({title:entry.title,tags:"a",example:false,cover:null,caption:"",description:"",field:""});
  expect(load).toHaveBeenCalledTimes(1);
});
it("rejects foreign projects, recovers on retry, discards them on session changes",async()=>{
  load.mockResolvedValueOnce([{...entry,userId:"other"}]).mockResolvedValueOnce([entry]);
  const view=render(picker());
  fireEvent.click(screen.getByText("Choose from monitoring"));
  expect(await screen.findByRole("alert")).toBeInTheDocument();
  expect(screen.queryByRole("combobox")).toBeNull();
  fireEvent.click(screen.getByText("Choose from monitoring"));
  expect(await screen.findByRole("combobox")).toBeInTheDocument();
  view.rerender(picker(true));
  expect(screen.queryByRole("combobox")).toBeNull();
  view.rerender(picker());
  expect(screen.queryByRole("combobox")).toBeNull();
  expect(take).not.toHaveBeenCalled();
});
