import { Outlet } from "react-router-dom";

import PharmacyAdminSidebar from "../Sidebar/Pharmacy/PharmacyAdminSidebar";
import PharmacyManagerSidebar from "../Sidebar/Pharmacy/PharmacyManagerSidebar";
import PharmacyNavbar from "../Navbar/PharmacyNavbar";

import { useAuth } from "../../context/PharmacyAuthContext";

export default function PharmacyMainLayout() {
  const { user } = useAuth();

  const Sidebar =
    user?.role === "manager"
      ? PharmacyManagerSidebar
      : PharmacyAdminSidebar;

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
