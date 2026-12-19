import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  BookOpen,
  Clock3,
  Droplet,
  Heart,
  Headset,
  History,
  Mail,
  MapPin,
  Phone,
  Pill,
  Search,
  ShieldCheck,
  Sparkles,
  Wind,
} from "lucide-react";
import Button from "../../components/common/Button";
import SearchBar from "../../components/common/SearchBar";
import { PHARMACY_MEDICINES_CATALOG } from "../../data/odithaMockData";
import PharmacyCustomerImage from "../../assets/images/PharmacyCustomer.png";

const categoryIcons = {
  Analgesics: Pill,
  Antibiotics: ShieldCheck,
  Antidiabetics: Droplet,
  Cardiovascular: Heart,
  Gastrointestinal: Activity,
  Antihistamines: Sparkles,
  Respiratory: Wind,
};

const categoryDescriptions = {
  Analgesics: "Pain relief medicine information",
  Antibiotics: "Antibiotic medicine information",
  Antidiabetics: "Diabetes care medicine information",
  Cardiovascular: "Heart and circulation medicine information",
  Gastrointestinal: "Digestive health medicine information",
  Antihistamines: "Allergy medicine information",
  Respiratory: "Respiratory medicine information",
};

const categoryIconColors = [
  "bg-primary-light text-primary",
  "bg-success/10 text-success",
  "bg-warning/20 text-warning",
  "bg-danger-light text-danger",
  "bg-table-header text-muted",
];

const features = [
  {
    title: "Trusted Pharmacy",
    description: "Reliable pharmacy services and helpful guidance.",
    icon: ShieldCheck,
    color: "bg-primary-light text-primary",
  },
  {
    title: "Medicine Information",
    description: "Access useful medicine details and guidance.",
    icon: BookOpen,
    color: "bg-primary-light text-primary",
  },
  {
    title: "Customer Support",
    description: "Get assistance when you need it.",
    icon: Headset,
    color: "bg-success/10 text-success",
  },
  {
    title: "Purchase Records",
    description: "Convenient access to your purchase history.",
    icon: History,
    color: "bg-table-header text-muted",
  },
];

const pharmacyInformation = [
  { label: "Pharmacy Address", value: "To be confirmed", icon: MapPin },
  { label: "Contact Number", value: "To be confirmed", icon: Phone },
  { label: "Email Address", value: "To be confirmed", icon: Mail },
  { label: "Opening Hours", value: "To be confirmed", icon: Clock3 },
];

function makeMedicineRoute({ search = "", category = "" } = {}) {
  const query = new URLSearchParams();
  if (search.trim()) query.set("search", search.trim());
  if (category) query.set("category", category);
  const queryString = query.toString();
  return `/customer/medicines${queryString ? `?${queryString}` : ""}`;
}

