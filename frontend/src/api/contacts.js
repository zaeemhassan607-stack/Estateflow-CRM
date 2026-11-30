import api from "./client";

export async function fetchContacts(filters = {}) {
  const params = Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== "" && value != null));
  const { data } = await api.get("/contacts", { params });
  return data;
}
export async function createContact(payload) {
  const { data } = await api.post("/contacts", payload);
  return data;
}
export async function updateContact(id, payload) {
  const { data } = await api.put(`/contacts/${id}`, payload);
  return data;
}
export async function deleteContact(id) {
  await api.delete(`/contacts/${id}`);
}
