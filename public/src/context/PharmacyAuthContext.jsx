import { createContext, useContext, useEffect, useState } from "react";
import { apiRequest, setApiAccessToken } from "../services/apiClient";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [startupError, setStartupError] = useState("");

  useEffect(() => {
    let active = true;
    apiRequest("/auth/refresh", {
      method: "POST",
      auth: false,
      retryOnUnauthorized: false,
    })
      .then((session) => {
        if (!active) return;
        setApiAccessToken(session.accessToken);
        setUser(session.user);
      })
      .catch((error) => {
        if (active && error.status !== 401) setStartupError(error.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const onSessionExpired = () => setUser(null);
    window.addEventListener("pharmacy:session-expired", onSessionExpired);
    return () => {
      active = false;
      window.removeEventListener("pharmacy:session-expired", onSessionExpired);
    };
  }, []);

  const login = async (email, password, rememberMe) => {
    setStartupError("");
    try {
      const session = await apiRequest("/auth/login", {
        method: "POST",
        auth: false,
        body: {
          identifier: email.trim(),
          password,
          rememberMe,
        },
      });
      setApiAccessToken(session.accessToken);
      setUser(session.user);
      return { success: true };
    } catch (error) {
      return { success: false, message: error.message };
    }
  };

  const logout = async () => {
    try {
      await apiRequest("/auth/logout", { method: "POST" });
    } finally {
      setApiAccessToken(null);
      setUser(null);
    }
  };

  const updateProfile = () => ({
    success: false,
    message: "Profile updates are not connected to the server yet.",
  });

  const changePassword = () => ({
    success: false,
    message: "Password changes are not connected to the server yet.",
  });

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        startupError,
        isAuthenticated: !!user,
        login,
        logout,
        updateProfile,
        changePassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// This context module intentionally exports its provider and hook together.
// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}
