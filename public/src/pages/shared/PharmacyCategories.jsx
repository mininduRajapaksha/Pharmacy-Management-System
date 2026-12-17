import { useMemo, useState } from "react";
import {
  Plus,
  Tags,
  FolderCheck,
  FolderX,
  FolderOpen,
  Ban,
  Edit,
} from "lucide-react";

import Button from "../../components/common/Button";
import InputField from "../../components/common/InputField";
import Textarea from "../../components/common/Textarea";
import Toggle from "../../components/common/Toggle";
import StatusBadge from "../../components/common/StatusBadge";
import SearchBar from "../../components/common/SearchBar";
import Select from "../../components/common/Select";
import Table from "../../components/common/Table";
import Pagination from "../../components/common/Pagination";
import ActionButton from "../../components/common/ActionButton";
import {
  Modal,
  ConfirmationDialog,
} from "../../components/common/Overlays";

// Temporary mock data.
const initialCategories = [
  {
    id: "CAT-001",
    name: "Analgesics",
    description: "Pain relief and fever reducers.",
    status: "Active",
    medicineCount: 26,
    activeMedicineCount: 26,
  },
  {
    id: "CAT-002",
    name: "Antibiotics",
    description: "Medicines used to treat bacterial infections.",
    status: "Active",
    medicineCount: 18,
    activeMedicineCount: 18,
  },
  {
    id: "CAT-003",
    name: "Antihistamines",
    description: "Medicines used to relieve allergy symptoms.",
    status: "Active",
    medicineCount: 12,
    activeMedicineCount: 10,
  },
  {
    id: "CAT-004",
    name: "Antacids",
    description: "Medicines used to neutralize stomach acid.",
    status: "Inactive",
    medicineCount: 8,
    activeMedicineCount: 0,
  },
  {
    id: "CAT-005",
    name: "Vitamins",
    description: "Vitamin and mineral supplements.",
    status: "Active",
    medicineCount: 15,
    activeMedicineCount: 15,
  },
  {
    id: "CAT-006",
    name: "Cough and Cold",
    description: "Medicines for cough, cold, and related symptoms.",
    status: "Active",
    medicineCount: 0,
    activeMedicineCount: 0,
  },
  {
    id: "CAT-007",
    name: "Dermatology",
    description: "Medicines for skin conditions.",
    status: "Inactive",
    medicineCount: 4,
    activeMedicineCount: 0,
  },
  {
    id: "CAT-008",
    name: "Eye Care",
    description: "Medicines and products for eye care.",
    status: "Active",
    medicineCount: 0,
    activeMedicineCount: 0,
  },
  {
    id: "CAT-009",
    name: "Cardiovascular",
    description: "Medicines related to heart and blood circulation.",
    status: "Active",
    medicineCount: 21,
    activeMedicineCount: 21,
  },
  {
    id: "CAT-010",
    name: "Diabetes Care",
    description: "Medicines used to manage diabetes.",
    status: "Active",
    medicineCount: 14,
    activeMedicineCount: 14,
  },
];

const ITEMS_PER_PAGE = 7;

const emptyForm = {
  name: "",
  description: "",
  status: true,
};

