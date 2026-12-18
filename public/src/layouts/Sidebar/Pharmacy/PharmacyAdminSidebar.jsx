import { NavLink, useLocation } from "react-router-dom";
import {
  Activity,
  Archive,
  Bell,
  Boxes,
  ChartNoAxesCombined,
  ClipboardList,
  Contact,
  FileText,
  LayoutDashboard,
  LogOut,
  Package,
  Plus,
  Settings,
  ShoppingCart,
  Truck,
  UserRound,
  UserRoundCog,
  Users,
  History,
} from "lucide-react";

const mainSections = [
  {
    title: "OVERVIEW",
    items: [{ name: "Dashboard", path: "/dashboard", icon: LayoutDashboard }],
  },
  {
    title: "PHARMACY",
    items: [
      { name: "Batches & Expiry", path: "/batches", icon: Boxes },
      { name: "Inventory", path: "/inventory", icon: Archive },
      { name: "POS", path: "/pos", icon: ShoppingCart },
      { name: "Purchases", path: "/purchases", icon: ClipboardList },
      { name: "Stock Receiving", path: "/stock-receiving", icon: Package },
      { name: "Suppliers", path: "/suppliers", icon: Truck },
      { name: "Alerts", path: "/alerts", icon: Bell },
      { name: "Sales", path: "/sales", icon: ChartNoAxesCombined },
      { name: "Prescriptions", path: "/prescriptions", icon: FileText },
      { name: "Customers", path: "/customers", icon: Users },
    ],
  },
  {
    title: "ADMINISTRATION",
    items: [
      { name: "Employees", path: "/employees", icon: Contact },
      { name: "Users & Roles", path: "/users", icon: UserRoundCog },
      { name: "Reports", path: "/reports", icon: ChartNoAxesCombined },
      { name: "Audit Log", path: "/audit-log", icon: History },
      { name: "System Settings", path: "/settings", icon: Settings },
    ],
  },
];

const alertItems = [
  { name: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
  { name: "Batches", path: "/batches", icon: Boxes },
  { name: "Expiry Monitoring", path: "/expiry-monitoring", icon: Archive },
  { name: "Inventory", path: "/inventory", icon: Package },
  { name: "Stock Movements", path: "/inventory#movements", icon: Activity },
  { name: "Suppliers", path: "/suppliers", icon: Truck },
  { name: "Purchase Orders", path: "/purchases", icon: ClipboardList },
  { name: "Stock Receiving", path: "/stock-receiving", icon: Package },
  { name: "Alerts", path: "/alerts", icon: Bell },
  { name: "Settings", path: "/settings", icon: Settings },
];

export default function PharmacyAdminSidebar() {
  const { pathname } = useLocation();
  const isAlertsPage = pathname === "/alerts";
  function linkClass(path, isActive) {
    const active = isActive
      || (pathname === "/expiry-monitoring" && path === "/batches");
    return `sidebar-link${active ? " sidebar-link-active" : ""}`;
  }

  return (
    <aside className={`pharmacy-sidebar${isAlertsPage ? " sidebar-alerts" : ""}`}>
      <div className="sidebar-brand">
        <div className="brand-wordmark"><span>Medi</span><strong>Pharm</strong><Plus size={16} strokeWidth={3} /></div>
        <p>PHARMACY MANAGEMENT SYSTEM</p>
      </div>
      <nav className="sidebar-navigation" aria-label="Main navigation">
        {isAlertsPage ? (
          <div className="sidebar-links">
            {alertItems.map((item) => (
              <NavLink key={item.name} to={item.path} title={item.name} className={({ isActive }) => linkClass(item.path, isActive)}>
                <item.icon size={14} />
                <span>{item.name}</span>
              </NavLink>
            ))}
          </div>
        ) : mainSections.map((section) => (
          <section className="sidebar-section" key={section.title}>
            <h2>{section.title}</h2>
            <div className="sidebar-links">
              {section.items.map((item) => (
                <NavLink key={item.name} to={item.path} title={item.name} className={({ isActive }) => linkClass(item.path, isActive)}>
                  <item.icon size={14} />
                  <span>{item.name}</span>
                </NavLink>
              ))}
            </div>
          </section>
        ))}
      </nav>
      {isAlertsPage ? (
        <div className="sidebar-profile sidebar-alert-profile">
          <span className="sidebar-avatar">LP</span>
          <div><strong>Lakshan Perera</strong><small>Project Manager</small></div>
          <button type="button" aria-label="Sign out"><LogOut size={14} /></button>
        </div>
      ) : (
        <div className="sidebar-profile">
          <button type="button" className="sidebar-profile-link"><UserRound size={14} /><span>My Profile</span></button>
          <button type="button" className="sidebar-profile-link"><LogOut size={14} /><span>Sign Out</span></button>
        </div>
      )}
    </aside>
  );
}
