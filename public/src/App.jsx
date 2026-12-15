import { BrowserRouter as Router, Navigate, Route, Routes } from "react-router-dom";

import PharmacyMainLayout from "./layouts/MainLayout/PharmacyMainLayout";

import PharmacyDashboard from "./pages/admin/PharmacyDashboard";
import PharmacyMedicines from "./pages/shared/PharmacyMedicines";
import PharmacyEmployees from "./pages/admin/PharmacyEmployees";
import PharmacyReports from "./pages/admin/PharmacyReports";
import PharmacyAuditLog from "./pages/admin/PharmacyAuditLog";

function App() {
  return (
    <Router>
      <Routes>
        {/* Pharmacy Admin Layout */}
        <Route element={<PharmacyMainLayout />}>
          {/* Default Route */}
          <Route path="/" element={<Navigate to="/dashboard" replace />} />

          {/* Admin Pages */}
          <Route path="/dashboard" element={<PharmacyDashboard />} />
          <Route path="/medicines" element={<PharmacyMedicines />} />
          <Route path="/employees" element={<PharmacyEmployees />} />
          <Route path="/reports" element={<PharmacyReports />} />
          <Route path="/sales" element={<PharmacyReports />} />
          <Route path="/inventory" element={<PharmacyReports />} />
          <Route path="/audit-log" element={<PharmacyAuditLog />} />
        </Route>

        {/* Fallback Route */}
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
