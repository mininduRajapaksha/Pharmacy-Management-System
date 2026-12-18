
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Plus,
  Pill,
  CheckCircle,
  Ban,
  Layers,
  Edit,
} from "lucide-react";

import SearchBar from "../../components/common/SearchBar";
import Select from "../../components/common/Select";
import InputField from "../../components/common/InputField";
import Textarea from "../../components/common/Textarea";
import Toggle from "../../components/common/Toggle";
import StatusBadge from "../../components/common/StatusBadge";
import Button from "../../components/common/Button";
import ActionButton from "../../components/common/ActionButton";
import Table from "../../components/common/Table";
import Pagination from "../../components/common/Pagination";
import { Modal, ConfirmationDialog } from "../../components/common/Overlays";

// --------------------------------------------------
// Initial medicine data
// --------------------------------------------------

const initialMedicines = [
  {
    id: 1,
    code: "MED-001",
    name: "Panadol 500mg",
    category: "Analgesics",
    manufacturer: "Lanka Health Labs",
    reorderLevel: 400,
    sellingPrice: 5.0,
    prescriptionRequired: "Yes",
    description:
      "Panadol Tablets are a pain-relieving and fever-reducing medication containing 500 mg of paracetamol as the active ingredient.",
    active: true,
  },
  {
    id: 2,
    code: "MED-002",
    name: "Amoxicillin 500mg",
    category: "Antibiotics",
    manufacturer: "Ceylon MedSupply",
    reorderLevel: 150,
    sellingPrice: 5.0,
    prescriptionRequired: "Yes",
    description: "Amoxicillin 500mg capsules.",
    active: true,
  },
  {
    id: 3,
    code: "MED-003",
    name: "Cetirizine 10mg",
    category: "Antihistamines",
    manufacturer: "Ceylon MedSupply",
    reorderLevel: 300,
    sellingPrice: 5.0,
    prescriptionRequired: "No",
    description: "Cetirizine 10mg tablets.",
    active: false,
  },
  {
    id: 4,
    code: "MED-004",
    name: "Omeprazole 20mg",
    category: "Gastrointestinal",
    manufacturer: "Lanka Health Labs",
    reorderLevel: 100,
    sellingPrice: 5.0,
    prescriptionRequired: "Yes",
    description: "Omeprazole 20mg capsules.",
    active: true,
  },
  {
    id: 5,
    code: "MED-005",
    name: "Vitamin C 500mg",
    category: "Supplements",
    manufacturer: "Ceylon MedSupply",
    reorderLevel: 75,
    sellingPrice: 5.0,
    prescriptionRequired: "No",
    description: "Vitamin C 500mg tablets.",
    active: true,
  },
  {
    id: 6,
    code: "MED-006",
    name: "Azithromycin 250mg",
    category: "Antibiotics",
    manufacturer: "Lanka Pharma Traders",
    reorderLevel: 125,
    sellingPrice: 5.0,
    prescriptionRequired: "Yes",
    description: "Azithromycin 250mg tablets.",
    active: false,
  },
  {
    id: 7,
    code: "MED-007",
    name: "Vitamin D 1000mg",
    category: "Supplements",
    manufacturer: "Lanka Pharma Traders",
    reorderLevel: 200,
    sellingPrice: 5.0,
    prescriptionRequired: "No",
    description: "Vitamin D supplement.",
    active: true,
  },
  {
    id: 8,
    code: "MED-008",
    name: "Omega 3 fish oil 1000mg",
    category: "Supplements",
    manufacturer: "Lanka Pharma Traders",
    reorderLevel: 350,
    sellingPrice: 5.0,
    prescriptionRequired: "No",
    description: "Omega 3 fish oil capsules.",
    active: true,
  },
  {
    id: 9,
    code: "MED-009",
    name: "Loratadine 10mg",
    category: "Antihistamines",
    manufacturer: "Ceylon MedSupply",
    reorderLevel: 120,
    sellingPrice: 8.0,
    prescriptionRequired: "No",
    description: "Loratadine 10mg tablets.",
    active: true,
  },
  {
    id: 10,
    code: "MED-010",
    name: "Metformin 500mg",
    category: "Diabetes",
    manufacturer: "Lanka Health Labs",
    reorderLevel: 250,
    sellingPrice: 6.0,
    prescriptionRequired: "Yes",
    description: "Metformin 500mg tablets.",
    active: true,
  },
];

// --------------------------------------------------
// Empty form
// --------------------------------------------------

