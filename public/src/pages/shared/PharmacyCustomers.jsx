import { useMemo, useState } from "react";
import {
  Plus,
  Users,
  UserCheck,
  UserX,
  UserPlus,
  Power,
} from "lucide-react";

import { useOdithaPharmacy } from "../../hooks/useOdithaPharmacy";
import StatCard from "../../components/project-specific/StatCard";
import Button from "../../components/common/Button";
import ActionButton from "../../components/common/ActionButton";
import SearchBar from "../../components/common/SearchBar";
import Select from "../../components/common/Select";
import StatusBadge from "../../components/common/StatusBadge";
import Table from "../../components/common/Table";
import Pagination from "../../components/common/Pagination";
import Feedback from "../../components/common/Feedback";
import { ConfirmationDialog } from "../../components/common/Overlays";

import CustomerFormModal from "../../features/customers/CustomerFormModal";
import CustomerProfileModal from "../../features/customers/CustomerProfileModal";

function formatDisplayDate(isoDate) {
  if (!isoDate) return "—";
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function PharmacyCustomers() {
  const {
    customers,
    prescriptions,
    addCustomer,
    updateCustomer,
    toggleCustomerStatus,
  } = useOdithaPharmacy();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All Statuses");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [viewingCustomerId, setViewingCustomerId] = useState(null);
  const [togglingCustomer, setTogglingCustomer] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const viewingCustomer = useMemo(
    () => customers.find((item) => item.id === viewingCustomerId) || null,
    [customers, viewingCustomerId]
  );

  // Statistics
  const activeCount = useMemo(
    () => customers.filter((customer) => customer.status === "Active").length,
    [customers]
  );
  const inactiveCount = customers.length - activeCount;

  const newThisMonthCount = useMemo(() => {
    const now = new Date();
    const currentMonthPrefix = `${now.getFullYear()}-${String(
      now.getMonth() + 1
    ).padStart(2, "0")}`;
    return customers.filter((customer) =>
      (customer.registeredDate || "").startsWith(currentMonthPrefix)
    ).length;
  }, [customers]);

  // Filter by name, contact number, email, or customer ID
  const filteredCustomers = useMemo(() => {
    const query = search.trim().toLowerCase();

    return customers.filter((customer) => {
      const matchesSearch =
        !query ||
        customer.id.toLowerCase().includes(query) ||
        customer.name.toLowerCase().includes(query) ||
        customer.contactNumber.toLowerCase().includes(query) ||
        (customer.email || "").toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "All Statuses" || customer.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [customers, search, statusFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredCustomers.length / itemsPerPage)
  );
  const safePage = Math.min(currentPage, totalPages);
  const paginatedCustomers = filteredCustomers.slice(
    (safePage - 1) * itemsPerPage,
    safePage * itemsPerPage
  );

  const openAddModal = () => {
    setEditingCustomer(null);
    setIsFormOpen(true);
  };

  const openEditModal = (customer) => {
    setEditingCustomer(customer);
    setIsFormOpen(true);
  };

  const handleSaveCustomer = (formData) => {
    if (editingCustomer) {
      updateCustomer(editingCustomer.id, formData);
      setFeedback({
        type: "success",
        title: "Customer updated",
        message: `${formData.name.trim()} (${editingCustomer.id}) details have been updated.`,
      });
    } else {
      const created = addCustomer(formData);
      setCurrentPage(1);
      setFeedback({
        type: "success",
        title: "Customer registered",
        message: `${created.name} (${created.id}) has been added to customer records.`,
      });
    }
    setIsFormOpen(false);
    setEditingCustomer(null);
  };

  const confirmToggleStatus = () => {
    if (!togglingCustomer) return;
    const nextStatus =
      togglingCustomer.status === "Active" ? "Inactive" : "Active";
    toggleCustomerStatus(togglingCustomer.id);
    setFeedback({
      type: nextStatus === "Active" ? "success" : "warning",
      title: `Customer ${
        nextStatus === "Active" ? "activated" : "deactivated"
      }`,
      message: `${togglingCustomer.name} (${togglingCustomer.id}) is now ${nextStatus}.`,
    });
    setTogglingCustomer(null);
  };

  const columns = [
    {
      key: "id",
      label: "Customer ID",
      cellClassName: "font-medium text-body-text",
    },
    {
      key: "name",
      label: "Customer Name",
      render: (customer) => (
        <div className="flex items-center gap-2.5">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-light text-[12px] font-semibold text-primary">
            {customer.name
              .split(" ")
              .map((part) => part[0])
              .join("")
              .slice(0, 2)
              .toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="font-medium text-body-text">{customer.name}</p>
            {customer.notes && (
              <p className="max-w-[210px] truncate text-[12px] text-muted">
                {customer.notes}
              </p>
            )}
          </div>
        </div>
      ),
    },
    {
      key: "contactNumber",
      label: "Contact Number",
    },
    {
      key: "email",
      label: "Email Address",
      render: (customer) => customer.email || "—",
    },
    {
      key: "registeredDate",
      label: "Registered Date",
      render: (customer) => formatDisplayDate(customer.registeredDate),
    },
    {
      key: "status",
      label: "Status",
      render: (customer) => (
        <StatusBadge status={customer.status.toLowerCase()} />
      ),
    },
    {
      key: "actions",
      label: "Actions",
      align: "center",
      render: (customer) => {
        const isActive = customer.status === "Active";
        return (
          <div className="flex items-center justify-center gap-2">
            <ActionButton
              action="view"
              label={`View profile of ${customer.name}`}
              onClick={() => setViewingCustomerId(customer.id)}
            />
            <ActionButton
              action="edit"
              label={`Edit ${customer.name}`}
              onClick={() => openEditModal(customer)}
            />
            <button
              type="button"
              onClick={() => setTogglingCustomer(customer)}
              aria-label={
                isActive
                  ? `Deactivate ${customer.name}`
                  : `Activate ${customer.name}`
              }
              title={isActive ? "Deactivate customer" : "Activate customer"}
              className={`inline-flex size-[36px] shrink-0 items-center justify-center rounded-[6px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                isActive
                  ? "bg-danger-light text-danger hover:bg-danger-hover-light"
                  : "bg-green-50 text-success hover:bg-green-100"
              }`}
            >
              <Power className="size-4" strokeWidth={1.9} aria-hidden="true" />
            </button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-main-heading font-semibold text-body-text">
            Customer Management
          </h1>
          <p className="mt-1 text-body text-muted">
            Manage customer information, profiles, and purchase history
          </p>
        </div>

        <Button icon={<Plus />} onClick={openAddModal}>
          Add Customer
        </Button>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <Feedback
          type={feedback.type}
          title={feedback.title}
          message={feedback.message}
          onClose={() => setFeedback(null)}
        />
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Customers"
          value={customers.length}
          description="All registered customers"
          icon={Users}
          color="blue"
        />
        <StatCard
          title="Active Customers"
          value={activeCount}
          description="Enabled for purchases"
          icon={UserCheck}
          color="green"
        />
        <StatCard
          title="Inactive Customers"
          value={inactiveCount}
          description="Deactivated accounts"
          icon={UserX}
          color="red"
        />
        <StatCard
          title="New Customers (This Month)"
          value={newThisMonthCount}
          description="Registered this month"
          icon={UserPlus}
          color="yellow"
        />
      </div>

      {/* Search & Filter Toolbar */}
      <div className="rounded-[10px] border border-divider bg-white p-5">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
            <SearchBar
              value={search}
              onChange={(value) => {
                setSearch(value);
                setCurrentPage(1);
              }}
              placeholder="Search by customer name, contact number, or ID..."
              label="Search customers"
              className="sm:max-w-md"
            />

            <Select
              value={statusFilter}
              onChange={(value) => {
                setStatusFilter(value);
                setCurrentPage(1);
              }}
              options={["All Statuses", "Active", "Inactive"]}
              aria-label="Filter by customer status"
              className="sm:w-44"
            />
          </div>

          <Button icon={<Plus />} onClick={openAddModal}>
            Add Customer
          </Button>
        </div>

        {/* Customer Table */}
        <Table
          columns={columns}
          data={paginatedCustomers}
          rowKey="id"
          emptyVariant={search || statusFilter !== "All Statuses" ? "no-results" : "no-data"}
          emptyTitle={
            search || statusFilter !== "All Statuses"
              ? "No matching customers found"
              : "No customers registered yet"
          }
          emptyDescription={
            search || statusFilter !== "All Statuses"
              ? "Try adjusting your search query or status filter."
              : "Register your first customer to track prescriptions and purchase history."
          }
          emptyAction={
            search || statusFilter !== "All Statuses" ? (
              <Button
                variant="secondary"
                onClick={() => {
                  setSearch("");
                  setStatusFilter("All Statuses");
                }}
              >
                Clear Filters
              </Button>
            ) : (
              <Button icon={<Plus />} onClick={openAddModal}>
                Add Customer
              </Button>
            )
          }
        />

        {filteredCustomers.length > 0 && (
          <Pagination
            currentPage={safePage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            totalItems={filteredCustomers.length}
            itemsPerPage={itemsPerPage}
            className="mt-4"
          />
        )}
      </div>

      {/* Add / Edit Customer Modal */}
      {isFormOpen && (
        <CustomerFormModal
          key={editingCustomer?.id || "new-customer"}
          isOpen={isFormOpen}
          onClose={() => {
            setIsFormOpen(false);
            setEditingCustomer(null);
          }}
          onSubmit={handleSaveCustomer}
          editingCustomer={editingCustomer}
          existingCustomers={customers}
        />
      )}

      {/* Customer Profile & Purchase History Modal */}
      <CustomerProfileModal
        customer={viewingCustomer}
        prescriptions={prescriptions}
        onClose={() => setViewingCustomerId(null)}
        onEdit={openEditModal}
        onRequestToggleStatus={(customer) => setTogglingCustomer(customer)}
      />

      {/* Activate / Deactivate Confirmation */}
      <ConfirmationDialog
        isOpen={Boolean(togglingCustomer)}
        onClose={() => setTogglingCustomer(null)}
        onConfirm={confirmToggleStatus}
        variant={togglingCustomer?.status === "Active" ? "danger" : "success"}
        title={
          togglingCustomer?.status === "Active"
            ? "Deactivate Customer Account"
            : "Activate Customer Account"
        }
        message={
          togglingCustomer?.status === "Active"
            ? `Are you sure you want to deactivate ${togglingCustomer?.name} (${togglingCustomer?.id})? They will be marked inactive for new counter sales.`
            : `Activate ${togglingCustomer?.name} (${togglingCustomer?.id}) so they can place purchases and link prescriptions?`
        }
        confirmText={
          togglingCustomer?.status === "Active" ? "Deactivate" : "Activate"
        }
      />
    </div>
  );
}
