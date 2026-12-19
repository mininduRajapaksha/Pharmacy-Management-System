import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Info, Pill, Search } from "lucide-react";
import Button from "../../components/common/Button";
import EmptyState from "../../components/common/EmptyState";
import { Modal } from "../../components/common/Overlays";
import SearchBar from "../../components/common/SearchBar";
import Select from "../../components/common/Select";
import StatusBadge from "../../components/common/StatusBadge";
import { PHARMACY_MEDICINES_CATALOG } from "../../data/odithaMockData";
import TabletImage from "../../assets/images/tablet.png";
import BottleImage from "../../assets/images/MediBottle.png";

const dispensingOptions = [
  { value: "all", label: "All dispensing types" },
  { value: "otc", label: "Over-the-counter" },
  { value: "prescription", label: "Prescription required" },
];

function formatMedicineForm(name) {
  const match = name.match(/\b(Capsule|Tablet|Inhaler|Solution)\b/i);
  return match?.[0] || "Medicine";
}

export default function CustomerMedicines() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [category, setCategory] = useState(searchParams.get("category") || "all");
  const [dispensing, setDispensing] = useState("all");
  const [selectedMedicine, setSelectedMedicine] = useState(null);
  const categories = useMemo(
    () => [...new Set(PHARMACY_MEDICINES_CATALOG.map((medicine) => medicine.category).filter(Boolean))],
    [],
  );
  const filteredMedicines = useMemo(() => {
    const term = search.trim().toLowerCase();
    return PHARMACY_MEDICINES_CATALOG.filter((medicine) => {
      const matchesSearch = !term || `${medicine.name} ${medicine.category}`.toLowerCase().includes(term);
      const matchesCategory = category === "all" || medicine.category === category;
      const matchesDispensing = dispensing === "all"
        || (dispensing === "prescription" ? medicine.prescriptionRequired : !medicine.prescriptionRequired);
      return matchesSearch && matchesCategory && matchesDispensing;
    });
  }, [search, category, dispensing]);

  function submitSearch(event) {
    event.preventDefault();
    const next = new URLSearchParams(searchParams);
    search.trim() ? next.set("search", search.trim()) : next.delete("search");
    category === "all" ? next.delete("category") : next.set("category", category);
    setSearchParams(next, { replace: true });
  }

  function chooseCategory(value) {
    setCategory(value);
    const next = new URLSearchParams(searchParams);
    value === "all" ? next.delete("category") : next.set("category", value);
    setSearchParams(next, { replace: true });
  }

  function clearFilters() {
    setSearch("");
    setCategory("all");
    setDispensing("all");
    setSearchParams({}, { replace: true });
  }

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <nav aria-label="Breadcrumb" className="mb-2 text-xs text-muted"><Link to="/customer" className="hover:text-primary">Home</Link><span className="px-2">/</span><span className="text-body-text">Medicines</span></nav>
          <h1 className="text-main-heading font-semibold text-body-text">Medicine Catalogue</h1>
          <p className="mt-1 text-sm text-muted">Explore medicine information and find the details you need.</p>
        </div>
        <span className="inline-flex items-center gap-1.5 self-start rounded-full border border-divider bg-white px-3 py-1 text-xs text-muted sm:self-auto"><Info size={14} className="text-primary" />Informational catalogue · In-store dispensing only</span>
      </div>

      <form onSubmit={submitSearch} className="mb-5 flex flex-col gap-3 rounded-xl border border-divider bg-white p-4 shadow-sm sm:flex-row">
        <SearchBar value={search} onChange={setSearch} placeholder="Search medicines by name..." label="Search medicines by name" className="flex-1" />
        <Button type="submit" icon={<Search size={16} />}>Search</Button>
      </form>

      <div className="grid items-start gap-5 lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="rounded-xl border border-divider bg-white p-5 shadow-sm" aria-label="Medicine filters">
          <div className="flex items-center justify-between border-b border-divider pb-3">
            <h2 className="text-sm font-semibold text-body-text">Filters</h2>
            <button type="button" onClick={clearFilters} className="text-xs font-medium text-primary hover:text-primary-dark">Clear All</button>
          </div>
          <fieldset className="mt-4">
            <legend className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">Categories</legend>
            <div className="space-y-1">
              {[{ value: "all", label: "All Medicines" }, ...categories.map((name) => ({ value: name, label: name }))].map((option) => (
                <button key={option.value} type="button" onClick={() => chooseCategory(option.value)} aria-pressed={category === option.value} className={`w-full rounded-md px-3 py-2 text-left text-sm transition-colors ${category === option.value ? "bg-primary-light font-medium text-primary" : "text-body-text hover:bg-app-background"}`}>
                  {option.label}
                </button>
              ))}
            </div>
          </fieldset>
          <div className="mt-4 border-t border-divider pt-4">
            <Select label="Dispensing type" options={dispensingOptions} value={dispensing} onChange={setDispensing} />
          </div>
        </aside>

        <section aria-label="Medicine results" className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
            <p>Showing {filteredMedicines.length} of {PHARMACY_MEDICINES_CATALOG.length} medicines</p>
            <span className="rounded-full bg-table-header px-3 py-1 text-xs text-body-text">Category: {category === "all" ? "All Medicines" : category}</span>
          </div>
          {filteredMedicines.length === 0 ? (
            <EmptyState variant="no-results" title="No medicines found" description="Try another search or clear the selected filters." action={<Button variant="secondary" onClick={clearFilters}>Clear Filters</Button>} />
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filteredMedicines.map((medicine, index) => {
                const illustration = index % 3 === 1 ? BottleImage : TabletImage;
                return (
                  <article key={medicine.id} className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-divider bg-white shadow-sm transition-shadow hover:shadow-md">
                    <img src={illustration} alt="Illustrative medicine packaging" className="h-36 w-full bg-table-header object-cover" />
                    <div className="flex flex-1 flex-col p-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-medium text-primary">{medicine.category}</span>
                        <StatusBadge status={medicine.prescriptionRequired ? "warning" : "info"} showDot={false} className="px-2">{medicine.prescriptionRequired ? "Prescription Required" : "OTC"}</StatusBadge>
                      </div>
                      <h2 className="mt-2 text-sm font-semibold text-body-text">{medicine.name}</h2>
                      <p className="mt-1 text-sm text-muted">{formatMedicineForm(medicine.name)} · {medicine.prescriptionRequired ? "Dispensed with a prescription" : "Over-the-counter medicine"}</p>
                      <p className="mt-2 text-xs leading-5 text-muted">For medicine guidance, please speak with the pharmacy team.</p>
                    </div>
                    <div className="flex items-center justify-between border-t border-divider bg-app-background/70 px-4 py-3">
                      <span className="inline-flex items-center gap-1.5 text-xs text-muted"><Pill size={14} />In-store dispensing</span>
                      <Button className="h-9 px-3 text-xs" onClick={() => setSelectedMedicine(medicine)}>View Details</Button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <Modal isOpen={Boolean(selectedMedicine)} onClose={() => setSelectedMedicine(null)} title="Medicine Information" footer={<Button variant="secondary" onClick={() => setSelectedMedicine(null)}>Close</Button>}>
        {selectedMedicine && <div className="space-y-3 text-sm text-body-text"><p className="text-base font-semibold">{selectedMedicine.name}</p><p><span className="text-muted">Category: </span>{selectedMedicine.category}</p><p><span className="text-muted">Dispensing: </span>{selectedMedicine.prescriptionRequired ? "Prescription required" : "Over-the-counter"}</p><p className="rounded-lg bg-app-background p-3 leading-5 text-muted">This catalogue provides general information only. Ask a pharmacist for advice and confirm in-store details before visiting.</p></div>}
      </Modal>
    </main>
  );
}
