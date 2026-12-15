import { BrowserRouter as Router, Navigate, Route, Routes } from "react-router-dom";

import PharmacyLogin from "./pages/PharmacyLogin";
import ForgotPassword from "./pages/ForgotPassword";
import PharmacyMainLayout from "./layouts/MainLayout/PharmacyMainLayout";

import PharmacyDashboard from "./pages/admin/PharmacyDashboard";
import PharmacyMedicines from "./pages/shared/PharmacyMedicines";
import PharmacyUsers from "./pages/admin/PharmacyUsers";

function App() {
  return (
    <Router>
      <Routes>

        <Route path="/login" element={<PharmacyLogin/>} />
        <Route path="/forgot-password" element={<ForgotPassword />} />

        {/* Pharmacy Admin Layout */}
        <Route element={<PharmacyMainLayout />}>
          {/* Default Route */}
          <Route path="/" element={<Navigate to="/login" replace />} />

          <Route path="/dashboard" element={<PharmacyDashboard />} />
          <Route path="/medicines" element={<PharmacyMedicines />} />
          <Route path="/users" element={<PharmacyUsers/>}/>
        </Route>

        {/* Fallback Route */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </Router>
  );
}

export default App;