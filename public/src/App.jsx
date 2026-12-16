import { BrowserRouter as Router, Navigate, Route, Routes } from "react-router-dom";

import PharmacyLogin from "./pages/PharmacyLogin";
import ForgotPassword from "./pages/ForgotPassword";
import PharmacyMainLayout from "./layouts/MainLayout/PharmacyMainLayout";

import PharmacyDashboard from "./pages/admin/PharmacyDashboard";
import PharmacyMedicines from "./pages/shared/PharmacyMedicines";
import PharmacyUsers from "./pages/admin/PharmacyUsers";
import PharmacyCategories from "./pages/shared/PharmacyCategories";
import PharmacySystemSettings from "./pages/admin/PharmacySystemSettings";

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
          <Route path="categories" element={<PharmacyCategories/>} />
          <Route path="settings" element={<PharmacySystemSettings/>} />
        </Route>

        {/* Fallback Route */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </Router>
  );
}

export default App;