function PharmacyCategories() {
  const [categories, setCategories] = useState(initialCategories);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [formData, setFormData] = useState(emptyForm);
  const [formError, setFormError] = useState("");

  const [viewCategory, setViewCategory] = useState(null);
  const [deleteCategory, setDeleteCategory] = useState(null);

  // Summary card values
  const totalCategories = categories.length;

  const activeCategories = categories.filter(
    (category) => category.status === "Active"
  ).length;

  const inactiveCategories = categories.filter(
    (category) => category.status === "Inactive"
  ).length;

  const categoriesWithoutMedicines = categories.filter(
    (category) => category.activeMedicineCount === 0
  ).length;

  // Search and status filtering
  const filteredCategories = useMemo(() => {
    return categories.filter((category) => {
      const searchValue = search.toLowerCase().trim();

      const matchesSearch =
        category.name.toLowerCase().includes(searchValue) ||
        category.id.toLowerCase().includes(searchValue);

      const matchesStatus =
        statusFilter === "all" ||
        category.status.toLowerCase() === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [categories, search, statusFilter]);

  // Pagination
  const totalPages = Math.max(
    1,
    Math.ceil(filteredCategories.length / ITEMS_PER_PAGE)
  );

  const paginatedCategories = filteredCategories.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  function handleSearch(value) {
    setSearch(value);
    setCurrentPage(1);
  }

  function handleStatusFilter(value) {
    setStatusFilter(value);
    setCurrentPage(1);
  }

  // Open Add Category modal
  function openAddModal() {
    setEditingCategory(null);
    setFormData(emptyForm);
    setFormError("");
    setFormOpen(true);
  }

  // Open Edit Category modal
  function openEditModal(category) {
    setEditingCategory(category);

    setFormData({
      name: category.name,
      description: category.description,
      status: category.status === "Active",
    });

    setFormError("");
    setFormOpen(true);
  }

  function closeFormModal() {
    setFormOpen(false);
    setEditingCategory(null);
    setFormData(emptyForm);
    setFormError("");
  }

  // Add or update category
  function handleSubmit(event) {
    event.preventDefault();

    const categoryName = formData.name.trim();

    if (!categoryName) {
      setFormError("Category name is required.");
      return;
    }

    const duplicateName = categories.some(
      (category) =>
        category.name.toLowerCase() === categoryName.toLowerCase() &&
        category.id !== editingCategory?.id
    );

    if (duplicateName) {
      setFormError("A category with this name already exists.");
      return;
    }

    if (editingCategory) {
      setCategories((previousCategories) =>
        previousCategories.map((category) =>
          category.id === editingCategory.id
            ? {
                ...category,
                name: categoryName,
                description: formData.description.trim(),
                status: formData.status ? "Active" : "Inactive",
              }
            : category
        )
      );
    } else {
      const nextNumber =
        categories.reduce((maximum, category) => {
          const number = Number(category.id.replace("CAT-", ""));
          return Math.max(maximum, number);
        }, 0) + 1;

      const newCategory = {
        id: `CAT-${String(nextNumber).padStart(3, "0")}`,
        name: categoryName,
        description: formData.description.trim(),
        status: formData.status ? "Active" : "Inactive",
        medicineCount: 0,
        activeMedicineCount: 0,
      };

      setCategories((previousCategories) => [
        newCategory,
        ...previousCategories,
      ]);

      setCurrentPage(1);
    }

    closeFormModal();
  }

  // View category details
  function openViewModal(category) {
    setViewCategory(category);
  }

  // Delete category
  function handleDelete() {
    if (!deleteCategory) return;

    if (deleteCategory.activeMedicineCount > 0) {
      setDeleteCategory(null);
      return;
    }

    setCategories((previousCategories) =>
      previousCategories.filter(
        (category) => category.id !== deleteCategory.id
      )
    );

    setDeleteCategory(null);
    setViewCategory(null);
  }

  // Table columns
  const columns = [
    {
      key: "id",
      label: "Category ID",
      cellClassName: "font-medium text-body-text",
    },
    {
      key: "name",
      label: "Category Name",
      cellClassName: "font-medium text-body-text",
    },
    {
      key: "description",
      label: "Description",
      cellClassName: "max-w-[240px] text-muted",
      render: (category) => (
        <span className="block max-w-[240px] truncate">
          {category.description || "—"}
        </span>
      ),
    },
    {
      key: "medicineCount",
      label: "Medicine Count",
      align: "left",
      render: (category) => category.medicineCount,
    },
    {
      key: "status",
      label: "Status",
      render: (category) => (
        <StatusBadge
          status={category.status === "Active" ? "active" : "inactive"}
        >
          {category.status}
        </StatusBadge>
      ),
    },
    {
      key: "actions",
      label: "Actions",
      align: "center",
      render: (category) => (
        <div className="flex items-center justify-center gap-1">
          <ActionButton
            action="view"
            label="View category"
            onClick={() => openViewModal(category)}
          />
          <ActionButton
            action="edit"
            label="Edit category"
            onClick={() => openEditModal(category)}
          />
        </div>
      ),
    },
  ];

  return (
    <div className="min-w-0 space-y-6">
      {/* Page heading */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-main-heading font-semibold text-body-text">
            Medicine Categories
          </h1>

          <p className="mt-1 text-body text-muted">
            Manage and organize medicine categories
          </p>
        </div>

        <Button
          variant="primary"
          icon={<Plus size={17} />}
          onClick={openAddModal}
        >
          Add Category
        </Button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          title="Total Categories"
          value={totalCategories}
          description="All categories"
          icon={<Tags size={19} />}
          iconClass="bg-primary-light text-primary"
        />

        <SummaryCard
          title="Active"
          value={activeCategories}
          description="Available for medicines"
          icon={<FolderCheck size={19} />}
          iconClass="bg-app-background text-success"
        />

        <SummaryCard
          title="Inactive"
          value={inactiveCategories}
          description="Hidden from new medicines"
          icon={<FolderX size={19} />}
          iconClass="bg-danger-light text-danger"
        />

        <SummaryCard
          title="Without Medicines"
          value={categoriesWithoutMedicines}
          description="No active medicines"
          icon={<FolderOpen size={19} />}
          iconClass="bg-app-background text-warning"
        />
      </div>

      {/* Category table */}
      <div className="overflow-hidden rounded-[10px] border border-divider bg-white shadow-sm">
        {/* Search and filter */}
        <div className="flex flex-wrap items-center gap-4 border-b border-divider p-5">
          <div className="w-full sm:w-[375px]">
            <SearchBar
              value={search}
              onChange={handleSearch}
              placeholder="Search by name or ID..."
              label="Search categories"
            />
          </div>

          <div className="w-full sm:w-[212px]">
            <Select
              value={statusFilter}
              onChange={handleStatusFilter}
              aria-label="Filter categories by status"
              options={[
                { value: "all", label: "All Statuses" },
                { value: "active", label: "Active" },
                { value: "inactive", label: "Inactive" },
              ]}
            />
          </div>
        </div>

        {/* Table */}
        <Table
          columns={columns}
          data={paginatedCategories}
          rowKey="id"
          emptyVariant={
            search || statusFilter !== "all" ? "no-results" : "no-data"
          }
          emptyTitle={
            search || statusFilter !== "all"
              ? "No matching categories found"
              : "No categories available"
          }
          emptyDescription="Try adjusting your search or filters."
          className="rounded-none border-0"
        />

        {/* Pagination */}
        {filteredCategories.length > 0 && (
          <div className="p-5">
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
              totalItems={filteredCategories.length}
              itemsPerPage={ITEMS_PER_PAGE}
            />
          </div>
        )}
      </div>

      {/* Add / Edit Category modal */}
      <Modal
        isOpen={formOpen}
        onClose={closeFormModal}
        title={editingCategory ? "Edit Category" : "Add Category"}
        size="md"
        footer={
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={closeFormModal}>
              Cancel
            </Button>

            <Button
              variant="primary"
              type="submit"
              form="category-form"
            >
              {editingCategory ? "Save Changes" : "Add Category"}
            </Button>
          </div>
        }
      >
        <form
          id="category-form"
          onSubmit={handleSubmit}
          className="space-y-5"
        >
          <InputField
            id="category-name"
            label="Category Name"
            placeholder="Enter category name"
            value={formData.name}
            onChange={(value) => {
              setFormData((previous) => ({
                ...previous,
                name: value,
              }));
              setFormError("");
            }}
            required
            error={formError}
          />

          <Textarea
            id="category-description"
            label="Description"
            placeholder="Enter short description"
            value={formData.description}
            onChange={(value) =>
              setFormData((previous) => ({
                ...previous,
                description: value,
              }))
            }
            rows={3}
          />

          <div className="space-y-2">
            <p className="text-label font-medium text-body-text">
              Status
            </p>

            <div className="flex items-center gap-3">
              <Toggle
                checked={formData.status}
                onChange={(checked) =>
                  setFormData((previous) => ({
                    ...previous,
                    status: checked,
                  }))
                }
                aria-label="Category active status"
              />

              <span
                className={`text-body font-medium ${
                  formData.status ? "text-success" : "text-muted"
                }`}
              >
                {formData.status ? "Active" : "Inactive"}
              </span>
            </div>
          </div>
        </form>
      </Modal>

      {/* View Category modal */}
      <Modal
        isOpen={Boolean(viewCategory)}
        onClose={() => setViewCategory(null)}
        title="Category Details"
        size="md"
        footer={
          <div className="flex flex-wrap justify-between gap-3">
            <Button
              variant="danger"
              icon={<Ban />}
              disabled={viewCategory?.activeMedicineCount > 0}
              onClick={() => setDeleteCategory(viewCategory)}
            >
              Delete Category
            </Button>

            <div className="flex gap-2">
              <Button
                variant="secondary"
                onClick={() => setViewCategory(null)}
              >
                Close
              </Button>

              <Button
                variant="primary"
                icon={<Edit />}
                onClick={() => {
                  const category = viewCategory;
                  setViewCategory(null);
                  openEditModal(category);
                }}
              >
                Edit Category
              </Button>
            </div>
          </div>
        }
      >
        {viewCategory && (
          <div className="space-y-6">
            <div>
              <h3 className="text-page-title font-semibold text-body-text">
                {viewCategory.name}
              </h3>

              <p className="mt-1 text-label text-muted">
                {viewCategory.id}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-5">
              <DetailItem
                label="Category Name"
                value={viewCategory.name}
              />

              <DetailItem
                label="Category ID"
                value={viewCategory.id}
              />

              <DetailItem
                label="Medicine Count"
                value={viewCategory.medicineCount}
              />

              <div>
                <p className="mb-2 text-label text-muted">Status</p>

                <StatusBadge
                  status={
                    viewCategory.status === "Active"
                      ? "active"
                      : "inactive"
                  }
                >
                  {viewCategory.status}
                </StatusBadge>
              </div>
            </div>

            <div>
              <p className="mb-2 text-label text-muted">
                Description
              </p>

              <p className="text-body leading-6 text-body-text">
                {viewCategory.description || "No description provided."}
              </p>
            </div>

            {viewCategory.activeMedicineCount > 0 && (
              <div className="rounded-lg border border-warning bg-app-background p-3">
                <p className="text-body text-warning">
                  This category is linked to{" "}
                  <strong>{viewCategory.activeMedicineCount}</strong>{" "}
                  active medicine(s), so it cannot be deleted.
                </p>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Delete confirmation */}
      <ConfirmationDialog
        isOpen={Boolean(deleteCategory)}
        onClose={() => setDeleteCategory(null)}
        onConfirm={handleDelete}
        title="Delete Category"
        message={
          deleteCategory
            ? `Are you sure you want to delete "${deleteCategory.name}"? This action cannot be undone.`
            : "Are you sure you want to delete this category?"
        }
        confirmText="Delete"
        cancelText="Cancel"
        variant="danger"
      />
    </div>
  );
}

// Summary card component
function SummaryCard({
  title,
  value,
  description,
  icon,
  iconClass,
}) {
  return (
    <div className="rounded-xl border border-divider bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <p className="text-body font-medium text-body-text">
          {title}
        </p>

        <div className={`rounded-md p-2 ${iconClass}`}>
          {icon}
        </div>
      </div>

      <p className="mt-3 text-main-heading font-semibold text-body-text">
        {value}
      </p>

      <p className="mt-3 text-body text-muted">
        {description}
      </p>
    </div>
  );
}

// Detail item component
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

export default PharmacyCategories;
