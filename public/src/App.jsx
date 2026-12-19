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

// Layouts
import PharmacyMainLayout from "./layouts/MainLayout/PharmacyMainLayout";
import CustomerLayout from "./layouts/CustomerLayout/CustomerLayout";

// Route protection
import PharmacyProtectedRoute from "./routes/PharmacyProtectedRoute";
import PharmacyRequireRole from "./routes/PharmacyRequireRole";

// Dashboard and Customer pages
import PharmacyDashboard from "./pages/admin/PharmacyDashboard";
import CustomerHome from "./pages/customer/CustomerHome";
import CustomerMedicines from "./pages/customer/CustomerMedicines";
import CustomerPurchaseHistory from "./pages/customer/CustomerPurchaseHistory";
import CustomerProfile from "./pages/customer/CustomerProfile";

// Shared Pharmacy pages
import PharmacyMedicines from "./pages/shared/PharmacyMedicines";
import PharmacyCategories from "./pages/shared/PharmacyCategories";
import PharmacyCustomers from "./pages/shared/PharmacyCustomers";
import PharmacyPrescriptions from "./pages/shared/PharmacyPrescriptions";
import PharmacyPos from "./pages/shared/PharmacyPos";
import PharmacyReceipt from "./pages/shared/PharmacyReceipt";
import PharmacySalesHistory from "./pages/shared/PharmacySalesHistory";
import PharmacyReturns from "./pages/shared/PharmacyReturns";

