
import { Outlet } from "react-router-dom";

import PharmacyAdminSidebar from "../Sidebar/Pharmacy/PharmacyAdminSidebar";
import PharmacyManagerSidebar from "../Sidebar/Pharmacy/PharmacyManagerSidebar";
import PharmacyPharmacistSidebar from "../Sidebar/Pharmacy/PharmacyPharmacistSidebar";
import PharmacyCashierSidebar from "../Sidebar/Pharmacy/PharmacyCashierSidebar"
import PharmacyInventoryStaffSidebar from "../Sidebar/Pharmacy/PharmacyInventoryStaffSidebar"

import PharmacyNavbar from "../Navbar/PharmacyNavbar";

import { useAuth } from "../../context/PharmacyAuthContext";

const SIDEBAR_PRIORITY = [
  "admin",
  "manager",
  "inventory_staff",
  "pharmacist",
  "cashier",
  "customer",
];

export default function PharmacyMainLayout() {
  const { user } = useAuth();

  // Select sidebar based on authenticated user's role
  const sidebarComponents = {
    admin: PharmacyAdminSidebar,
    manager: PharmacyManagerSidebar,
    pharmacist: PharmacyPharmacistSidebar,
    cashier: PharmacyCashierSidebar,
    inventory_staff: PharmacyInventoryStaffSidebar,
  };

  const assignedRoles = (user?.roleCodes || (user?.role ? [user.role] : []))
    .map((role) => role.toLowerCase());
  const primaryRole = SIDEBAR_PRIORITY.find((role) => assignedRoles.includes(role));
  const Sidebar = sidebarComponents[primaryRole] || PharmacyAdminSidebar;

  return (
    <div className="min-h-screen bg-app-background">

      {/* Role-based Sidebar */}
      <Sidebar />

      {/* Main Content Area */}
      <div className="ml-[250px] min-h-screen">

        {/* Shared Pharmacy Navbar */}
        <PharmacyNavbar />

        {/* Page Content */}
        <main className="pt-[70px]">
          <div className="p-6">
            <Outlet />
          </div>
        </main>

      </div>
    </div>
  );
}
