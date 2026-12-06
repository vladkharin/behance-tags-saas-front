import api from "../api/axios";
const viewed = new Set<string>();
export async function recordReportViewed(projectId: string): Promise<void> {
  const token = localStorage.getItem("token");
  const key = `${token}:${projectId}`;
  if (!token || viewed.has(key)) return;
  viewed.add(key);
  try {
    await api.post("/events/report-viewed", { projectId });
  } catch {
    viewed.delete(key);
  } // Measurement must never block the report.
}
