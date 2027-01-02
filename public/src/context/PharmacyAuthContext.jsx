import { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  refreshPharmacySession,
  requestPharmacyApi,
} from "../services/pharmacyApi";

const AuthContext = createContext(null);

const REMEMBER_ME_KEY = "medipharm_remember_me";

const profileImageKey = (userId) => `medipharm_profile_image_${userId}`;

function normalizeUser(apiUser, previousUser = null) {
  const assignedRoles = Array.isArray(apiUser.roles) ? apiUser.roles : previousUser?.roles || [];
  const roles = assignedRoles.slice(0, 1);
  const roleCodes = roles
    .map((role) => (typeof role === "string" ? role : role.code))
    .filter(Boolean)
    .map((code) => code.toUpperCase());
  const primaryRoleCode = roleCodes[0];
  const primaryRole = roles[0];
  const id = String(apiUser.id);
  let storedProfileImage = previousUser?.profileImage || "";

  try {
    storedProfileImage = localStorage.getItem(profileImageKey(id)) || storedProfileImage;
  } catch {
    // Profile images are an optional browser-only convenience.
  }

  return {
    ...apiUser,
    id,
    name: apiUser.displayName || apiUser.name || "User",
    roleCodes,
    roles,
    role: primaryRoleCode?.toLowerCase() || "",
    designation: (typeof primaryRole === "object" ? primaryRole?.name : null) || primaryRoleCode || "User",
    profileImage: storedProfileImage,
  };
}

function getApiMessage(error, fallback) {
  return error?.message || fallback;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [accessToken, setAccessToken] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    // Remove the old demo session and password cache; neither is used by JWT auth.
    try {
      localStorage.removeItem("medipharm_auth");
      sessionStorage.removeItem("medipharm_auth");
      localStorage.removeItem("medipharm_demo_passwords");
    } catch {
      // Browser storage is not used for authentication state.
    }

    const restoreSession = async () => {
      try {
        const rememberMe = localStorage.getItem(REMEMBER_ME_KEY) === "true";
        const refreshResponse = await refreshPharmacySession(rememberMe);
        const refreshedToken = refreshResponse.data?.accessToken;
        if (!refreshedToken) throw new Error("The refresh response did not include an access token.");

        const profileResponse = await requestPharmacyApi("/api/v1/auth/me", {
          accessToken: refreshedToken,
        });
        if (!profileResponse.data?.user) throw new Error("The profile response did not include a user.");

        if (mounted) {
          setAccessToken(refreshedToken);
          setUser(normalizeUser(profileResponse.data?.user));
        }
      } catch {
        if (mounted) {
          setAccessToken(null);
          setUser(null);
          try {
            localStorage.removeItem(REMEMBER_ME_KEY);
          } catch {
            // The expired server session is still treated as signed out.
          }
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };

    restoreSession();
    return () => {
      mounted = false;
    };
  }, []);

  const login = async (email, password, rememberMe) => {
    try {
      const response = await requestPharmacyApi("/api/v1/auth/login", {
        method: "POST",
        body: {
          identifier: email.trim().toLowerCase(),
          password,
          rememberMe: Boolean(rememberMe),
        },
      });

      const token = response.data?.accessToken;
      const apiUser = response.data?.user;
      if (!token || !apiUser) throw new Error("The login response was incomplete.");

      try {
        localStorage.removeItem(REMEMBER_ME_KEY);
        if (rememberMe) localStorage.setItem(REMEMBER_ME_KEY, "true");
      } catch {
        // Authentication remains in memory even if preference storage is unavailable.
      }
      setAccessToken(token);
      setUser(normalizeUser(apiUser));
      return { success: true, user: normalizeUser(apiUser) };
    } catch (error) {
      return {
        success: false,
        message: getApiMessage(error, "Unable to sign in. Please try again."),
      };
    }
  };

  const logout = async () => {
    setAccessToken(null);
    setUser(null);
    try {
      localStorage.removeItem(REMEMBER_ME_KEY);
    } catch {
      // The server logout still runs if browser preference storage is unavailable.
    }

    try {
      await requestPharmacyApi("/api/v1/auth/logout", { method: "POST" });
      return { success: true };
    } catch (error) {
      return { success: false, message: getApiMessage(error, "Could not sign out from the server.") };
    }
  };

  const updateProfile = async (updates) => {
    if (!user || !accessToken) return { success: false, message: "No active session." };

    try {
      let nextUser = user;
      const nextName = updates.name?.trim();
      if (nextName && nextName !== user.name) {
        const response = await authorizedRequest("/api/v1/auth/change-username", {
          method: "PUT",
          body: { newUsername: nextName },
        });
        nextUser = normalizeUser(response.data?.user || { ...user, displayName: nextName }, user);
      }

      if (Object.hasOwn(updates, "profileImage")) {
        nextUser = { ...nextUser, profileImage: updates.profileImage || "" };
        try {
          if (updates.profileImage) localStorage.setItem(profileImageKey(user.id), updates.profileImage);
          else localStorage.removeItem(profileImageKey(user.id));
        } catch {
          return { success: false, message: "The profile image could not be saved in this browser." };
        }
      }

      setUser(nextUser);
      return { success: true };
    } catch (error) {
      return { success: false, message: getApiMessage(error, "Could not save profile details.") };
    }
  };

  const changePassword = async (currentPassword, newPassword) => {
    if (!user || !accessToken) return { success: false, message: "No active session." };

    try {
      await authorizedRequest("/api/v1/auth/change-password", {
        method: "PUT",
        body: {
          currentPassword,
          newPassword,
          confirmPassword: newPassword,
        },
      });
      return { success: true };
    } catch (error) {
      return { success: false, message: getApiMessage(error, "Could not update the password.") };
    }
  };

  const authorizedRequest = useCallback(async (path, options = {}) => {
    if (!accessToken) throw new Error("Your session has expired. Please sign in again.");

    try {
      return await requestPharmacyApi(path, { ...options, accessToken });
    } catch (error) {
      if (error.status !== 401) throw error;

      let rememberMe = false;
      try {
        rememberMe = localStorage.getItem(REMEMBER_ME_KEY) === "true";
      } catch {
        // A session cookie remains usable without this optional preference.
      }
      try {
        const refreshResponse = await refreshPharmacySession(rememberMe);
        const refreshedToken = refreshResponse.data?.accessToken;
        if (!refreshedToken) {
          throw new Error("Your session could not be refreshed. Please sign in again.", { cause: error });
        }
        setAccessToken(refreshedToken);
        return await requestPharmacyApi(path, { ...options, accessToken: refreshedToken });
      } catch (refreshError) {
        setAccessToken(null);
        setUser(null);
        try {
          localStorage.removeItem(REMEMBER_ME_KEY);
        } catch {
          // Browser storage is optional; authentication state is cleared in memory.
        }
        throw refreshError;
      }
    }
  }, [accessToken]);

  return (
    <AuthContext.Provider
      value={{
        user,
        accessToken,
        loading,
        isAuthenticated: Boolean(user && accessToken),
        login,
        logout,
        updateProfile,
        changePassword,
        authorizedRequest,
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
