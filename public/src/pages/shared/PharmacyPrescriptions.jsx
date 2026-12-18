import { useMemo, useState } from "react";
import {
  Plus,
  FileText,
  Clock,
  CheckCircle2,
  XCircle,
  ShieldCheck,
  Paperclip,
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

import PrescriptionFormModal from "../../features/prescriptions/PrescriptionFormModal";
import PrescriptionVerificationModal from "../../features/prescriptions/PrescriptionVerificationModal";

function getBadgeStatus(status) {
  switch (status) {
    case "Verified":
      return "approved";
    case "Rejected":
      return "rejected";
    default:
      return "pending";
  }
}

export default function PharmacyPrescriptions({ initialTab = "management" }) {
  const {
    customers,
    prescriptions,
    addPrescription,
    updatePrescription,
    verifyPrescription,
  } = useOdithaPharmacy();

  const [activeTab, setActiveTab] = useState(initialTab);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All Statuses");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingPrescription, setEditingPrescription] = useState(null);
  const [reviewingPrescriptionId, setReviewingPrescriptionId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const reviewingPrescription = useMemo(
    () =>
      prescriptions.find((item) => item.id === reviewingPrescriptionId) || null,
    [prescriptions, reviewingPrescriptionId]
  );

  const reviewingCustomer = useMemo(
    () =>
      customers.find(
        (item) => item.id === reviewingPrescription?.customerId
      ) || null,
    [customers, reviewingPrescription]
  );

  // Statistics
  const pendingCount = useMemo(
    () => prescriptions.filter((rx) => rx.status === "Pending").length,
    [prescriptions]
  );
  const verifiedCount = useMemo(
    () => prescriptions.filter((rx) => rx.status === "Verified").length,
    [prescriptions]
  );
  const rejectedCount = useMemo(
    () => prescriptions.filter((rx) => rx.status === "Rejected").length,
    [prescriptions]
  );

  // Filter prescriptions by reference number, customer name/contact, or doctor
  const filteredPrescriptions = useMemo(() => {
    const query = search.trim().toLowerCase();

    return prescriptions.filter((rx) => {
      if (activeTab === "verification" && rx.status !== "Pending") {
        return false;
      }

      const matchesSearch =
        !query ||
        rx.referenceNumber.toLowerCase().includes(query) ||
        rx.customerName.toLowerCase().includes(query) ||
        (rx.customerContact || "").toLowerCase().includes(query) ||
        rx.prescribingDoctor.toLowerCase().includes(query);

      const matchesStatus =
        activeTab === "verification" ||
        statusFilter === "All Statuses" ||
        rx.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [prescriptions, activeTab, search, statusFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredPrescriptions.length / itemsPerPage)
  );
  const safePage = Math.min(currentPage, totalPages);
  const paginatedPrescriptions = filteredPrescriptions.slice(
    (safePage - 1) * itemsPerPage,
    safePage * itemsPerPage
  );

  const openCreateModal = () => {
    setEditingPrescription(null);
    setIsFormOpen(true);
  };

  const openEditModal = (rx) => {
    setEditingPrescription(rx);
    setIsFormOpen(true);
  };

  const handleSavePrescription = (payload) => {
    if (editingPrescription) {
      updatePrescription(editingPrescription.id, payload);
      setFeedback({
        type: "success",
        title: "Prescription updated",
        message: `${payload.referenceNumber.toUpperCase()} has been updated and queued for pharmacist verification.`,
      });
    } else {
      const created = addPrescription(payload);
      setCurrentPage(1);
      setFeedback({
        type: "success",
        title: "Prescription created",
        message: `${created.referenceNumber} for ${created.customerName} is saved and awaiting pharmacist review.`,
      });
    }

    setIsFormOpen(false);
    setEditingPrescription(null);
  };

  const handleVerifyDecision = (prescriptionId, decisionPayload) => {
    const target = prescriptions.find((rx) => rx.id === prescriptionId);
    verifyPrescription(prescriptionId, decisionPayload);
    setReviewingPrescriptionId(null);

    const approved = decisionPayload.decision === "approve";
    setFeedback({
      type: approved ? "success" : "warning",
      title: approved
        ? "Prescription verified for sale"
        : "Prescription rejected",
      message: `${target?.referenceNumber || "Prescription"} was ${
        approved ? "verified" : "rejected"
      } by ${decisionPayload.pharmacist}.`,
    });
  };

  const columns = [
    {
      key: "referenceNumber",
      label: "Reference No",
      render: (rx) => (
        <div>
          <p className="font-semibold text-body-text">{rx.referenceNumber}</p>
          <p className="text-[12px] text-muted">{rx.prescriptionDate}</p>
        </div>
      ),
    },
    {
      key: "customerName",
      label: "Customer",
      render: (rx) => (
        <div>
          <p className="font-medium text-body-text">{rx.customerName}</p>
          <p className="text-[12px] text-muted">
            {rx.customerId} • {rx.customerContact}
          </p>
        </div>
      ),
    },
    {
      key: "prescribingDoctor",
      label: "Prescribing Doctor",
    },
    {
      key: "items",
      label: "Medicines",
      render: (rx) => (
        <span className="text-[13px] font-medium text-body-text">
          {rx.items.length} {rx.items.length === 1 ? "item" : "items"}
        </span>
      ),
    },
    {
      key: "document",
      label: "Document",
      render: (rx) =>
        rx.document ? (
          <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-primary">
            <Paperclip size={13} aria-hidden="true" />
            Attached
          </span>
        ) : (
          <span className="text-[12px] text-muted">None</span>
        ),
    },
    {
      key: "status",
      label: "Verification Status",
      render: (rx) => (
        <div>
          <StatusBadge status={getBadgeStatus(rx.status)} label={rx.status} />
          {rx.verifiedBy && (
            <p className="mt-1 max-w-[180px] truncate text-[11px] text-muted">
              {rx.verifiedBy}
            </p>
          )}
        </div>
      ),
    },
    {
      key: "actions",
      label: "Actions",
      align: "center",
      render: (rx) => (
        <div className="flex items-center justify-center gap-2">
          <Button
            variant={rx.status === "Pending" ? "primary" : "secondary"}
            icon={<ShieldCheck />}
            onClick={() => setReviewingPrescriptionId(rx.id)}
            className="!h-[36px] !px-3 !text-[13px]"
          >
            {rx.status === "Pending" ? "Verify" : "Review"}
          </Button>

          {rx.status === "Pending" && (
            <ActionButton
              action="edit"
              label={`Edit ${rx.referenceNumber}`}
              onClick={() => openEditModal(rx)}
            />
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-main-heading font-semibold text-body-text">
            Prescription Management & Verification
          </h1>
          <p className="mt-1 text-body text-muted">
            Create prescriptions, upload clinical scans, and verify orders
            before POS dispensing
          </p>
        </div>

        <Button icon={<Plus />} onClick={openCreateModal}>
          New Prescription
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
          title="Total Prescriptions"
          value={prescriptions.length}
          description="Recorded prescriptions"
          icon={FileText}
          color="blue"
        />
        <StatCard
          title="Pending Verification"
          value={pendingCount}
          description="Awaiting pharmacist sign-off"
          icon={Clock}
          color="yellow"
        />
        <StatCard
          title="Verified for Sale"
          value={verifiedCount}
          description="Cleared for POS checkout"
          icon={CheckCircle2}
          color="green"
        />
        <StatCard
          title="Rejected"
          value={rejectedCount}
          description="Flagged during review"
          icon={XCircle}
          color="red"
        />
      </div>

      {/* Main Content Card with FE-10 / FE-11 View Tabs */}
      <div className="rounded-[10px] border border-divider bg-white p-5">
        {/* View Switcher */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-divider pb-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setActiveTab("management");
                setCurrentPage(1);
              }}
              className={`inline-flex h-[38px] items-center gap-2 rounded-[6px] px-4 text-[14px] font-medium transition-colors ${
                activeTab === "management"
                  ? "bg-primary text-white"
                  : "border border-divider bg-app-background text-body-text hover:bg-table-header"
              }`}
            >
              <FileText size={16} aria-hidden="true" />
              All Prescriptions
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab("verification");
                setCurrentPage(1);
              }}
              className={`inline-flex h-[38px] items-center gap-2 rounded-[6px] px-4 text-[14px] font-medium transition-colors ${
                activeTab === "verification"
                  ? "bg-primary text-white"
                  : "border border-divider bg-app-background text-body-text hover:bg-table-header"
              }`}
            >
              <ShieldCheck size={16} aria-hidden="true" />
              Pharmacist Verification Queue
              {pendingCount > 0 && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[12px] font-semibold ${
                    activeTab === "verification"
                      ? "bg-white text-primary"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {pendingCount}
                </span>
              )}
            </button>
          </div>

          <Button icon={<Plus />} onClick={openCreateModal}>
            New Prescription
          </Button>
        </div>

        {/* Search & Status Filter */}
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <SearchBar
            value={search}
            onChange={(value) => {
              setSearch(value);
              setCurrentPage(1);
            }}
            placeholder="Search by reference number, customer name, phone, or doctor..."
            label="Search prescriptions"
            className="sm:max-w-md"
          />

          {activeTab === "management" && (
            <Select
              value={statusFilter}
              onChange={(value) => {
                setStatusFilter(value);
                setCurrentPage(1);
              }}
              options={["All Statuses", "Pending", "Verified", "Rejected"]}
              aria-label="Filter by verification status"
              className="sm:w-48"
            />
          )}
        </div>

        {/* Prescriptions Table */}
        <Table
          columns={columns}
          data={paginatedPrescriptions}
          rowKey="id"
          emptyVariant={search || statusFilter !== "All Statuses" ? "no-results" : "no-data"}
          emptyTitle={
            activeTab === "verification"
              ? "No prescriptions awaiting verification"
              : "No prescriptions found"
          }
          emptyDescription={
            activeTab === "verification"
              ? "All submitted prescriptions have already been reviewed by a pharmacist."
              : "Create a new prescription or adjust your search filters."
          }
          emptyAction={
            activeTab === "management" && (
              <Button icon={<Plus />} onClick={openCreateModal}>
                New Prescription
              </Button>
            )
          }
        />

        {filteredPrescriptions.length > 0 && (
          <Pagination
            currentPage={safePage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            totalItems={filteredPrescriptions.length}
            itemsPerPage={itemsPerPage}
            className="mt-4"
          />
        )}
      </div>

      {/* FE-10 Create / Edit Prescription Modal */}
      {isFormOpen && (
        <PrescriptionFormModal
          key={editingPrescription?.id || "new-prescription"}
          isOpen={isFormOpen}
          onClose={() => {
            setIsFormOpen(false);
            setEditingPrescription(null);
          }}
          onSubmit={handleSavePrescription}
          editingPrescription={editingPrescription}
          customers={customers}
          existingPrescriptions={prescriptions}
        />
      )}

      {/* FE-11 Pharmacist Verification Review Modal */}
      {reviewingPrescription && (
        <PrescriptionVerificationModal
          key={reviewingPrescription.id}
          prescription={reviewingPrescription}
          customer={reviewingCustomer}
          onClose={() => setReviewingPrescriptionId(null)}
          onVerify={handleVerifyDecision}
        />
      )}
    </div>
  );
}
