import { createContext, useContext, useState } from "react";

const AuthContext = createContext(null);

const STORAGE_KEY = "medipharm_auth";
const PASSWORDS_KEY = "medipharm_demo_passwords";

const demoUsers = [
  {
    id: 1,
    name: "Admin",
    email: "admin@ex.lk",
    password: "123456",
    role: "admin",
    designation: "Administrator",
  },
  {
    id: 2,
    name: "Pharmacy Manager",
    email: "manager@ex.lk",
    password: "123456",
    role: "manager",
    designation: "Pharmacy Manager",
  },
  {
    id: 3,
    name: "Pharmacist Mini",
    email: "pharmacist@ex.lk",
    password: "123456",
    role: "pharmacist",
    designation: "Pharmacist",
  },
  {
    id: 4,
    name: "Cashier Mini",
    email: "cashier@ex.lk",
    password: "123456",
    role: "cashier",
    designation: "Cashier",
  },
  {
    id: 5,
    name: "Inventory Minindu",
    email: "inventory@ex.lk",
    password: "123456",
    role: "inventory_staff",
    designation: "Inventory Staff",
  },
  {
    id: 6,
    name: "Customer Mini",
    email: "customer@ex.lk",
    password: "123456",
    role: "customer",
    designation: "Customer",
  }
];

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const savedSession =
        localStorage.getItem(STORAGE_KEY) ||
        sessionStorage.getItem(STORAGE_KEY);

      if (savedSession) {
        const session = JSON.parse(savedSession);
        return session.user || null;
      }
    } catch {
      localStorage.removeItem(STORAGE_KEY);
      sessionStorage.removeItem(STORAGE_KEY);
    }
    return null;
  });

  // Temporary frontend-only login.
  const login = (email, password, rememberMe) => {
    let savedPasswords = {};
    try {
      savedPasswords = JSON.parse(localStorage.getItem(PASSWORDS_KEY) || "{}");
    } catch {
      localStorage.removeItem(PASSWORDS_KEY);
    }

    const matchedUser = demoUsers.find(
      (item) =>
        item.email.toLowerCase() === email.trim().toLowerCase() &&
        (savedPasswords[item.email.toLowerCase()] || item.password) === password
    );

    if (!matchedUser) {
      return {
        success: false,
        message: "Invalid email address or password.",
      };
    }

    const authenticatedUser = {
      id: matchedUser.id,
      name: matchedUser.name,
      email: matchedUser.email,
      role: matchedUser.role,
      designation: matchedUser.designation,
    };

    // Clear any previous session.
    localStorage.removeItem(STORAGE_KEY);
    sessionStorage.removeItem(STORAGE_KEY);

    const session = {
      user: authenticatedUser,
      // This is a mock session identifier.
      sessionId: `demo-session-${Date.now()}`,
    };

    const storage = rememberMe ? localStorage : sessionStorage;

    storage.setItem(STORAGE_KEY, JSON.stringify(session));
    setUser(authenticatedUser);

    return { success: true };
  };

  const updateProfile = (updates) => {
    if (!user) return { success: false, message: "No active session." };

    const updatedUser = { ...user, ...updates };
    const storage = localStorage.getItem(STORAGE_KEY) ? localStorage : sessionStorage;
    try {
      const session = JSON.parse(storage.getItem(STORAGE_KEY) || "{}");
      storage.setItem(STORAGE_KEY, JSON.stringify({ ...session, user: updatedUser }));
      setUser(updatedUser);
      return { success: true };
    } catch {
      return { success: false, message: "Could not save profile details." };
    }
  };

  const changePassword = (currentPassword, newPassword) => {
    if (!user) return { success: false, message: "No active session." };

    const account = demoUsers.find((item) => item.id === user.id);
    let savedPasswords = {};
    try {
      savedPasswords = JSON.parse(localStorage.getItem(PASSWORDS_KEY) || "{}");
    } catch {
      localStorage.removeItem(PASSWORDS_KEY);
    }

    const storedPassword = savedPasswords[user.email.toLowerCase()] || account?.password;
    if (currentPassword !== storedPassword) {
      return { success: false, message: "Current password is incorrect." };
    }

    savedPasswords[user.email.toLowerCase()] = newPassword;
    try {
      localStorage.setItem(PASSWORDS_KEY, JSON.stringify(savedPasswords));
      return { success: true };
    } catch {
      return { success: false, message: "Could not save the demo password in browser storage." };
    }
  };

  const logout = () => {
    localStorage.removeItem(STORAGE_KEY);
    sessionStorage.removeItem(STORAGE_KEY);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading: false,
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
