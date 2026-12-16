import { BrowserRouter as Router, Navigate, Route, Routes } from "react-router-dom";

import PharmacyMainLayout from "./layouts/MainLayout/PharmacyMainLayout";

import PharmacyDashboard from "./pages/admin/PharmacyDashboard";
import InventoryWorkspace from "./pages/inventory/InventoryWorkspace";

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
          <Route path="/medicines" element={<Navigate to="/inventory" replace />} />
          <Route path="/batches" element={<InventoryWorkspace />} />
          <Route path="/expiry-monitoring" element={<InventoryWorkspace />} />
          <Route path="/inventory" element={<InventoryWorkspace />} />
          <Route path="/stock-levels" element={<Navigate to="/inventory#movements" replace />} />
          <Route path="/suppliers" element={<InventoryWorkspace />} />
          <Route path="/purchases" element={<InventoryWorkspace />} />
          <Route path="/stock-receiving" element={<InventoryWorkspace />} />
          <Route path="/alerts" element={<InventoryWorkspace />} />
        </Route>

        {/* Fallback Route */}
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
