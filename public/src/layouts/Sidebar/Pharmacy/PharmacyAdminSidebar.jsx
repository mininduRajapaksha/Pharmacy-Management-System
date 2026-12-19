import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../../context/PharmacyAuthContext";

import {
  LayoutDashboard,
  Pill,
  Boxes,
  Package,
  Bell,
  ShoppingCart,
  ClipboardList,
  Truck,
  ChartNoAxesCombined,
  RotateCcw,
  FileText,
  Users,
  Contact,
  UserRoundCog,
  ChartColumn,
  History,
  Settings,
  CircleUserRound,
  LogOut,
} from "lucide-react";

import HealthCross from "../../../assets/icons/HealthCross.svg";

const navigationSections = [
  {
    title: "OVERVIEW",
    items: [
      {
        name: "Dashboard",
        path: "/dashboard",
        icon: LayoutDashboard,
      },
    ],
  },
  {
    title: "PHARMACY",
    items: [
      {
        name: "Medicines",
        path: "/medicines",
        icon: Pill,
        activePaths: ["/medicines", "/categories"],
      },
      {
        name: "Batches & Expiry",
        path: "/batches",
        icon: Boxes,
        activePaths: ["/batches", "/expiry-monitoring"],
      },
      {
        name: "Inventory",
        path: "/inventory",
        icon: Package,
        activePaths: ["/inventory", "/stock-levels"],
      },
      {
        name: "POS",
        path: "/pos",
        icon: ShoppingCart,
        activePaths: ["/pos", "/receipt"],
      },
      {
        name: "Purchases",
        path: "/purchases",
        icon: ClipboardList,
        activePaths: ["/purchases", "/stock-receiving"],
      },
      {
        name: "Suppliers",
        path: "/suppliers",
        icon: Truck,
      },
      {
        name: "Alerts",
        path: "/alerts",
        icon: Bell,
      },
      {
        name: "Sales",
        path: "/sales",
        icon: ChartNoAxesCombined,
        activePaths: ["/sales"],
      },
      {
        name: "Returns",
        path: "/returns",
        icon: RotateCcw,
      },
      {
        name: "Prescriptions",
        path: "/prescriptions",
        icon: FileText,
      },
      {
        name: "Customers",
        path: "/customers",
        icon: Users,
      },
    ],
  },
  {
    title: "ADMINISTRATION",
    items: [
      {
        name: "Employees",
        path: "/employees",
        icon: Contact,
      },
      {
        name: "Users & Roles",
        path: "/users",
        icon: UserRoundCog,
      },
      {
        name: "Reports",
        path: "/reports",
        icon: ChartColumn,
      },
      {
        name: "Audit Log",
        path: "/audit-log",
        icon: History,
      },
      {
        name: "System Settings",
        path: "/settings",
        icon: Settings,
      },
    ],
  },
];

export default function PharmacyAdminSidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { logout } = useAuth();

  return (
    <aside className="fixed inset-y-0 left-0 z-40 flex w-[250px] flex-col border-r border-divider bg-white">

      {/* Logo */}
      <div className="flex h-[70px] shrink-0 items-center border-b border-divider px-5">
        <div>
          <div className="flex items-center gap-0.5">
            <span className="text-[21px] font-bold tracking-tight text-primary">
              Medi
            </span>

            <span className="text-[21px] font-bold tracking-tight text-body-text">
              Pharm
            </span>

            <img
              src={HealthCross}
              alt="Medical cross"
              className="-ml-0.5 -mt-4 h-6 w-6"
            />
          </div>

          <p className="mt-0.5 text-[10px] font-medium tracking-wide text-muted">
            PHARMACY MANAGEMENT SYSTEM
          </p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-[10px] py-7">
        {navigationSections.map((section) => (
          <div key={section.title} className="mb-3">
            <h3 className="mb-3 px-0 text-[12px] font-semibold text-muted">
              {section.title}
            </h3>

            <div className="space-y-1">
              {section.items.map((item) => {
                const Icon = item.icon;

                const active = item.activePaths
                  ? item.activePaths.includes(location.pathname)
                  : location.pathname === item.path;

                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end
                    className={`flex h-10 items-center gap-3 rounded-lg px-6 text-[15px] font-medium transition-colors ${
                      active
                        ? "bg-primary text-white"
                        : "text-body-text hover:bg-app-background"
                    }`}
                  >
                    <Icon
                      size={19}
                      strokeWidth={2}
                      className="shrink-0"
                    />

                    <span>{item.name}</span>
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom Navigation */}
      <div className="shrink-0 border-t border-divider px-[10px] py-5">
        <NavLink
          to="/profile"
          className={({ isActive }) =>
            `flex h-10 w-full items-center gap-3 rounded-lg px-6 font-sans text-[15px] leading-5 font-medium transition-colors ${
              isActive
                ? "bg-primary text-white"
                : "text-body-text hover:bg-app-background"
            }`
          }
        >
          <CircleUserRound size={19} strokeWidth={2} />
          <span>My Profile</span>
        </NavLink>

        <button
          type="button"
          onClick={() => {
            logout();
            navigate("/login", { replace: true });
          }}
          className="mt-2 flex h-10 w-full items-center gap-3 rounded-lg px-6 font-sans text-[15px] leading-5 font-medium text-body-text transition-colors hover:bg-danger-light hover:text-danger"
        >
          <LogOut size={19} strokeWidth={2} />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
