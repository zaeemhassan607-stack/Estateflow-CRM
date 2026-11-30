import api from "./client";

export async function login(email, password) {
  // FastAPI's OAuth2 login expects form fields, with the email sent as "username".
  const body = new URLSearchParams({ username: email, password });
  const { data } = await api.post("/auth/login", body);
  return data.access_token;
}

export async function register({ full_name, email, password }) {
  const { data } = await api.post("/auth/register", { full_name, email, password });
  return data;
}

export async function fetchCurrentUser() {
  const { data } = await api.get("/auth/me");
  return data;
}

export async function fetchHealth() {
  const { data } = await api.get("/health");
  return data;
}
