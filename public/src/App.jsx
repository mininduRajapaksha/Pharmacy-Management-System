import { BrowserRouter as Router, Navigate, Route, Routes } from "react-router-dom";

import { OdithaPharmacyProvider } from "./context/OdithaPharmacyContext";
import PharmacyMainLayout from "./layouts/MainLayout/PharmacyMainLayout";

import PharmacyDashboard from "./pages/admin/PharmacyDashboard";
import PharmacyMedicines from "./pages/shared/PharmacyMedicines";
import PharmacyCustomers from "./pages/shared/PharmacyCustomers";
import PharmacyPrescriptions from "./pages/shared/PharmacyPrescriptions";
import PharmacyPos from "./pages/shared/PharmacyPos";

function App() {
  return (
    <OdithaPharmacyProvider>
      <Router>
        <Routes>
          {/* Pharmacy Admin Layout */}
          <Route element={<PharmacyMainLayout />}>
            {/* Default Route */}
            <Route path="/" element={<Navigate to="/customers" replace />} />

            {/* Admin Pages */}
            <Route path="/dashboard" element={<PharmacyDashboard />} />
            <Route path="/medicines" element={<PharmacyMedicines />} />

            {/* Oditha Modules: Customers, Prescriptions & POS */}
            <Route path="/customers" element={<PharmacyCustomers />} />
            <Route path="/prescriptions" element={<PharmacyPrescriptions />} />
            <Route path="/pos" element={<PharmacyPos />} />
          </Route>

          {/* Fallback Route */}
          <Route path="*" element={<Navigate to="/customers" replace />} />
        </Routes>
      </Router>
    </OdithaPharmacyProvider>
  );
}

export default App;