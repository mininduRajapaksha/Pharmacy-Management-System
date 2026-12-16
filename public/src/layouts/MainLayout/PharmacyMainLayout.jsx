import { Outlet } from "react-router-dom";

import PharmacyAdminSidebar from "../Sidebar/Pharmacy/PharmacyAdminSidebar";
import PharmacyNavbar from "../Navbar/PharmacyNavbar";

export default function PharmacyMainLayout() {
  return (
    <div className="min-h-screen bg-app-background">

      {/* Pharmacy Admin Sidebar */}
      <PharmacyAdminSidebar />

      {/* Main Content Area */}
      <div className="main-content">

        {/* Shared Pharmacy Navbar */}
        <PharmacyNavbar />

        {/* Page Content */}
        <main className="main-page">
          <div className="main-page-inner">
            <Outlet />
          </div>
        </main>

      </div>
    </div>
  );
}