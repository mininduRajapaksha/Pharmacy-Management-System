
import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import {
  Bell,
  ChevronDown,
  UserRound,
  LogOut,
  X,
  AlertTriangle,
  Clock,
  CheckCircle,
} from "lucide-react";

import { useAuth } from "../../context/PharmacyAuthContext";

// Page titles
const pageNames = {
  dashboard: "Dashboard",
  medicines: "Medicines",
  categories: "Categories",
  inventory: "Inventory",
  batches: "Batches & Expiry",
  "expiry-monitoring": "Expiry Monitoring",
  alerts: "Alerts",
  pos: "POS",
  receipt: "Bill & Receipt",
  purchases: "Purchases",
  "stock-receiving": "Stock Receiving",
  suppliers: "Suppliers",
  sales: "Sales",
  returns: "Returns",
  prescriptions: "Prescriptions",
  customers: "Customers",
  employees: "Employees",
  users: "Users & Roles",
  reports: "Reports",
  "audit-log": "Audit Log",
  settings: "System Settings",
  profile: "My Profile",
};

// Sidebar section names for breadcrumbs
const breadcrumbSections = {
  dashboard: "Overview",
  medicines: "Pharmacy",
  categories: "Pharmacy",
  inventory: "Pharmacy",
  batches: "Pharmacy",
  "expiry-monitoring": "Pharmacy",
  alerts: "Pharmacy",
  pos: "Pharmacy",
  receipt: "Pharmacy",
  purchases: "Pharmacy",
  "stock-receiving": "Pharmacy",
  suppliers: "Pharmacy",
  sales: "Pharmacy",
  returns: "Sales",
  prescriptions: "Pharmacy",
  customers: "Pharmacy",
  employees: "Administration",
  users: "Administration",
  reports: "Administration",
  "audit-log": "Administration",
  settings: "Administration",
  profile: "Administration",
};

// Sample notification data
const initialNotifications = [
  {
    id: 1,
    type: "warning",
    title: "Low stock: Amoxicillin 500mg",
    description: "45 left. The reorder level is 60.",
    time: "2 min ago",
    unread: true,
  },
  {
    id: 2,
    type: "expiry",
    title: "Batch B-1024 expires soon",
    description:
      "Paracetamol 500mg, 200 tablets, expires in 14 days.",
    time: "5 min ago",
    unread: true,
  },
  {
    id: 3,
    type: "success",
    title: "Purchase order PO-0031 received",
    description: "Stock updated for 5 medicines.",
    time: "5 min ago",
    unread: true,
  },
  {
    id: 4,
    type: "success",
    title: "Purchase order PO-0031 received",
    description: "Stock updated for 5 medicines.",
    time: "5 min ago",
    unread: false,
  },
];

// Generate initials from user's name
const getUserInitials = (name) => {
  if (!name) return "U";

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
};

// Format role name if designation is unavailable
const getRoleLabel = (user) => {
  if (user?.designation) {
    return user.designation;
  }

  if (user?.role) {
    return user.role.charAt(0).toUpperCase() + user.role.slice(1);
  }

  return "User";
};

