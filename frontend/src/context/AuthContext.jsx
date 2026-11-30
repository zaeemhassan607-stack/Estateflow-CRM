import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { TOKEN_KEY } from "../api/client";
import * as authApi from "../api/auth";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(localStorage.getItem(TOKEN_KEY)));

  // Restore the session on page load.
  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) return;
    authApi
      .fetchCurrentUser()
      .then(setUser)
      .catch(() => localStorage.removeItem(TOKEN_KEY))
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (email, password) => {
    const token = await authApi.login(email, password);
    localStorage.setItem(TOKEN_KEY, token);
    setUser(await authApi.fetchCurrentUser());
  }, []);

  const register = useCallback(
    async (data) => {
      await authApi.register(data);
      await login(data.email, data.password);
    },
    [login]
  );

  const refreshUser = useCallback(async () => {
    const current = await authApi.fetchCurrentUser();
    setUser(current);
    return current;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
