import { useLocation } from "react-router-dom";
import { reviewSource } from "../../services/entry";
import { useTranslation } from "react-i18next";
import { ProjectLinkForm } from "../ProjectLinkForm";

export function DemoProjectLinkForm({ onAccountContinue }: { onAccountContinue?: () => void }) {
  const { t } = useTranslation();
  const review = reviewSource(new URLSearchParams(useLocation().search));
  return <ProjectLinkForm idPrefix="demo-project" cta="demo_project_submit" title={t(review ? "dashboard.demo.reviewTitle" : "dashboard.demo.projectTitle")} description={t(review ? "dashboard.demo.reviewDescription" : "dashboard.demo.projectDescription")} onAccountContinue={onAccountContinue} />;
}
