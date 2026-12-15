import { useContext } from "react";
import { useNavigate } from "react-router-dom";
import { CaseWorkspace } from "./caseWorkspace";
import { receiveAudit, type AuditOffer } from "../utils/projectAudit";

export function useAuditTransfer() {
  const {setAudit}=useContext(CaseWorkspace);
  const navigate=useNavigate();
  return (offer:AuditOffer)=>{
    setAudit(s=>receiveAudit(s,offer));
    navigate("/behance-project-audit");
  };
}
