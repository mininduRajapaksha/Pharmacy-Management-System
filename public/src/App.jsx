import {
  BrowserRouter as Router,
  Navigate,
  Route,
  Routes,
} from "react-router-dom";

// Contexts
import { AuthProvider } from "./context/PharmacyAuthContext";
import { OdithaPharmacyProvider } from "./context/OdithaPharmacyContext";

// Authentication pages
import PharmacyLogin from "./pages/PharmacyLogin";
import PharmacyProfile from "./pages/PharmacyProfile";
import ForgotPassword from "./pages/ForgotPassword";
import PharmacyUnauthorized from "./pages/PharmacyUnauthorized";

// Layout
import PharmacyMainLayout from "./layouts/MainLayout/PharmacyMainLayout";

// Route protection
import PharmacyProtectedRoute from "./routes/PharmacyProtectedRoute";
import PharmacyRequireRole from "./routes/PharmacyRequireRole";

// Dashboard
import PharmacyDashboard from "./pages/admin/PharmacyDashboard";

// Shared pages
import PharmacyMedicines from "./pages/shared/PharmacyMedicines";
import PharmacyCategories from "./pages/shared/PharmacyCategories";
import PharmacyCustomers from "./pages/shared/PharmacyCustomers";
import PharmacyPrescriptions from "./pages/shared/PharmacyPrescriptions";
import PharmacyPos from "./pages/shared/PharmacyPos";
import PharmacyReceipt from "./pages/shared/PharmacyReceipt";
import PharmacySalesHistory from "./pages/shared/PharmacySalesHistory";
import PharmacyReturns from "./pages/shared/PharmacyReturns";

// Admin pages
import PharmacyUsers from "./pages/admin/PharmacyUsers";
import PharmacySystemSettings from "./pages/admin/PharmacySystemSettings";
import PharmacyEmployees from "./pages/admin/PharmacyEmployees";
import PharmacyReports from "./pages/admin/PharmacyReports";
import PharmacyAuditLog from "./pages/admin/PharmacyAuditLog";

function App() {
  return (
    <AuthProvider>
      <OdithaPharmacyProvider>
        <Router>
          <Routes>
            {/* Public Routes */}
            <Route path="/login" element={<PharmacyLogin />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />

            {/* Unauthorized Page */}
            <Route path="/unauthorized" element={<PharmacyUnauthorized />} />

            {/* Protected Routes */}
            <Route element={<PharmacyProtectedRoute />}>
              <Route element={<PharmacyMainLayout />}>
                {/* Admin and Manager */}
                <Route
                  path="/dashboard"
                  element={
                    <PharmacyRequireRole allowedRoles={["admin", "manager"]}>
                      <PharmacyDashboard />
                    </PharmacyRequireRole>
                  }
                />

                <Route
                  path="/medicines"
                  element={
                    <PharmacyRequireRole allowedRoles={["admin", "manager"]}>
                      <PharmacyMedicines />
                    </PharmacyRequireRole>
                  }
                />

                <Route
                  path="/categories"
                  element={
                    <PharmacyRequireRole allowedRoles={["admin", "manager"]}>
                      <PharmacyCategories />
                    </PharmacyRequireRole>
                  }
                />

                {/* Oditha Modules: Customers, Prescriptions, POS & Receipts */}
                <Route
                  path="/customers"
                  element={
                    <PharmacyRequireRole allowedRoles={["admin", "manager"]}>
                      <PharmacyCustomers />
                    </PharmacyRequireRole>
                  }
                />

                <Route
                  path="/prescriptions"
                  element={
                    <PharmacyRequireRole allowedRoles={["admin", "manager"]}>
                      <PharmacyPrescriptions />
                    </PharmacyRequireRole>
                  }
                />

                <Route
                  path="/pos"
                  element={
                    <PharmacyRequireRole allowedRoles={["admin", "manager"]}>
                      <PharmacyPos />
                    </PharmacyRequireRole>
                  }
                />

                <Route
                  path="/receipt"
                  element={
                    <PharmacyRequireRole allowedRoles={["admin", "manager"]}>
                      <PharmacyReceipt />
                    </PharmacyRequireRole>
                  }
                />

                <Route
                  path="/receipt/:receiptId"
                  element={
                    <PharmacyRequireRole allowedRoles={["admin", "manager"]}>
                      <PharmacyReceipt />
                    </PharmacyRequireRole>
                  }
                />

                <Route
                  path="/sales"
                  element={
                    <PharmacyRequireRole allowedRoles={["admin", "manager"]}>
                      <PharmacySalesHistory />
                    </PharmacyRequireRole>
                  }
                />

                <Route
                  path="/returns"
                  element={
                    <PharmacyRequireRole allowedRoles={["admin", "manager"]}>
                      <PharmacyReturns />
                    </PharmacyRequireRole>
                  }
                />

                <Route
                  path="/profile"
                  element={
                    <PharmacyRequireRole allowedRoles={["admin", "manager"]}>
                      <PharmacyProfile />
                    </PharmacyRequireRole>
                  }
                />

                {/* Admin Only */}
                <Route
                  path="/users"
                  element={
                    <PharmacyRequireRole allowedRoles={["admin"]}>
                      <PharmacyUsers />
                    </PharmacyRequireRole>
                  }
                />

                <Route
                  path="/settings"
                  element={
                    <PharmacyRequireRole allowedRoles={["admin"]}>
                      <PharmacySystemSettings />
                    </PharmacyRequireRole>
                  }
                />

                <Route
                  path="/employees"
                  element={
                    <PharmacyRequireRole allowedRoles={["admin"]}>
                      <PharmacyEmployees />
                    </PharmacyRequireRole>
                  }
                />

                <Route
                  path="/reports"
                  element={
                    <PharmacyRequireRole allowedRoles={["admin"]}>
                      <PharmacyReports />
                    </PharmacyRequireRole>
                  }
                />

                <Route
                  path="/inventory"
                  element={
                    <PharmacyRequireRole allowedRoles={["admin", "manager"]}>
                      <PharmacyReports />
                    </PharmacyRequireRole>
                  }
                />

                <Route
                  path="/audit-log"
                  element={
                    <PharmacyRequireRole allowedRoles={["admin"]}>
                      <PharmacyAuditLog />
                    </PharmacyRequireRole>
                  }
                />
              </Route>
            </Route>

            {/* Default & Fallback Routes */}
            <Route path="/" element={<Navigate to="/login" replace />} />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </Router>
      </OdithaPharmacyProvider>
    </AuthProvider>
  );
}

export default App;
