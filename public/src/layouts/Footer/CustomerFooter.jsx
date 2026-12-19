import { Clock3, Mail, MapPin, Phone } from "lucide-react";
import { Link } from "react-router-dom";
import HealthCross from "../../assets/icons/HealthCross.svg";

// Replace these design-reference details if the pharmacy's confirmed contacts differ.
const customerContact = {
  phone: "+94 11 234 5678",
  email: "support@medipharm.lk",
  address: "142 Galle Road, Colombo 03",
  hours: "Mon – Sun: 8:00 AM – 9:00 PM",
};

const quickLinks = [
  { label: "Home", to: "/customer" },
  { label: "Medicines", to: "/customer/medicines" },
  { label: "Purchase History", to: "/customer/purchase-history" },
  { label: "My Profile", to: "/customer/profile" },
];

const supportLinks = [
  { label: "Contact Us", href: `mailto:${customerContact.email}` },
  { label: "Help & Support", href: `mailto:${customerContact.email}` },
  { label: "Frequently Asked Questions", to: "/customer/faqs" },
  { label: "Privacy Policy", to: "/customer/privacy-policy" },
  { label: "Terms & Conditions", to: "/customer/terms" },
];

const socialLinks = [
  { label: "Facebook", icon: "facebook" },
  { label: "Instagram", icon: "instagram" },
  { label: "LinkedIn", icon: "linkedin" },
];

function SocialMark({ network }) {
  if (network === "facebook") {
    return <svg viewBox="0 0 24 24" className="size-4 fill-current" aria-hidden="true"><path d="M13.2 21v-8h2.7l.4-3h-3.1V8.1c0-.9.3-1.5 1.6-1.5h1.7V3.9c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.4V10H7v3h2.8v8h3.4Z" /></svg>;
  }
  if (network === "instagram") {
    return <svg viewBox="0 0 24 24" className="size-4 fill-none stroke-current" strokeWidth="1.8" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.6" cy="6.7" r=".8" className="fill-current stroke-none" /></svg>;
  }
  return <svg viewBox="0 0 24 24" className="size-4 fill-current" aria-hidden="true"><path d="M5.1 8.4a1.9 1.9 0 1 0 0-3.8 1.9 1.9 0 0 0 0 3.8ZM3.5 10h3.2v10.5H3.5V10Zm5.2 0h3.1v1.4h.1c.4-.8 1.5-1.7 3.2-1.7 3.4 0 4 2.2 4 5.1v5.7h-3.2v-5c0-1.2 0-2.8-1.8-2.8s-2.1 1.3-2.1 2.7v5.1H8.7V10Z" /></svg>;
}

function FooterLink({ to, href, children }) {
  const className = "text-sm text-muted transition-colors hover:text-primary";
  return href
    ? <a href={href} className={className}>{children}</a>
    : <Link to={to} className={className}>{children}</Link>;
}

export default function CustomerFooter() {
  return (
    <footer className="shrink-0 border-t border-divider bg-white">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 xl:grid-cols-4 xl:gap-10">
          <section aria-labelledby="customer-footer-brand">
            <h2 id="customer-footer-brand" className="sr-only">MediPharm</h2>
            <Link to="/customer" aria-label="MediPharm Customer Portal home" className="inline-flex items-center gap-2">
              <span className="inline-flex size-9 items-center justify-center rounded-lg bg-primary-light">
                <img src={HealthCross} alt="" className="size-5" />
              </span>
              <span className="text-sm font-semibold text-body-text">MediPharm<span className="text-primary">+</span></span>
            </Link>
            <p className="mt-3 max-w-xs text-sm leading-5 text-muted">
              Your trusted partner for accessible pharmacy information and healthcare services.
            </p>
            <div className="mt-4 flex items-center gap-2">
              {socialLinks.map(({ label, icon }) => (
                <span key={label} role="img" aria-label={label} title={label} className="inline-flex size-8 items-center justify-center rounded-md border border-divider text-muted">
                  <SocialMark network={icon} />
                </span>
              ))}
            </div>
          </section>

          <section aria-labelledby="customer-footer-quick-links">
            <h2 id="customer-footer-quick-links" className="text-sm font-semibold text-body-text">Quick Links</h2>
            <ul className="mt-3 space-y-2.5">
              {quickLinks.map(({ label, to }) => <li key={to}><FooterLink to={to}>{label}</FooterLink></li>)}
            </ul>
          </section>

          <section aria-labelledby="customer-footer-support">
            <h2 id="customer-footer-support" className="text-sm font-semibold text-body-text">Customer Support</h2>
            <ul className="mt-3 space-y-2.5">
              {supportLinks.map((item) => <li key={item.label}><FooterLink to={item.to} href={item.href}>{item.label}</FooterLink></li>)}
            </ul>
          </section>

          <section aria-labelledby="customer-footer-contact">
            <h2 id="customer-footer-contact" className="text-sm font-semibold text-body-text">Contact Information</h2>
            <ul className="mt-3 space-y-3">
              <li className="flex items-start gap-2.5 text-sm text-body-text"><Phone size={15} className="mt-0.5 shrink-0 text-primary" /><a className="hover:text-primary" href={`tel:${customerContact.phone.replaceAll(" ", "")}`}>{customerContact.phone}</a></li>
              <li className="flex items-start gap-2.5 text-sm text-body-text"><Mail size={15} className="mt-0.5 shrink-0 text-primary" /><a className="break-all hover:text-primary" href={`mailto:${customerContact.email}`}>{customerContact.email}</a></li>
              <li className="flex items-start gap-2.5 text-sm text-body-text"><MapPin size={15} className="mt-0.5 shrink-0 text-primary" /><span>{customerContact.address}</span></li>
              <li className="flex items-start gap-2.5 text-sm text-body-text"><Clock3 size={15} className="mt-0.5 shrink-0 text-primary" /><span>{customerContact.hours}</span></li>
            </ul>
          </section>
        </div>

        <div className="mt-8 flex flex-col gap-3 border-t border-divider pt-4 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} MediPharm. All rights reserved. <span className="mx-1">•</span> Designed to support better healthcare access.</p>
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            <Link to="/customer/privacy-policy" className="transition-colors hover:text-primary">Privacy Policy</Link>
            <Link to="/customer/terms" className="transition-colors hover:text-primary">Terms &amp; Conditions</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
