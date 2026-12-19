"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useAuth, useClerk } from "@clerk/nextjs";
import { api, ApiError, setApiAccessToken } from "@/lib/api";

export type Plan = "FREE" | "PRO" | "PREMIUM";
export type User = {
  id: string;
  email: string;
  plan: Plan;
  role: "USER" | "ADMIN";
  hasBillingProfile: boolean;
};

type SessionValue = {
  user: User | null;
  loading: boolean;
  error: string;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
};

const SessionContext = createContext<SessionValue | null>(null);

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const { signOut } = useClerk();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    if (!isLoaded) return;
    if (!isSignedIn) {
      setApiAccessToken(null);
      setUser(null);
      setError("");
      setLoading(false);
      return;
    }

    try {
      const token = await getToken();
      if (!token) {
        setApiAccessToken(null);
        setUser(null);
        setLoading(false);
        return;
      }
      setApiAccessToken(token);
      const result = await api<{ user: User }>("/api/auth/me");
      setUser(result.user);
      setError("");
    } catch (reason) {
      setUser(null);
      setApiAccessToken(null);
      if (reason instanceof ApiError && reason.status === 401) {
        setError("");
      } else {
        setError(reason instanceof Error ? reason.message : "Could not verify your session.");
      }
    } finally {
      setLoading(false);
    }
  }, [getToken, isLoaded, isSignedIn]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const logout = useCallback(async () => {
    setApiAccessToken(null);
    await signOut();
    setUser(null);
  }, [signOut]);

  const value = useMemo(() => ({ user, loading, error, refresh, logout }), [user, loading, error, refresh, logout]);
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionValue {
  const value = useContext(SessionContext);
  if (!value) throw new Error("useSession must be used inside SessionProvider.");
  return value;
}
