import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { AUTH_TOKEN_KEY, apiClient, getStoredAuthToken } from "../services/api";
import { offlineDb } from "../storage/db";
import type { UserProfile } from "../types";

const AUTH_USER_KEY = "netguardian_auth_user";

interface AuthContextValue {
  user: UserProfile | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (emailOrUsername: string, password: string) => Promise<void>;
  register: (payload: {
    username: string;
    full_name: string;
    email: string;
    password: string;
  }) => Promise<void>;
  demoLogin: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function readStoredUser(): UserProfile | null {
  try {
    const raw = localStorage.getItem(AUTH_USER_KEY);
    return raw ? (JSON.parse(raw) as UserProfile) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => getStoredAuthToken());
  const [user, setUser] = useState<UserProfile | null>(() => readStoredUser());

  const persistSession = useCallback((nextToken: string, nextUser: UserProfile) => {
    setToken(nextToken);
    setUser(nextUser);
    try {
      localStorage.setItem(AUTH_TOKEN_KEY, nextToken);
      localStorage.setItem(AUTH_USER_KEY, JSON.stringify(nextUser));
    } catch {
      // Ignore storage quota issues
    }
  }, []);

  useEffect(() => {
    if (!token) return;
    apiClient
      .getMe()
      .then((me) => {
        setUser(me);
        try {
          localStorage.setItem(AUTH_USER_KEY, JSON.stringify(me));
        } catch {
          // Ignore
        }
      })
      .catch((err: Error) => {
        // Only clear session on explicit 401; preserve cached user when offline
        if (err.message.startsWith("API 401")) {
          setToken(null);
          setUser(null);
          localStorage.removeItem(AUTH_TOKEN_KEY);
          localStorage.removeItem(AUTH_USER_KEY);
        }
      });
  }, [token]);

  const login = useCallback(
    async (emailOrUsername: string, password: string) => {
      const res = await apiClient.login({
        email_or_username: emailOrUsername,
        password,
      });
      persistSession(res.access_token, res.user);
    },
    [persistSession]
  );

  const register = useCallback(
    async (payload: {
      username: string;
      full_name: string;
      email: string;
      password: string;
    }) => {
      const res = await apiClient.register(payload);
      persistSession(res.access_token, res.user);
    },
    [persistSession]
  );

  const demoLogin = useCallback(async () => {
    await login("alex.rivera", "password123");
  }, [login]);

  const logout = useCallback(async () => {
    setToken(null);
    setUser(null);
    try {
      localStorage.removeItem(AUTH_TOKEN_KEY);
      localStorage.removeItem(AUTH_USER_KEY);
      // Clear user-scoped offline progress & sync queue on explicit sign out
      await Promise.all([offlineDb.progress.clear(), offlineDb.syncQueue.clear()]);
    } catch {
      // Ignore
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(token && user),
        login,
        register,
        demoLogin,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
