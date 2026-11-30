import api from "./client";
export async function fetchDeals(filters = {}) {
  const params = Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== "" && value != null));
  const { data } = await api.get("/deals", { params });
  return data;
}
export async function createDeal(payload) { const { data } = await api.post("/deals", payload); return data; }
export async function updateDeal(id, payload) { const { data } = await api.put(`/deals/${id}`, payload); return data; }
export async function moveDeal(id, stage) { const { data } = await api.patch(`/deals/${id}/stage`, null, { params: { stage } }); return data; }
export async function deleteDeal(id) { await api.delete(`/deals/${id}`); }
