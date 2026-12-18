
import {
  BrowserRouter as Router,
  Navigate,
  Route,
  Routes,
} from "react-router-dom";

// Authentication context
import { AuthProvider } from "./context/PharmacyAuthContext";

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

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          {/* Pharmacy Admin Layout */}
          <Route element={<PharmacyMainLayout />}>
            {/* Default Route */}
            <Route path="/" element={<Navigate to="/customers" replace />} />

            {/* Admin Pages */}
            <Route path="/dashboard" element={<PharmacyDashboard />} />
            <Route path="/medicines" element={<PharmacyMedicines />} />

            {/* Oditha Modules: Customers & Prescriptions */}
            <Route path="/customers" element={<PharmacyCustomers />} />
            <Route path="/prescriptions" element={<PharmacyPrescriptions />} />
          </Route>

          {/* Default Route */}
          <Route
            path="/"
            element={<Navigate to="/login" replace />}
          />

          {/* Fallback Route */}
          <Route
            path="*"
            element={<Navigate to="/login" replace />}
          />

        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