export default function CustomerHome() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const categories = useMemo(
    () => [...new Set(PHARMACY_MEDICINES_CATALOG.map((medicine) => medicine.category).filter(Boolean))],
    [],
  );

  function submitSearch(event) {
    event.preventDefault();
    navigate(makeMedicineRoute({ search }));
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-8 px-4 py-6 sm:px-6 sm:py-8">
      <section className="grid items-center gap-6 rounded-xl border border-divider bg-white p-5 shadow-sm sm:p-6 lg:grid-cols-2 lg:gap-8" aria-labelledby="customer-home-title">
        <div className="flex flex-col items-start justify-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-light px-2.5 py-1 text-xs font-medium text-primary">
            <ShieldCheck size={14} aria-hidden="true" />
            Trusted Community Pharmacy
          </span>
          <h1 id="customer-home-title" className="mt-4 text-main-heading font-semibold text-body-text">
            Your Health, Our Priority
          </h1>
          <p className="mt-3 max-w-lg text-body leading-5 text-muted">
            Discover reliable medicine information and stay connected with your trusted pharmacy.
          </p>
          <div className="mt-5 flex w-full flex-wrap gap-3">
            <Button icon={<Pill size={16} />} onClick={() => navigate("/customer/medicines")}>
              Explore Medicines
            </Button>
            <Button variant="secondary" icon={<BookOpen size={16} />} onClick={() => navigate("/customer/purchase-history")}>
              View Purchase History
            </Button>
          </div>
        </div>
        <img
          src={PharmacyCustomerImage}
          alt="A pharmacist advising a customer at a pharmacy counter"
          className="aspect-[16/9] w-full rounded-lg object-cover"
        />
      </section>

      <section className="rounded-xl border border-divider bg-white p-5 shadow-sm sm:p-6" aria-labelledby="medicine-search-title">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 id="medicine-search-title" className="text-section-heading font-semibold text-body-text">Find Your Medicine</h2>
            <p className="mt-1 text-sm text-muted">Search medicine names and explore useful dosage information.</p>
          </div>
          <Link to="/customer/medicines" className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-primary hover:text-primary-dark">
            Browse All Medicines <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
        <form onSubmit={submitSearch} className="mt-4 flex flex-col gap-3 sm:flex-row">
          <SearchBar
            className="flex-1"
            value={search}
            onChange={setSearch}
            placeholder="Search medicines by name..."
            label="Search medicines by name"
          />
          <Button type="submit" icon={<Search size={16} />} className="w-full sm:w-auto">
            Search
          </Button>
        </form>
      </section>

      <section aria-labelledby="featured-categories-title">
        <div className="mb-4">
          <h2 id="featured-categories-title" className="text-section-heading font-semibold text-body-text">Featured Medicine Categories</h2>
          <p className="mt-1 text-sm text-muted">Explore medicines organized by their existing pharmacy categories.</p>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((category, index) => {
            const Icon = categoryIcons[category] || Pill;
            return (
              <Link
                key={category}
                to={makeMedicineRoute({ category })}
                className="flex min-h-20 items-center gap-3 rounded-lg border border-divider bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <span className={`inline-flex size-11 shrink-0 items-center justify-center rounded-lg ${categoryIconColors[index % categoryIconColors.length]}`}>
                  <Icon size={20} strokeWidth={1.8} aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-body-text">{category}</span>
                  <span className="mt-1 block text-xs leading-4 text-muted">{categoryDescriptions[category] || "Medicine information in this category"}</span>
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="why-medipharm-title">
        <div className="mb-4">
          <h2 id="why-medipharm-title" className="text-section-heading font-semibold text-body-text">Why Choose MediPharm?</h2>
          <p className="mt-1 text-sm text-muted">Built around reliable information, transparency, and patient care.</p>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {features.map(({ title, description, icon: Icon, color }) => (
            <article key={title} className="rounded-lg border border-divider bg-white p-5 shadow-sm">
              <span className={`inline-flex size-10 items-center justify-center rounded-lg ${color}`}>
                <Icon size={19} strokeWidth={1.8} aria-hidden="true" />
              </span>
              <h3 className="mt-3 text-sm font-semibold text-body-text">{title}</h3>
              <p className="mt-2 text-sm leading-5 text-muted">{description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="grid gap-5 rounded-xl border border-divider bg-white p-5 shadow-sm sm:p-6 lg:grid-cols-[1.2fr_.8fr] lg:items-center" aria-labelledby="pharmacy-information-title">
        <div>
          <h2 id="pharmacy-information-title" className="text-section-heading font-semibold text-body-text">Pharmacy Information</h2>
          <p className="mt-1 text-sm text-muted">Branch contact details will be confirmed by MediPharm.</p>
          <dl className="mt-5 grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2">
            {pharmacyInformation.map(({ label, value, icon: Icon }) => (
              <div key={label} className="flex items-start gap-2.5">
                <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-light text-primary">
                  <Icon size={17} aria-hidden="true" />
                </span>
                <div>
                  <dt className="text-xs text-muted">{label}</dt>
                  <dd className="mt-1 text-sm font-medium text-body-text">{value}</dd>
                </div>
              </div>
            ))}
          </dl>
        </div>
        <div className="flex min-h-44 flex-col items-center justify-center rounded-lg border border-divider bg-app-background p-6 text-center">
          <span className="inline-flex size-12 items-center justify-center rounded-full bg-primary-light text-primary">
            <MapPin size={22} aria-hidden="true" />
          </span>
          <h3 className="mt-3 text-sm font-semibold text-body-text">Branch details to be confirmed</h3>
          <p className="mt-1 max-w-sm text-sm leading-5 text-muted">Pharmacy location and branch information will appear here when confirmed.</p>
        </div>
      </section>

      <section className="flex flex-col gap-4 rounded-lg border border-primary/20 bg-primary-light/60 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6" aria-labelledby="customer-support-title">
        <div>
          <h2 id="customer-support-title" className="text-section-heading font-semibold text-body-text">Need Assistance?</h2>
          <p className="mt-1 text-sm text-body-text">Our team is here to help with your pharmacy-related enquiries.</p>
        </div>
        <a
          href="mailto:support@medipharm.lk"
          className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-white transition-colors hover:bg-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <Mail size={16} aria-hidden="true" />
          Contact Us
        </a>
      </section>
    </div>
  );
}
