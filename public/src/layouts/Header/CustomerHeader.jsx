import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { ClipboardList, House, Menu, Pill, X } from "lucide-react";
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
      className={({ isActive }) => `inline-flex min-h-9 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${isActive ? "bg-primary-light text-primary" : "text-body-text hover:bg-app-background hover:text-primary"}`}
    >
      <Icon size={15} strokeWidth={2} aria-hidden="true" />
      {label}
    </NavLink>
  ));
}

export default function CustomerHeader() {
  const { user } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const customerName = user?.name?.trim() || "Customer";

  return (
    <header className="shrink-0 border-b border-divider bg-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex min-h-16 items-center justify-between gap-4">
          <Link to="/customer" aria-label="MediPharm Customer Portal home" className="flex min-w-0 items-center gap-2">
            <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-light">
              <img src={HealthCross} alt="" className="size-5" />
            </span>
            <span className="grid leading-tight">
              <span className="whitespace-nowrap text-sm font-semibold text-body-text">MediPharm<span className="text-primary">+</span></span>
              <span className="mt-0.5 text-[11px] font-medium tracking-wide text-muted">CUSTOMER PORTAL</span>
            </span>
          </Link>

          <nav aria-label="Customer navigation" className="hidden items-center gap-3 md:flex">
            <CustomerNavLinks />
          </nav>

          <div className="flex shrink-0 items-center gap-3 border-l border-divider pl-4 sm:pl-5">
            <Link to="/customer/profile" className="flex items-center gap-2.5 rounded-lg text-left transition-colors hover:bg-app-background focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">
              <span className="inline-flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-light text-xs font-semibold text-primary">
                {user?.profileImage ? <img src={user.profileImage} alt="" className="size-full object-cover" /> : getInitials(customerName)}
              </span>
              <span className="hidden min-w-0 sm:grid">
                <span className="max-w-36 truncate text-sm font-medium text-body-text">{customerName}</span>
                <span className="text-xs text-muted">Customer Profile</span>
              </span>
            </Link>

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
