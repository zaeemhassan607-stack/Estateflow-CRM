import api from "./client";

export async function fetchDemoDataStatus() { const { data } = await api.get("/admin/seed-demo-data"); return data; }
export async function seedDemoData() { const { data } = await api.post("/admin/seed-demo-data"); return data; }
export async function removeDemoData() { const { data } = await api.delete("/admin/seed-demo-data"); return data; }
