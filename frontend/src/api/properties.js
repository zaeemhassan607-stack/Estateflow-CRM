import api from "./client";

export async function fetchProperties(filters = {}) {
  const params = Object.fromEntries(
    Object.entries(filters).filter(([, value]) => value !== "" && value != null)
  );
  const { data } = await api.get("/properties", { params });
  return data;
}

export async function createProperty(payload) {
  const { data } = await api.post("/properties", payload);
  return data;
}

export async function updateProperty(id, payload) {
  const { data } = await api.put(`/properties/${id}`, payload);
  return data;
}

export async function deleteProperty(id) {
  await api.delete(`/properties/${id}`);
}
