import { useState, useCallback, useEffect } from "react";

export interface SessionUser {
  userId: number;
  role: string;
  requiresPinChange: boolean;
}

export type LoginCredentials =
  | { name: string; pin: string }
  | { userId: number; pin: string }
  | { email: string; password: string };

export function useCurrentUser() {
  const [sessionUser, setSessionUser] = useState<SessionUser | null | undefined>(undefined);

  useEffect(() => {
    fetch("/api/auth/me", { credentials: "include" })
      .then(r => r.json())
      .then((data: SessionUser | null) => {
        setSessionUser(data ?? null);
      })
      .catch(() => setSessionUser(null));
  }, []);

  const login = useCallback(async (credentials: LoginCredentials): Promise<{ ok: boolean; error?: string; requiresPinChange?: boolean; name?: string }> => {
    try {
      const r = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(credentials),
      });
      if (r.ok) {
        const user = await r.json() as { id: number; name: string; role: string; requiresPinChange: boolean };
        setSessionUser({ userId: user.id, role: user.role, requiresPinChange: user.requiresPinChange });
        return { ok: true, requiresPinChange: user.requiresPinChange, name: user.name };
      }
      const body = await r.json() as { error?: string };
      return { ok: false, error: body.error ?? "Sign-in details not recognised" };
    } catch {
      return { ok: false, error: "Network error — please try again" };
    }
  }, []);

  const clearUser = useCallback(async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
    } catch {
    }
    setSessionUser(null);
  }, []);

  const clearPinChangeFlag = useCallback(() => {
    setSessionUser(prev => prev ? { ...prev, requiresPinChange: false } : prev);
  }, []);

  return { sessionUser, login, clearUser, clearPinChangeFlag };
}
