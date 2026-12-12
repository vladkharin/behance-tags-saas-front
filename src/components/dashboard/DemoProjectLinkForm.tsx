import { useTranslation } from "react-i18next";
import { ProjectLinkForm } from "../ProjectLinkForm";

export function DemoProjectLinkForm({ onAccountContinue }: { onAccountContinue?: () => void }) {
  const { t } = useTranslation();
  return <ProjectLinkForm idPrefix="demo-project" cta="demo_project_submit" title={t("dashboard.demo.projectTitle")} description={t("dashboard.demo.projectDescription")} onAccountContinue={onAccountContinue} />;
}