const emptyForm = {
  name: "",
  code: "",
  category: "",
  manufacturer: "",
  reorderLevel: "",
  sellingPrice: "",
  prescriptionRequired: "Yes",
  description: "",
  active: true,
};

// --------------------------------------------------
// Main component
// --------------------------------------------------

export default function PharmacyMedicines() {
  const navigate = useNavigate();

  const [medicines, setMedicines] = useState(initialMedicines);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  const [formOpen, setFormOpen] = useState(false);
  const [editingMedicine, setEditingMedicine] = useState(null);
  const [formData, setFormData] = useState(emptyForm);
  const [formErrors, setFormErrors] = useState({});

  const [viewMedicine, setViewMedicine] = useState(null);
  const [deleteMedicine, setDeleteMedicine] = useState(null);

  // ------------------------------------------------
  // Categories
  // ------------------------------------------------

  const categories = useMemo(
    () => [...new Set(medicines.map((medicine) => medicine.category))].sort(),
    [medicines]
  );

  const categoryOptions = [
    { value: "", label: "All Categories" },
    ...categories.map((category) => ({
      value: category,
      label: category,
    })),
  ];

  const statusOptions = [
    { value: "", label: "All Statuses" },
    { value: "active", label: "Active" },
    { value: "inactive", label: "Inactive" },
  ];

  const formCategoryOptions = [
    { value: "", label: "Select category" },
    ...categories.map((category) => ({
      value: category,
      label: category,
    })),
  ];

  // ------------------------------------------------
  // Statistics
  // ------------------------------------------------

  const totalMedicines = medicines.length;
  const activeMedicines = medicines.filter((item) => item.active).length;
  const inactiveMedicines = totalMedicines - activeMedicines;
  const totalCategories = categories.length;

  // ------------------------------------------------
  // Search and filters
  // ------------------------------------------------

  const filteredMedicines = useMemo(() => {
    return medicines.filter((medicine) => {
      const searchValue = search.toLowerCase().trim();

      const matchesSearch =
        medicine.name.toLowerCase().includes(searchValue) ||
        medicine.code.toLowerCase().includes(searchValue) ||
        medicine.category.toLowerCase().includes(searchValue);

      const matchesCategory =
        !categoryFilter || medicine.category === categoryFilter;

      const matchesStatus =
        !statusFilter ||
        (statusFilter === "active" && medicine.active) ||
        (statusFilter === "inactive" && !medicine.active);

      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [medicines, search, categoryFilter, statusFilter]);

  // ------------------------------------------------
  // Pagination
  // ------------------------------------------------

  const totalPages = Math.ceil(filteredMedicines.length / itemsPerPage);

  const paginatedMedicines = filteredMedicines.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  function handleSearch(value) {
    setSearch(value);
    setCurrentPage(1);
  }

  function handleCategoryFilter(value) {
    setCategoryFilter(value);
    setCurrentPage(1);
  }

  function handleStatusFilter(value) {
    setStatusFilter(value);
    setCurrentPage(1);
  }

  // ------------------------------------------------
  // Form handlers
  // ------------------------------------------------

  function openAddModal() {
    setEditingMedicine(null);
    setFormData(emptyForm);
    setFormErrors({});
    setFormOpen(true);
  }

  function openEditModal(medicine) {
    setEditingMedicine(medicine);

    setFormData({
      name: medicine.name,
      code: medicine.code,
      category: medicine.category,
      manufacturer: medicine.manufacturer,
      reorderLevel: String(medicine.reorderLevel),
      sellingPrice: String(medicine.sellingPrice),
      prescriptionRequired: medicine.prescriptionRequired,
      description: medicine.description,
      active: medicine.active,
    });

    setFormErrors({});
    setFormOpen(true);
    setViewMedicine(null);
  }

  function closeFormModal() {
    setFormOpen(false);
    setEditingMedicine(null);
    setFormData(emptyForm);
    setFormErrors({});
  }

  function updateForm(field, value) {
    setFormData((previous) => ({
      ...previous,
      [field]: value,
    }));

    setFormErrors((previous) => ({
      ...previous,
      [field]: "",
    }));
  }

  function validateForm() {
    const errors = {};

    if (!formData.name.trim()) {
      errors.name = "Medicine name is required.";
    }

    if (!formData.code.trim()) {
      errors.code = "Medicine code is required.";
    }

    if (!formData.category) {
      errors.category = "Please select a category.";
    }

    if (!formData.manufacturer.trim()) {
      errors.manufacturer = "Manufacturer is required.";
    }

    if (
      formData.reorderLevel === "" ||
      Number(formData.reorderLevel) < 0 ||
      !Number.isInteger(Number(formData.reorderLevel))
    ) {
      errors.reorderLevel = "Enter a valid quantity.";
    }

    if (
      formData.sellingPrice === "" ||
      Number(formData.sellingPrice) <= 0
    ) {
      errors.sellingPrice = "Enter a valid selling price.";
    }

    if (!formData.description.trim()) {
      errors.description = "Medicine description is required.";
    }

    const duplicateCode = medicines.some(
      (medicine) =>
        medicine.code.toLowerCase() === formData.code.trim().toLowerCase() &&
        medicine.id !== editingMedicine?.id
    );

    if (duplicateCode) {
      errors.code = "This medicine code already exists.";
    }

    setFormErrors(errors);

    return Object.keys(errors).length === 0;
  }

  function handleSaveMedicine(event) {
    event.preventDefault();

    if (!validateForm()) return;

    const medicineData = {
      ...formData,
      name: formData.name.trim(),
      code: formData.code.trim().toUpperCase(),
      manufacturer: formData.manufacturer.trim(),
      reorderLevel: Number(formData.reorderLevel),
      sellingPrice: Number(formData.sellingPrice),
      description: formData.description.trim(),
    };

    if (editingMedicine) {
      setMedicines((previous) =>
        previous.map((medicine) =>
          medicine.id === editingMedicine.id
            ? { ...medicine, ...medicineData }
            : medicine
        )
      );
    } else {
      const newMedicine = {
        id: Date.now(),
        ...medicineData,
      };

      setMedicines((previous) => [newMedicine, ...previous]);
      setCurrentPage(1);
    }

    closeFormModal();
  }

  // ------------------------------------------------
  // View and delete handlers
  // ------------------------------------------------

  function openViewModal(medicine) {
    setViewMedicine(medicine);
  }

  function handleDelete() {
    if (!deleteMedicine) return;

    setMedicines((previous) =>
      previous.filter((medicine) => medicine.id !== deleteMedicine.id)
    );

    setDeleteMedicine(null);
    setViewMedicine(null);

    setCurrentPage((previous) => Math.min(previous, Math.max(1, totalPages)));
  }

  // ------------------------------------------------
  // Table columns
  // ------------------------------------------------

  const columns = [
    {
      key: "code",
      label: "Code",
      cellClassName: "font-medium text-body-text",
    },
    {
      key: "name",
      label: "Name",
      cellClassName: "font-medium text-body-text",
    },
    {
      key: "category",
      label: "Category",
    },
    {
      key: "manufacturer",
      label: "Manufacturer",
    },
    {
      key: "sellingPrice",
      label: "Selling Price (Rs)",
      render: (medicine) => medicine.sellingPrice.toFixed(2),
    },
    {
      key: "reorderLevel",
      label: "Reorder Level",
    },
    {
      key: "status",
      label: "Status",
      render: (medicine) => (
        <StatusBadge status={medicine.active ? "active" : "inactive"} />
      ),
    },
    {
      key: "actions",
      label: "Actions",
      align: "center",
      render: (medicine) => (
        <div className="flex items-center justify-center gap-2">
          <ActionButton
            action="view"
            label={`View ${medicine.name}`}
            onClick={() => openViewModal(medicine)}
          />

          <ActionButton
            action="edit"
            label={`Edit ${medicine.name}`}
            onClick={() => openEditModal(medicine)}
          />
        </div>
      ),
    },
  ];

  // ------------------------------------------------
  // Render
  // ------------------------------------------------

  return (
    <div className="min-w-0 space-y-6 pb-6">

      {/* Page heading */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-main-heading font-semibold text-body-text">
            Medicine List
          </h1>

          <p className="mt-1 text-body text-muted">
            Add and manage registered medicines, update medicine information
            and search the medicine catalogue.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="secondary"
            icon={<Layers />}
            onClick={() => navigate("/categories")}
          >
            View All Categories
          </Button>

          <Button icon={<Plus />} onClick={openAddModal}>
            Add Medicine
          </Button>
        </div>
      </div>

      {/* Statistics cards */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

        <StatCard
          title="Total"
          value={totalMedicines}
          description="In the catalogue"
          icon={<Pill />}
          iconClass="bg-primary-light text-primary"
        />

        <StatCard
          title="Active"
          value={activeMedicines}
          description="Available for sale"
          icon={<CheckCircle />}
          iconClass="bg-green-100 text-success"
        />

        <StatCard
          title="Inactive"
          value={inactiveMedicines}
          description="Hidden from sales"
          icon={<Ban />}
          iconClass="bg-red-100 text-danger"
        />

        <StatCard
          title="Medicine Categories"
          value={totalCategories}
          description="Registered categories"
          icon={<Layers />}
          iconClass="bg-amber-100 text-amber-700"
        />

      </div>

      {/* Medicine table container */}

      <div className="overflow-hidden rounded-[10px] border border-divider bg-white shadow-sm">

        {/* Search and filters */}

        <div className="flex flex-col gap-3 border-b border-divider p-5 sm:flex-row sm:items-center">
          <div className="w-full sm:w-[375px]">
            <SearchBar
              value={search}
              onChange={handleSearch}
              placeholder="Search by name, code or category..."
              label="Search medicines"
            />
          </div>

          <div className="w-full sm:w-[212px]">
            <Select
              value={categoryFilter}
              onChange={handleCategoryFilter}
              options={categoryOptions}
              aria-label="Filter by category"
            />
          </div>

          <div className="w-full sm:w-[212px]">
            <Select
              value={statusFilter}
              onChange={handleStatusFilter}
              options={statusOptions}
              aria-label="Filter by status"
            />
          </div>
        </div>

        {/* Table */}

        <Table
          columns={columns}
          data={paginatedMedicines}
          rowKey="id"
          emptyVariant={
            search || categoryFilter || statusFilter
              ? "no-results"
              : "no-data"
          }
          emptyTitle={
            search || categoryFilter || statusFilter
              ? "No matching medicines found"
              : "No medicines available"
          }
          emptyDescription="Try adjusting your search or filters."
          className="rounded-none border-0"
        />

        {/* Pagination */}

        {filteredMedicines.length > 0 && (
          <div className="p-5">
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={filteredMedicines.length}
              itemsPerPage={itemsPerPage}
              onPageChange={setCurrentPage}
            />
          </div>
        )}

      </div>

      {/* Add / Edit Medicine Modal */}

      <Modal
        isOpen={formOpen}
        onClose={closeFormModal}
        title={editingMedicine ? "Edit Medicine" : "Add New Medicine"}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={closeFormModal}>
              Cancel
            </Button>

            <Button type="submit" form="medicine-form">
              {editingMedicine ? "Save Changes" : "Add Medicine"}
            </Button>
          </>
        }
      >
        <form
          id="medicine-form"
          onSubmit={handleSaveMedicine}
          className="space-y-4"
        >

          {/* Medicine name */}

          <InputField
            label="Medicine Name"
            required
            value={formData.name}
            onChange={(value) => updateForm("name", value)}
            placeholder="Enter medicine name"
            error={formErrors.name}
          />

          {/* Code and category */}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

            <InputField
              label="Medicine Code"
              required
              value={formData.code}
              onChange={(value) => updateForm("code", value)}
              placeholder="Enter medicine code"
              error={formErrors.code}
            />

            <Select
              label="Category"
              required
              value={formData.category}
              onChange={(value) => updateForm("category", value)}
              options={formCategoryOptions}
              error={formErrors.category}
            />

          </div>

          {/* Manufacturer */}

          <InputField
            label="Manufacturer"
            required
            value={formData.manufacturer}
            onChange={(value) => updateForm("manufacturer", value)}
            placeholder="Manufacturer name"
            error={formErrors.manufacturer}
          />

          {/* Reorder level and selling price */}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

            <InputField
              label="Reorder Level"
              type="number"
              required
              min="0"
              value={formData.reorderLevel}
              onChange={(value) => updateForm("reorderLevel", value)}
              placeholder="Enter quantity"
              error={formErrors.reorderLevel}
            />

            <InputField
              label="Selling Price (Rs)"
              type="number"
              required
              min="0.01"
              step="0.01"
              value={formData.sellingPrice}
              onChange={(value) => updateForm("sellingPrice", value)}
              placeholder="00.00"
              error={formErrors.sellingPrice}
            />

          </div>

          {/* Prescription required */}

          <Select
            label="Prescription Required"
            value={formData.prescriptionRequired}
            onChange={(value) =>
              updateForm("prescriptionRequired", value)
            }
            options={[
              { value: "Yes", label: "Yes" },
              { value: "No", label: "No" },
            ]}
          />

          {/* Description */}

          <Textarea
            label="Description"
            required
            rows={4}
            resize="none"
            value={formData.description}
            onChange={(value) => updateForm("description", value)}
            placeholder="Enter medicine description"
            error={formErrors.description}
          />

          {/* Status */}

          <div className="space-y-2">
            <p className="text-[13px] font-medium text-body-text">
              Status
            </p>

            <Toggle
              checked={formData.active}
              onChange={(value) => updateForm("active", value)}
              label={formData.active ? "Active" : "Inactive"}
            />
          </div>

        </form>
      </Modal>

      {/* View Medicine Modal */}

      <Modal
        isOpen={Boolean(viewMedicine)}
        onClose={() => setViewMedicine(null)}
        title={viewMedicine?.name || "Medicine Details"}
        size="lg"
        footer={
          viewMedicine && (
            <>
              <Button
                variant="danger"
                icon={<Ban />}
                onClick={() => setDeleteMedicine(viewMedicine)}
              >
                Delete
              </Button>

              <Button
                variant="secondary"
                onClick={() => setViewMedicine(null)}
              >
                Close
              </Button>

              <Button
                icon={<Edit />}
                onClick={() => openEditModal(viewMedicine)}
              >
                Edit Medicine
              </Button>
            </>
          )
        }
      >
        {viewMedicine && (
          <div className="space-y-6">

            <p className="text-body text-muted">
              {viewMedicine.code}
            </p>

            <div className="grid grid-cols-1 gap-x-8 gap-y-6 sm:grid-cols-2">

              <DetailItem
                label="Medicine Name"
                value={viewMedicine.name}
              />

              <DetailItem
                label="Code"
                value={viewMedicine.code}
              />

              <DetailItem
                label="Category"
                value={viewMedicine.category}
              />

              <DetailItem
                label="Manufacturer"
                value={viewMedicine.manufacturer}
              />

              <DetailItem
                label="Selling Price"
                value={`Rs. ${viewMedicine.sellingPrice.toFixed(2)}`}
              />

              <DetailItem
                label="Reorder Level"
                value={viewMedicine.reorderLevel}
              />

              <div>
                <p className="mb-2 text-label text-muted">
                  Prescription
                </p>

                <StatusBadge
                  status={
                    viewMedicine.prescriptionRequired === "Yes"
                      ? "warning"
                      : "neutral"
                  }
                  label={
                    viewMedicine.prescriptionRequired === "Yes"
                      ? "Required"
                      : "Not Required"
                  }
                />
              </div>

              <div>
                <p className="mb-2 text-label text-muted">
                  Status
                </p>

                <StatusBadge
                  status={viewMedicine.active ? "active" : "inactive"}
                />
              </div>

            </div>

            <div>
              <p className="mb-2 text-label text-muted">
                Description
              </p>

              <p className="text-body leading-6 text-body-text">
                {viewMedicine.description || "No description available."}
              </p>
            </div>

          </div>
        )}
      </Modal>

      {/* Delete Confirmation */}

      <ConfirmationDialog
        isOpen={Boolean(deleteMedicine)}
        onClose={() => setDeleteMedicine(null)}
        onConfirm={handleDelete}
        title="Delete Medicine?"
        message={`Are you sure you want to delete ${deleteMedicine?.name || "this medicine"}? This action cannot be undone.`}
        confirmText="Delete"
        cancelText="Cancel"
      />

    </div>
  );
}

// --------------------------------------------------
// Statistics card
// --------------------------------------------------

function StatCard({
  title,
  value,
  description,
  icon,
  iconClass,
}) {
  return (
    <div className="rounded-[10px] border border-divider bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">

        <p className="text-body font-medium text-body-text">
          {title}
        </p>

        <div className={`flex size-10 items-center justify-center rounded-[6px] ${iconClass}`}>
          {icon}
        </div>

      </div>

      <p className="mt-2 text-2xl font-semibold text-black">
        {value}
      </p>

      <p className="mt-3 text-body text-muted">
        {description}
      </p>
    </div>
  );
}

// --------------------------------------------------
// Medicine detail item
// --------------------------------------------------

function DetailItem({ label, value }) {
  return (
    <div>
      <p className="mb-1 text-label text-muted">
        {label}
      </p>

      <p className="text-body font-medium text-body-text">
        {value}
      </p>
    </div>
  );
}
