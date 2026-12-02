import { createContext, ReactNode, useContext, useEffect, useState } from "react";
import { Role } from "@semtecsign/shared";
import { api } from "./api";
import { tokenStore } from "./tokenStore";

export interface AuthedUser {
  id: string;
  organizationId: string;
  email: string;
  name: string;
  role: Role;
}

interface AuthContextValue {
  user: AuthedUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (organizationName: string, name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthedUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const raw = localStorage.getItem("stx_user");
    if (raw && tokenStore.getAccess()) {
      setUser(JSON.parse(raw));
    }
    setLoading(false);
  }, []);

  function persist(authedUser: AuthedUser, accessToken: string, refreshToken: string) {
    tokenStore.set(accessToken, refreshToken);
    localStorage.setItem("stx_user", JSON.stringify(authedUser));
    setUser(authedUser);
  }

  async function login(email: string, password: string) {
    const { data } = await api.post("/auth/login", { email, password });
    persist({ ...data.user, organizationId: data.user.organizationId }, data.accessToken, data.refreshToken);
  }

  async function register(organizationName: string, name: string, email: string, password: string) {
    const { data } = await api.post("/auth/register", { organizationName, name, email, password });
    persist({ ...data.user, organizationId: data.organization.id }, data.accessToken, data.refreshToken);
  }

  function logout() {
    const refreshToken = tokenStore.getRefresh();
    if (refreshToken) api.post("/auth/logout", { refreshToken }).catch(() => undefined);
    tokenStore.clear();
    localStorage.removeItem("stx_user");
    setUser(null);
  }

  return <AuthContext.Provider value={{ user, loading, login, register, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
