import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import api, { AUTH_TOKEN_KEY } from "../lib/api.js";
import { startRealtime, stopRealtime } from "../lib/realtime.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem(AUTH_TOKEN_KEY));
  const [loading, setLoading] = useState(true);
  const [sessionError, setSessionError] = useState(null);

  useEffect(() => {
    let active = true;

    function clearUser() {
      stopRealtime();
      localStorage.removeItem(AUTH_TOKEN_KEY);
      setToken(null);
      setUser(null);
      setSessionError(null);
      setLoading(false);
    }

    window.addEventListener("sahulat:auth-expired", clearUser);
    const savedToken = localStorage.getItem(AUTH_TOKEN_KEY);

    if (!savedToken) {
      setLoading(false);
    } else {
      api.get("/api/auth/me")
        .then(({ data }) => {
          if (!data?.user) {
            throw new Error("The current-user response did not include a user.");
          }
          if (active) {
            setUser(data.user);
            setSessionError(null);
          }
        })
        .catch((error) => {
          if (active && error?.response?.status !== 401) {
            setSessionError(error);
          }
        })
        .finally(() => {
          if (active) {
            setLoading(false);
          }
        });
    }

    return () => {
      active = false;
      window.removeEventListener("sahulat:auth-expired", clearUser);
    };
  }, []);

  useEffect(() => {
    if (!token || !user) {
      stopRealtime();
      return undefined;
    }

    startRealtime(token, user.role);
    return stopRealtime;
  }, [token, user?.id, user?._id]);

  const acceptSession = useCallback((data, action) => {
    if (!data?.user || typeof data.token !== "string" || !data.token) {
      throw new Error(`The ${action} response did not include a user and token.`);
    }
    localStorage.setItem(AUTH_TOKEN_KEY, data.token);
    setToken(data.token);
    setUser(data.user);
    setSessionError(null);
    return data.user;
  }, []);

  const login = useCallback(async (credentials) => {
    setLoading(true);
    try {
      const { data } = await api.post("/api/auth/login", credentials);
      return acceptSession(data, "login");
    } finally {
      setLoading(false);
    }
  }, [acceptSession]);

  const register = useCallback(async (details) => {
    setLoading(true);
    try {
      const { data } = await api.post("/api/auth/register", details);
      return acceptSession(data, "registration");
    } finally {
      setLoading(false);
    }
  }, [acceptSession]);

  const logout = useCallback(() => {
    stopRealtime();
    localStorage.removeItem(AUTH_TOKEN_KEY);
    setToken(null);
    setUser(null);
    setSessionError(null);
  }, []);
  const value = useMemo(
    () => ({
      user,
      token,
      role: user?.role ?? null,
      loading,
      sessionError,
      login,
      register,
      logout
    }),
    [user, token, loading, sessionError, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider.");
  }
  return context;
}
