import { useMemo, useState } from "react";
import { Plus, PackageCheck, AlertCircle } from "lucide-react";

import SearchBar from "../../components/common/SearchBar";
import Select from "../../components/common/Select";
import StatusBadge from "../../components/common/StatusBadge";
import Button from "../../components/common/Button";
import EmptyState from "../../components/common/EmptyState";

function formatCurrency(amount) {
  return `LKR ${Number(amount || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function PosCatalogPanel({
  medicines = [],
  cartItems = [],
  onAddMedicine,
}) {
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All Categories");
  const [rxFilter, setRxFilter] = useState("All Types");

  const categories = useMemo(() => {
    const unique = Array.from(new Set(medicines.map((item) => item.category)));
    return ["All Categories", ...unique];
  }, [medicines]);

  const filteredMedicines = useMemo(() => {
    const query = search.trim().toLowerCase();

    return medicines.filter((med) => {
      const matchesSearch =
        !query ||
        med.name.toLowerCase().includes(query) ||
        med.code.toLowerCase().includes(query) ||
        med.category.toLowerCase().includes(query);

      const matchesCategory =
        categoryFilter === "All Categories" || med.category === categoryFilter;

      const matchesRx =
        rxFilter === "All Types" ||
        (rxFilter === "Rx Required" && med.prescriptionRequired) ||
        (rxFilter === "OTC" && !med.prescriptionRequired);

      return matchesSearch && matchesCategory && matchesRx;
    });
  }, [medicines, search, categoryFilter, rxFilter]);

  const getCartQuantity = (medicineId) => {
    const match = cartItems.find((item) => item.medicineId === medicineId);
    return match ? match.quantity : 0;
  };

  return (
    <div className="flex flex-col rounded-[10px] border border-divider bg-white p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-section-heading font-semibold text-body-text">
            Medicine Catalog
          </h2>
          <p className="text-[12px] text-muted">
            Search by medicine name, code, or category and add items to the cart
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-table-header px-3 py-1 text-[12px] font-medium text-body-text">
          <PackageCheck size={14} className="text-primary" aria-hidden="true" />
          {filteredMedicines.length} products
        </span>
      </div>

      {/* Search & Filters */}
      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-12">
        <div className="sm:col-span-6">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Search medicine name or code (e.g. AMX-500)..."
            label="Search medicines"
          />
        </div>

        <div className="sm:col-span-3">
          <Select
            value={categoryFilter}
            onChange={setCategoryFilter}
            options={categories}
            aria-label="Filter by category"
          />
        </div>

        <div className="sm:col-span-3">
          <Select
            value={rxFilter}
            onChange={setRxFilter}
            options={["All Types", "Rx Required", "OTC"]}
            aria-label="Filter by prescription requirement"
          />
        </div>
      </div>

      {/* Medicine Grid */}
      {filteredMedicines.length === 0 ? (
        <EmptyState
          variant="no-results"
          title="No medicines match your search"
          description="Try another medicine name, code, or clear the category filters."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setSearch("");
                setCategoryFilter("All Categories");
                setRxFilter("All Types");
              }}
            >
              Reset Filters
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {filteredMedicines.map((med) => {
            const inCartQty = getCartQuantity(med.id);
            const remainingToAdd = Math.max(0, med.availableStock - inCartQty);
            const outOfStock = med.availableStock <= 0;
            const atStockLimit = !outOfStock && remainingToAdd <= 0;

            return (
              <div
                key={med.id}
                className={`flex flex-col justify-between gap-3 rounded-[10px] border p-4 transition-colors ${
                  outOfStock
                    ? "border-divider bg-app-background/70 opacity-75"
                    : inCartQty > 0
                    ? "border-primary/40 bg-primary-light/15"
                    : "border-divider bg-white hover:border-primary/40"
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold text-body-text">
                        {med.name}
                      </p>
                      <p className="mt-0.5 text-[12px] text-muted">
                        {med.code} • {med.category}
                      </p>
                    </div>
                    <StatusBadge
                      status={med.prescriptionRequired ? "info" : "neutral"}
                      label={med.prescriptionRequired ? "Rx" : "OTC"}
                      showDot={false}
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <p className="text-[16px] font-semibold text-primary">
                      {formatCurrency(med.unitPrice)}
                    </p>

                    <StatusBadge
                      status={
                        outOfStock
                          ? "error"
                          : med.availableStock <= 25
                          ? "warning"
                          : "success"
                      }
                      label={
                        outOfStock
                          ? "Out of stock"
                          : `${med.availableStock} in stock`
                      }
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-divider pt-3">
                  {inCartQty > 0 ? (
                    <span className="text-[12px] font-medium text-primary-dark">
                      In cart: {inCartQty}
                      {atStockLimit && " (max)"}
                    </span>
                  ) : outOfStock ? (
                    <span className="inline-flex items-center gap-1 text-[12px] text-danger">
                      <AlertCircle size={13} aria-hidden="true" />
                      Unavailable
                    </span>
                  ) : (
                    <span className="text-[12px] text-muted">
                      Available: {remainingToAdd}
                    </span>
                  )}

                  <Button
                    variant={atStockLimit ? "secondary" : "primary"}
                    icon={<Plus />}
                    disabled={outOfStock || atStockLimit}
                    onClick={() => onAddMedicine(med)}
                    className="!h-[34px] !px-3 !text-[13px]"
                  >
                    {outOfStock
                      ? "Out of Stock"
                      : atStockLimit
                      ? "Stock Limit"
                      : "Add to Cart"}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
