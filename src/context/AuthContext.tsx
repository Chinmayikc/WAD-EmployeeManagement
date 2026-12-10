import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import type { User } from "../types";
import { apiClient } from "../api/client";
import { signIn } from "../api/auth";

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    const savedUser = window.localStorage.getItem("orbit_people_user");
    return savedUser ? JSON.parse(savedUser) as User : null;
  });
  const [token, setToken] = useState<string | null>(() => window.localStorage.getItem("orbit_people_token"));

  async function login(email: string, password: string) {
    const result = await signIn(email, password);
    setUser(result.user);
    setToken(result.token);
    window.localStorage.setItem("orbit_people_user", JSON.stringify(result.user));
    window.localStorage.setItem("orbit_people_token", result.token);
  }

  function logout() {
    void apiClient.post("/auth/logout").catch(() => undefined);
    setUser(null);
    setToken(null);
    window.localStorage.removeItem("orbit_people_user");
    window.localStorage.removeItem("orbit_people_token");
  }

  const value = useMemo(
    () => ({ user, isAuthenticated: Boolean(token && user), login, logout }),
    [user, token],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider.");
  }
  return context;
}