export default function PharmacyNavbar() {
  const location = useLocation();
  const navigate = useNavigate();

  const { user, logout } = useAuth();

  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfile, setShowProfile] = useState(false);

  const [notifications, setNotifications] = useState(
    initialNotifications
  );

  // References for outside-click detection
  const notificationRef = useRef(null);
  const profileRef = useRef(null);

  // Get current page (supports nested routes like /receipt/:receiptId)
  const pathSegments = location.pathname.split("/").filter(Boolean);
  const lastSegment = pathSegments[pathSegments.length - 1];
  const currentPath = pageNames[lastSegment] ? lastSegment : pathSegments[0];

  const pageTitle = pageNames[currentPath] || "Dashboard";

  // Get sidebar section for breadcrumb
  const breadcrumbSection =
    breadcrumbSections[currentPath] || "Overview";

  // Calculate unread notifications
  const unreadCount = notifications.filter(
    (notification) => notification.unread
  ).length;

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (
        notificationRef.current &&
        !notificationRef.current.contains(event.target)
      ) {
        setShowNotifications(false);
      }

      if (
        profileRef.current &&
        !profileRef.current.contains(event.target)
      ) {
        setShowProfile(false);
      }
    };

    const handleEscapeKey = (event) => {
      if (event.key === "Escape") {
        setShowNotifications(false);
        setShowProfile(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscapeKey);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscapeKey);
    };
  }, []);

  // Mark all notifications as read
  const markAllAsRead = () => {
    setNotifications((previous) =>
      previous.map((notification) => ({
        ...notification,
        unread: false,
      }))
    );
  };

  // Handle sign out
  const handleSignOut = () => {
    logout();
    navigate("/login", { replace: true });
  };

  // Notification icons
  const getNotificationIcon = (type) => {
    switch (type) {
      case "warning":
        return (
          <AlertTriangle
            size={18}
            className="text-amber-700"
          />
        );

      case "expiry":
        return (
          <Clock
            size={18}
            className="text-amber-700"
          />
        );

      case "success":
        return (
          <CheckCircle
            size={18}
            className="text-success"
          />
        );

      default:
        return null;
    }
  };

  return (
    <header className="fixed left-[250px] right-0 top-0 z-30 flex h-[70px] items-center justify-between border-b border-divider bg-white px-8">

      {/* Page Title and Breadcrumb */}
      <div>
        <h1 className="text-page-title font-semibold text-body-text">
          {pageTitle}
        </h1>

        <div className="mt-0.5 flex items-center gap-1.5 text-[12px]">
          {currentPath === "returns" ? (
            <Link
              to="/sales"
              className="text-muted transition-colors hover:text-primary hover:underline"
            >
              {breadcrumbSection}
            </Link>
          ) : (
            <span className="text-muted">{breadcrumbSection}</span>
          )}

          <span className="text-muted">/</span>

          {/* Categories Breadcrumb */}
          {currentPath === "categories" ? (
            <>
              <Link
                to="/medicines"
                className="font-medium text-primary transition-colors hover:underline"
              >
                Medicines
              </Link>

              <span className="text-muted">/</span>

              <span className="font-medium text-body-text">
                Categories
              </span>
            </>
          ) : (
            <span className="font-medium text-body-text">
              {pageTitle}
            </span>
          )}
        </div>
      </div>

      {/* Right Section */}
      <div className="flex h-full items-center">

        {/* Notifications */}
        <div
          ref={notificationRef}
          className="relative flex h-full items-center border-r border-divider pr-7"
        >
          <button
            type="button"
            onClick={() => {
              setShowNotifications((previous) => !previous);
              setShowProfile(false);
            }}
            aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ""}`}
            aria-expanded={showNotifications}
            className="relative rounded-full p-2 text-body-text transition-colors hover:bg-app-background"
          >
            <Bell size={23} strokeWidth={1.8} />

            {unreadCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-danger px-1 text-[10px] font-semibold leading-none text-white">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </button>

          {/* Notifications Dropdown */}
          {showNotifications && (
            <div className="absolute right-0 top-[60px] z-50 w-[380px] overflow-hidden rounded-xl border border-divider bg-white shadow-xl">

              {/* Dropdown Header */}
              <div className="flex h-[52px] items-center justify-between border-b border-divider px-5">
                <div className="flex items-center gap-3">
                  <h3 className="text-[16px] font-semibold text-body-text">
                    Notifications
                  </h3>

                  {unreadCount > 0 && (
                    <span className="rounded-full bg-primary-light px-2 py-0.5 text-[10px] font-medium text-primary">
                      {unreadCount} New
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={markAllAsRead}
                      className="text-[12px] font-semibold text-primary hover:underline"
                    >
                      Mark all as read
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setShowNotifications(false)}
                    aria-label="Close notifications"
                    className="text-muted transition-colors hover:text-body-text"
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>

              {/* Notification List */}
              <div className="max-h-[420px] overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="px-5 py-10 text-center text-sm text-muted">
                    No notifications available.
                  </div>
                ) : (
                  notifications.map((notification) => (
                    <div
                      key={notification.id}
                      className={`border-b border-divider px-4 py-3 ${
                        notification.unread
                          ? "bg-blue-50"
                          : "bg-white"
                      }`}
                    >
                      <div className="flex gap-3">
                        <div className="mt-1 shrink-0">
                          {getNotificationIcon(notification.type)}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="text-[13px] font-semibold text-body-text">
                              {notification.title}
                            </h4>

                            {notification.unread && (
                              <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-primary" />
                            )}
                          </div>

                          <p className="mt-1 text-[12px] leading-4 text-muted">
                            {notification.description}
                          </p>

                          <div className="mt-2 flex items-center justify-between">
                            <span className="text-[11px] text-muted">
                              {notification.time}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Dropdown Footer */}
              <button
                type="button"
                onClick={() => setShowNotifications(false)}
                className="h-12 w-full text-[13px] font-medium text-primary transition-colors hover:bg-app-background"
              >
                View all alerts
              </button>
            </div>
          )}
        </div>

        {/* Logged-in User Profile */}
        <div
          ref={profileRef}
          className="relative flex h-full items-center pl-6"
        >
          <button
            type="button"
            onClick={() => {
              setShowProfile((previous) => !previous);
              setShowNotifications(false);
            }}
            aria-expanded={showProfile}
            className="flex items-center gap-3 rounded-lg px-1 py-2 transition-colors hover:bg-app-background"
          >
            {/* Dynamic Avatar */}
            <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-primary-light text-[14px] font-semibold text-primary">
              {user?.profileImage ? (
                <img
                  src={user.profileImage}
                  alt=""
                  className="h-full w-full object-cover"
                />
              ) : (
                getUserInitials(user?.name)
              )}
            </div>

            {/* Dynamic User Details */}
            <div className="text-left">
              <p className="text-[14px] font-medium text-body-text">
                {user?.name || "User"}
              </p>

              <p className="text-[12px] text-muted">
                {getRoleLabel(user)}
              </p>
            </div>

            <ChevronDown
              size={18}
              className="ml-2 text-muted"
            />
          </button>

          {/* Profile Dropdown */}
          {showProfile && (
            <div className="absolute right-0 top-[60px] z-50 w-52 rounded-lg border border-divider bg-white py-2 shadow-xl">

              {/* User Information */}
              <div className="border-b border-divider px-4 pb-3 pt-2">
                <p className="text-[13px] font-semibold text-body-text">
                  {user?.name || "User"}
                </p>

                <p className="mt-0.5 text-[11px] text-muted">
                  {user?.email || ""}
                </p>

                <p className="mt-1 text-[11px] font-medium text-primary">
                  {getRoleLabel(user)}
                </p>
              </div>

              {/* My Profile */}
              <Link
                to="/profile"
                onClick={() => setShowProfile(false)}
                className="flex w-full items-center gap-3 px-4 py-2.5 text-[13px] text-body-text transition-colors hover:bg-app-background"
              >
                <UserRound size={17} />
                My Profile
              </Link>

              <div className="my-1 border-t border-divider" />

              {/* Sign Out */}
              <button
                type="button"
                onClick={handleSignOut}
                className="flex w-full items-center gap-3 px-4 py-2.5 text-[13px] text-danger transition-colors hover:bg-danger-light"
              >
                <LogOut size={17} />
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
