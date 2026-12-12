import { useTranslation } from "react-i18next";
import { useLocation } from "react-router-dom";
import { GUIDE_PROJECT_CTAS } from "../../services/acquisition";
import { ProjectLinkForm } from "../ProjectLinkForm";

export function GuideProjectLinkForm() {
  const { pathname } = useLocation();
  const { t } = useTranslation();
  const cta = GUIDE_PROJECT_CTAS[pathname as keyof typeof GUIDE_PROJECT_CTAS];
  if (!cta) return null;
  const context = cta === "guide_tags_project_submit" ? "tags" : "stats";
  return <ProjectLinkForm idPrefix="guide-project" cta={cta} title={t(`guides.projectLink.${context}Title`)} description={t(`guides.projectLink.${context}Description`)} />;
}
