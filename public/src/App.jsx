import { BrowserRouter as Router, Navigate, Route, Routes } from "react-router-dom";

import PharmacyLogin from "./pages/PharmacyLogin";
import PharmacyMainLayout from "./layouts/MainLayout/PharmacyMainLayout";

import PharmacyDashboard from "./pages/admin/PharmacyDashboard";
import PharmacyMedicines from "./pages/shared/PharmacyMedicines";

function App() {
  return (
    <Router>
      <Routes>

        <Route path="/login" element={<PharmacyLogin/>} />

        {/* Pharmacy Admin Layout */}
        <Route element={<PharmacyMainLayout />}>
          {/* Default Route */}
          <Route path="/" element={<Navigate to="/login" replace />} />

          {/* Admin Pages */}
          <Route path="/dashboard" element={<PharmacyDashboard />} />
          <Route path="/medicines" element={<PharmacyMedicines />} />
        </Route>

        {/* Fallback Route */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </Router>
  );
}

export default App;