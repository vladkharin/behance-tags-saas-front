import type { WorkshopTool } from "../api/workshop";
import { AUDIT_TOOL_PATH, CASE_TOOL_PATH, COMPETITOR_TOOL_PATH, COVER_TOOL_PATH, DESCRIPTION_TOOL_PATH } from "../services/sourceAttribution";

export const workshopPaths: Record<WorkshopTool, string> = {
  title: CASE_TOOL_PATH, description: DESCRIPTION_TOOL_PATH, audit: AUDIT_TOOL_PATH,
  competitor: COMPETITOR_TOOL_PATH, cover: COVER_TOOL_PATH,
};

export function workshopPath(tool: string | null) {
  return tool && Object.hasOwn(workshopPaths, tool)
    ? workshopPaths[tool as WorkshopTool] : workshopPaths.title;
}
