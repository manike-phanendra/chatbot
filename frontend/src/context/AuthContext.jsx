import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { checkBackendHealth, createApiClient, TOKEN_KEY } from "../services/api";

const AuthContext = createContext(null);

const DEMO_USER = {
  id: "demo-user",
  name: "Demo User",
  email: "demo@myai.local",
  role: "user",
  isDemo: true,
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [backendStatus, setBackendStatus] = useState({
    available: false,
    mode: "demo",
    provider: "mock",
    model: "",
    configured: false,
    database: "localStorage",
  });
  const [theme, setTheme] = useState(() => localStorage.getItem("myai_theme") || "dark");

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("myai_theme", theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }, []);

  const refreshConnection = useCallback(async () => {
    setLoading(true);
    const status = await checkBackendHealth();
    setBackendStatus(status);

    if (status.available && status.mode === "backend") {
      try {
        const api = createApiClient();
        const res = await api.get("/api/auth/me");
        if (res.data?.user) {
          setUser(res.data.user);
          setLoading(false);
          return;
        }
      } catch {
        localStorage.removeItem(TOKEN_KEY);
      }
      setUser(DEMO_USER);
    } else {
      setUser(DEMO_USER);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    refreshConnection();
  }, [refreshConnection]);

  const isBackendAuth = backendStatus.available && user && !user.isDemo;

  const login = async (email, password) => {
    if (!backendStatus.available) {
      const localUser = {
        ...DEMO_USER,
        name: email.split("@")[0] || "Demo User",
        email,
      };
      setUser(localUser);
      return localUser;
    }
    const api = createApiClient();
    const res = await api.post("/api/auth/login", { email, password });
    if (res.data?.token) {
      localStorage.setItem(TOKEN_KEY, res.data.token);
    }
    setUser(res.data.user);
    return res.data.user;
  };

  const register = async (name, email, password) => {
    if (!backendStatus.available) {
      const localUser = { ...DEMO_USER, name, email };
      setUser(localUser);
      return localUser;
    }
    const api = createApiClient();
    const res = await api.post("/api/auth/register", { name, email, password });
    if (res.data?.token) {
      localStorage.setItem(TOKEN_KEY, res.data.token);
    }
    setUser(res.data.user);
    return res.data.user;
  };

  const logout = async () => {
    if (backendStatus.available) {
      try {
        const api = createApiClient();
        await api.post("/api/auth/logout");
      } catch {
        // ignore network errors during logout
      }
    }
    localStorage.removeItem(TOKEN_KEY);
    setUser(DEMO_USER);
  };

  const useDemoMode = () => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(DEMO_USER);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        backendStatus,
        isBackendAuth,
        theme,
        toggleTheme,
        setTheme,
        login,
        register,
        logout,
        useDemoMode,
        refreshConnection,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
