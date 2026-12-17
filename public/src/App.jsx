import {
  BrowserRouter as Router,
  Navigate,
  Route,
  Routes,
} from "react-router-dom";

import { AuthProvider } from "./context/PharmacyAuthContext";

import PharmacyLogin from "./pages/PharmacyLogin";
import PharmacyProfile from "./pages/PharmacyProfile";
import ForgotPassword from "./pages/ForgotPassword";
import Unauthorized from "./pages/PharmacyUnauthorized";

import PharmacyMainLayout from "./layouts/MainLayout/PharmacyMainLayout";

import ProtectedRoute from "./routes/PharmacyProtectedRoute";
import RequireRole from "./routes/PharmacyRequireRole";

import PharmacyDashboard from "./pages/admin/PharmacyDashboard";
import PharmacyMedicines from "./pages/shared/PharmacyMedicines";
import PharmacyCategories from "./pages/shared/PharmacyCategories";
import PharmacyUsers from "./pages/admin/PharmacyUsers";
import PharmacySystemSettings from "./pages/admin/PharmacySystemSettings";

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>

          {/* Public Routes */}
          <Route path="/login" element={<PharmacyLogin />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />

          {/* Unauthorized Page */}
          <Route path="/unauthorized" element={<Unauthorized />} />

          {/* Protected Routes */}
          <Route element={<ProtectedRoute />}>
            <Route element={<PharmacyMainLayout />}>

              {/* Both Admin and Manager */}
              <Route
                path="/dashboard"
                element={
                  <RequireRole allowedRoles={["admin", "manager"]}>
                    <PharmacyDashboard />
                  </RequireRole>
                }
              />

              <Route
                path="/medicines"
                element={
                  <RequireRole allowedRoles={["admin", "manager"]}>
                    <PharmacyMedicines />
                  </RequireRole>
                }
              />

              <Route
                path="/categories"
                element={
                  <RequireRole allowedRoles={["admin", "manager"]}>
                    <PharmacyCategories />
                  </RequireRole>
                }
              />

              <Route
                path="/profile"
                element={
                  <RequireRole allowedRoles={["admin", "manager"]}>
                    <PharmacyProfile />
                  </RequireRole>
                }
              />

              {/* Admin Only */}
              <Route
                path="/users"
                element={
                  <RequireRole allowedRoles={["admin"]}>
                    <PharmacyUsers />
                  </RequireRole>
                }
              />

              <Route
                path="/settings"
                element={
                  <RequireRole allowedRoles={["admin"]}>
                    <PharmacySystemSettings />
                  </RequireRole>
                }
              />

            </Route>
          </Route>

          {/* Default Route */}
          <Route path="/" element={<Navigate to="/login" replace />} />

          {/* Fallback Route */}
          <Route path="*" element={<Navigate to="/login" replace />} />

        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
