import api from "./client";

export async function fetchAnalytics(filters = {}) {
  const params = Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== "" && value != null));
  const { data } = await api.get("/analytics/overview", { params });
  return data;
}
