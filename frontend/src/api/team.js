import api from "./client";
export async function fetchTeam() { const { data } = await api.get("/team"); return data; }
export async function createTeamMember(payload) { const { data } = await api.post("/team", payload); return data; }
export async function updateTeamMember(id, payload) { const { data } = await api.patch(`/team/${id}`, payload); return data; }
export async function updateMyProfile(payload) { const { data } = await api.patch("/auth/me", payload); return data; }
export async function changeMyPassword(payload) { await api.post("/auth/change-password", payload); }
