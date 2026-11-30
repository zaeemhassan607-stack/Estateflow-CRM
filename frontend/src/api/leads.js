import api from "./client";

export async function fetchLeads(filters = {}) {
  const params = Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== "" && value != null));
  const { data } = await api.get("/leads", { params });
  return data;
}
export async function createLead(payload) {
  const { data } = await api.post("/leads", payload);
  return data;
}
export async function updateLead(id, payload) {
  const { data } = await api.put(`/leads/${id}`, payload);
  return data;
}
export async function deleteLead(id) {
  await api.delete(`/leads/${id}`);
}
