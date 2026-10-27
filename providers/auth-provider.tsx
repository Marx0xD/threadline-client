"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { configureApiAuth } from "@/lib/api/client";
import {
  getKeycloak,
  initializeKeycloak,
  safeReturnPath,
} from "@/lib/auth/keycloak";
import {
  endSession,
  getCurrentUser,
  type AuthenticatedUser,
} from "@/features/auth/api";

type AuthStatus = "loading" | "authenticated" | "unauthenticated" | "error";

type AuthContextValue = {
  status: AuthStatus;
  user: AuthenticatedUser | null;
  error: Error | null;
  login: (returnTo?: string | null) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const [initialized, setInitialized] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [initializationError, setInitializationError] = useState<Error | null>(
    null,
  );

  useEffect(() => {
    let active = true;
    const client = getKeycloak();

    const markUnauthenticated = () => {
      client.clearToken();
      if (active) setAuthenticated(false);
      queryClient.removeQueries({ queryKey: ["auth", "me"] });
    };

    configureApiAuth({
      async resolveToken() {
        if (!client.authenticated) return null;
        try {
          await client.updateToken(30);
          return client.token ?? null;
        } catch {
          markUnauthenticated();
          return null;
        }
      },
      onUnauthorized: markUnauthenticated,
    });

    client.onTokenExpired = () => {
      void client.updateToken(30).catch(markUnauthenticated);
    };
    client.onAuthLogout = markUnauthenticated;

    void initializeKeycloak()
      .then((isAuthenticated) => {
        if (!active) return;
        setAuthenticated(isAuthenticated);
        setInitialized(true);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setInitializationError(
          error instanceof Error
            ? error
            : new Error("Keycloak initialization failed."),
        );
        setInitialized(true);
      });

    return () => {
      active = false;
      client.onTokenExpired = undefined;
      client.onAuthLogout = undefined;
    };
  }, [queryClient]);

  const userQuery = useQuery({
    queryKey: ["auth", "me"],
    queryFn: getCurrentUser,
    enabled: initialized && authenticated,
    staleTime: 5 * 60_000,
  });

  const login = useCallback(async (returnTo?: string | null) => {
    await initializeKeycloak();
    const destination = new URL(
      safeReturnPath(returnTo),
      window.location.origin,
    ).toString();
    await getKeycloak().login({ redirectUri: destination });
  }, []);

  const logout = useCallback(async () => {
    const client = getKeycloak();
    const refreshToken = client.refreshToken;

    try {
      if (refreshToken) await endSession(refreshToken);
    } finally {
      queryClient.clear();
      setAuthenticated(false);
      await client.logout({
        redirectUri: new URL("/login", window.location.origin).toString(),
      });
    }
  }, [queryClient]);

  const status: AuthStatus = useMemo(() => {
    if (!initialized || (authenticated && userQuery.isPending)) return "loading";
    if (initializationError || userQuery.error) return "error";
    return authenticated ? "authenticated" : "unauthenticated";
  }, [authenticated, initializationError, initialized, userQuery.error, userQuery.isPending]);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user: userQuery.data ?? null,
      error: initializationError ?? userQuery.error ?? null,
      login,
      logout,
    }),
    [initializationError, login, logout, status, userQuery.data, userQuery.error],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
