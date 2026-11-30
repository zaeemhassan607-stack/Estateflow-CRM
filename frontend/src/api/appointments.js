import api from "./client";

export async function fetchAppointments(filters = {}) {
  const params = Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== "" && value != null));
  const { data } = await api.get("/appointments", { params });
  return data;
}
export async function createAppointment(payload) {
  const { data } = await api.post("/appointments", payload);
  return data;
}
export async function updateAppointment(id, payload) {
  const { data } = await api.put(`/appointments/${id}`, payload);
  return data;
}
export async function updateAppointmentStatus(id, status) {
  const { data } = await api.patch(`/appointments/${id}/status`, null, { params: { status } });
  return data;
}
export async function deleteAppointment(id) {
  await api.delete(`/appointments/${id}`);
}
