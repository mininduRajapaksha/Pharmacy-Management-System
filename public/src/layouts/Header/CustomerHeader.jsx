import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  ChevronDown,
  ClipboardList,
  House,
  LogOut,
  Menu,
  Pill,
  UserRound,
  X,
} from "lucide-react";
import HealthCross from "../../assets/icons/HealthCross.svg";
import { useAuth } from "../../context/PharmacyAuthContext";

const customerNavigation = [
  { label: "Home", to: "/customer", icon: House, end: true },
  { label: "Medicines", to: "/customer/medicines", icon: Pill },
  { label: "Purchase History", to: "/customer/purchase-history", icon: ClipboardList },
];

function getInitials(name) {
  return name
    ?.trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "C";
}

function CustomerNavLinks({ onNavigate }) {
  return customerNavigation.map(({ label, to, icon: Icon, end }) => (
    <NavLink
      key={to}
      to={to}
      end={end}
      onClick={onNavigate}
      className={({ isActive }) => `inline-flex min-h-9 items-center gap-2 border-b-2 px-3 py-2 text-sm font-medium transition-colors ${isActive ? "border-primary text-primary" : "border-transparent text-body-text hover:border-divider hover:text-primary"}`}
    >
      <Icon size={15} strokeWidth={2} aria-hidden="true" />
      {label}
    </NavLink>
  ));
}

export default function CustomerHeader() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef(null);
  const customerName = user?.name?.trim() || "Customer";

  useEffect(() => {
    function handleOutsideClick(event) {
      if (!profileMenuRef.current?.contains(event.target)) {
        setProfileMenuOpen(false);
      }
    }

    function handleEscapeKey(event) {
      if (event.key === "Escape") {
        setProfileMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscapeKey);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscapeKey);
    };
  }, []);

  function handleSignOut() {
    logout();
    navigate("/login", { replace: true });
  }

  return (
    <header className="shrink-0 border-b border-divider bg-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex min-h-16 items-center justify-between gap-4">
          <Link to="/customer" aria-label="MediPharm Customer Portal home" className="flex min-w-0 items-center gap-2">
            <span className="grid leading-tight">
              <span className="flex items-center gap-0.5">
                <span className="text-[21px] font-bold tracking-tight text-primary">
                  Medi
                </span>
                <span className="text-[21px] font-bold tracking-tight text-body-text">
                  Pharm
                </span>
                <img
                  src={HealthCross}
                  alt=""
                  className="-ml-0.5 -mt-4 h-6 w-6"
                />
              </span>
              <span className="mt-0.5 text-[10px] font-medium tracking-wide text-muted">
                CUSTOMER PORTAL
              </span>
            </span>
          </Link>

          <nav aria-label="Customer navigation" className="hidden items-center gap-3 md:flex">
            <CustomerNavLinks />
          </nav>

          <div className="flex shrink-0 items-center gap-3 border-l border-divider pl-4 sm:pl-5">
            <div ref={profileMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((open) => !open)}
                aria-expanded={profileMenuOpen}
                aria-haspopup="true"
                className="flex items-center gap-2.5 rounded-lg text-left transition-colors hover:bg-app-background focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
              >
                <span className="inline-flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-light text-xs font-semibold text-primary">
                  {user?.profileImage ? <img src={user.profileImage} alt="" className="size-full object-cover" /> : getInitials(customerName)}
                </span>
                <span className="hidden min-w-0 sm:grid">
                  <span className="max-w-36 truncate text-sm font-medium text-body-text">{customerName}</span>
                  <span className="text-xs text-muted">Customer Profile</span>
                </span>
                <ChevronDown size={16} className="text-muted" aria-hidden="true" />
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 top-[calc(100%+0.5rem)] z-50 w-52 rounded-lg border border-divider bg-white py-2 shadow-xl">
                  <div className="border-b border-divider px-4 pb-3 pt-2">
                    <p className="truncate text-[13px] font-semibold text-body-text">{customerName}</p>
                    <p className="mt-0.5 truncate text-[11px] text-muted">{user?.email || ""}</p>
                  </div>
                  <Link
                    to="/customer/profile"
                    onClick={() => setProfileMenuOpen(false)}
                    className="flex w-full items-center gap-3 px-4 py-2.5 text-[13px] text-body-text transition-colors hover:bg-app-background"
                  >
                    <UserRound size={17} aria-hidden="true" />
                    My Profile
                  </Link>
                  <div className="my-1 border-t border-divider" />
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="flex w-full items-center gap-3 px-4 py-2.5 text-[13px] text-danger transition-colors hover:bg-danger-light"
                  >
                    <LogOut size={17} aria-hidden="true" />
                    Logout
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              className="inline-flex size-9 items-center justify-center rounded-lg text-body-text hover:bg-app-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary md:hidden"
              aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((open) => !open)}
            >
              {mobileMenuOpen ? <X size={19} /> : <Menu size={19} />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav aria-label="Customer navigation" className="flex flex-col gap-1 border-t border-divider py-3 md:hidden">
            <CustomerNavLinks onNavigate={() => setMobileMenuOpen(false)} />
          </nav>
        )}
      </div>
    </header>
  );
}