// Inventory pages
import PharmacyInventoryWorkspace from "./pages/inventory/PharmacyInventoryWorkspace";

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
            <Route
              path="/unauthorized"
              element={<PharmacyUnauthorized />}
            />

            {/* Protected Routes */}
            <Route element={<PharmacyProtectedRoute />}>

              {/* Customer Portal */}
              <Route
                path="/customer"
                element={
                  <PharmacyRequireRole allowedRoles={["customer"]}>
                    <CustomerLayout />
                  </PharmacyRequireRole>
                }
              >
                <Route index element={<CustomerHome />} />
                <Route path="medicines" element={<CustomerMedicines />} />
                <Route
                  path="purchase-history"
                  element={<CustomerPurchaseHistory />}
                />
                <Route path="profile" element={<CustomerProfile />} />
              </Route>

              {/* Internal Staff Portal */}
              <Route element={<PharmacyMainLayout />}>

                {/* Dashboard */}
                <Route
                  path="/dashboard"
                  element={
                    <PharmacyRequireRole
                      allowedRoles={[
                        "admin",
                        "manager",
                        "pharmacist",
                        "cashier",
                        "inventory_staff",
                      ]}
                    >
                      <PharmacyDashboard />
                    </PharmacyRequireRole>
                  }
                />

                {/* Medicines */}
                <Route
                  path="/medicines"
                  element={
                    <PharmacyRequireRole
                      allowedRoles={[
                        "admin",
                        "manager",
                        "pharmacist",
                        "cashier",
                        "inventory_staff",
                      ]}
                    >
                      <PharmacyMedicines />
                    </PharmacyRequireRole>
                  }
                />

                {/* Categories */}
                <Route
                  path="/categories"
                  element={
                    <PharmacyRequireRole
                      allowedRoles={[
                        "admin",
                        "manager",
                        "pharmacist",
                        "cashier",
                        "inventory_staff",
                      ]}
                    >
                      <PharmacyCategories />
                    </PharmacyRequireRole>
                  }
                />

                {/* Customers */}
                <Route
                  path="/customers"
                  element={
                    <PharmacyRequireRole
                      allowedRoles={[
                        "admin",
                        "manager",
                        "pharmacist",
                        "cashier",
                      ]}
                    >
                      <PharmacyCustomers />
                    </PharmacyRequireRole>
                  }
                />

                {/* Prescriptions */}
                <Route
                  path="/prescriptions"
                  element={
                    <PharmacyRequireRole
                      allowedRoles={["admin", "manager", "pharmacist"]}
                    >
                      <PharmacyPrescriptions />
                    </PharmacyRequireRole>
                  }
                />

                {/* Point of Sale */}
                <Route
                  path="/pos"
                  element={
                    <PharmacyRequireRole
                      allowedRoles={["admin", "manager", "cashier"]}
                    >
                      <PharmacyPos />
                    </PharmacyRequireRole>
                  }
                />

                {/* Receipt */}
                <Route
                  path="/receipt"
                  element={
                    <PharmacyRequireRole
                      allowedRoles={["admin", "manager", "cashier"]}
                    >
                      <PharmacyReceipt />
                    </PharmacyRequireRole>
                  }
                />

                <Route
                  path="/receipt/:receiptId"
                  element={
                    <PharmacyRequireRole
                      allowedRoles={["admin", "manager", "cashier"]}
                    >
                      <PharmacyReceipt />
                    </PharmacyRequireRole>
                  }
                />

                {/* Sales History */}
                <Route
                  path="/sales"
                  element={
                    <PharmacyRequireRole
                      allowedRoles={["admin", "manager", "cashier"]}
                    >
                      <PharmacySalesHistory />
                    </PharmacyRequireRole>
                  }
                />

                {/* Sales Returns */}
                <Route
                  path="/returns"
                  element={
                    <PharmacyRequireRole
                      allowedRoles={["admin", "manager", "cashier"]}
                    >
                      <PharmacyReturns />
                    </PharmacyRequireRole>
                  }
                />

                {/* Inventory Management */}
                <Route
                  path="/inventory"
                  element={
                    <PharmacyRequireRole
                      allowedRoles={[
                        "admin",
                        "manager",
                        "pharmacist",
                        "cashier",
                        "inventory_staff",
                      ]}
                    >
                      <PharmacyInventoryWorkspace />
                    </PharmacyRequireRole>
                  }
                />

                <Route
                  path="/batches"
                  element={
                    <PharmacyRequireRole
                      allowedRoles={[
                        "admin",
                        "manager",
                        "pharmacist",
                        "inventory_staff",
                      ]}
                    >
                      <PharmacyInventoryWorkspace />
                    </PharmacyRequireRole>
                  }
                />

                <Route
                  path="/expiry-monitoring"
                  element={
                    <PharmacyRequireRole
                      allowedRoles={[
                        "admin",
                        "manager",
                        "pharmacist",
                        "inventory_staff",
                      ]}
                    >
                      <PharmacyInventoryWorkspace />
                    </PharmacyRequireRole>
                  }
                />

                <Route
                  path="/stock-levels"
                  element={
                    <PharmacyRequireRole
                      allowedRoles={["admin", "manager", "inventory_staff"]}
                    >
                      <PharmacyInventoryWorkspace />
                    </PharmacyRequireRole>
                  }
                />

                <Route
                  path="/suppliers"
                  element={
                    <PharmacyRequireRole
                      allowedRoles={["admin", "manager", "inventory_staff"]}
                    >
                      <PharmacyInventoryWorkspace />
                    </PharmacyRequireRole>
                  }
                />

                <Route
                  path="/purchases"
                  element={
                    <PharmacyRequireRole
                      allowedRoles={["admin", "manager", "inventory_staff"]}
                    >
                      <PharmacyInventoryWorkspace />
                    </PharmacyRequireRole>
                  }
                />

                <Route
                  path="/stock-receiving"
                  element={
                    <PharmacyRequireRole
                      allowedRoles={["admin", "manager", "inventory_staff"]}
                    >
                      <PharmacyInventoryWorkspace />
                    </PharmacyRequireRole>
                  }
                />

                <Route
                  path="/alerts"
                  element={
                    <PharmacyRequireRole
                      allowedRoles={["admin", "manager", "inventory_staff"]}
                    >
                      <PharmacyInventoryWorkspace />
                    </PharmacyRequireRole>
                  }
                />

                {/* Staff Profile */}
                <Route
                  path="/profile"
                  element={
                    <PharmacyRequireRole
                      allowedRoles={[
                        "admin",
                        "manager",
                        "pharmacist",
                        "cashier",
                        "inventory_staff",
                      ]}
                    >
                      <PharmacyProfile />
                    </PharmacyRequireRole>
                  }
                />

                {/* Admin Only Routes */}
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
                  path="/audit-log"
                  element={
                    <PharmacyRequireRole allowedRoles={["admin"]}>
                      <PharmacyAuditLog />
                    </PharmacyRequireRole>
                  }
                />

              </Route>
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
      </OdithaPharmacyProvider>
    </AuthProvider>
  );
}

export default App;
