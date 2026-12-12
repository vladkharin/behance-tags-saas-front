import api from "../api/axios";
const viewed = new Set<string>();
export async function recordReportViewed(projectId: string): Promise<void> {
  let key: string | undefined;
  try {
    const token = localStorage.getItem("token");
    // A long-open SPA can return on a later day without reloading. The caller
    // still requires an explicitly visible report; no timer sends observations.
    key = `${token}:${projectId}:${new Date().toISOString().slice(0, 10)}`;
    if (!token || viewed.has(key)) return;
    viewed.add(key);
    await api.post("/events/report-viewed", { projectId });
  } catch {
    if (key) viewed.delete(key);
  } // Measurement must never block the report.
}
