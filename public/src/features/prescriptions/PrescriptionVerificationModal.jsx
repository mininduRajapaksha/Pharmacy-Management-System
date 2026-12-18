import { useState } from "react";
import {
  ShieldCheck,
  AlertTriangle,
  FileText,
  CheckCircle2,
  XCircle,
  Clock,
  ExternalLink,
} from "lucide-react";

import {
  PHARMACY_MEDICINES_CATALOG,
  RESPONSIBLE_PHARMACISTS,
} from "../../data/odithaMockData";
import { Modal } from "../../components/common/Overlays";
import Button from "../../components/common/Button";
import Select from "../../components/common/Select";
import Textarea from "../../components/common/Textarea";
import Checkbox from "../../components/common/Checkbox";
import StatusBadge from "../../components/common/StatusBadge";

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

export default function PrescriptionVerificationModal({
  prescription,
  customer,
  onClose,
  onVerify,
}) {
  const [pharmacist, setPharmacist] = useState(
    () => prescription?.verifiedBy || RESPONSIBLE_PHARMACISTS[0].value
  );
  const [verificationNotes, setVerificationNotes] = useState(
    () => prescription?.verificationNotes || ""
  );
  const [checkedIdentity, setCheckedIdentity] = useState(
    () => prescription?.status === "Verified"
  );
  const [checkedDosage, setCheckedDosage] = useState(
    () => prescription?.status === "Verified"
  );
  const [checkedValidity, setCheckedValidity] = useState(
    () => prescription?.status === "Verified"
  );
  const [error, setError] = useState("");

  if (!prescription) return null;

  const isPending = prescription.status === "Pending";

  const handleDecision = (decision) => {
    if (!pharmacist) {
      setError("Select the responsible pharmacist recording this review.");
      return;
    }

    if (
      decision === "approve" &&
      (!checkedIdentity || !checkedDosage || !checkedValidity)
    ) {
      setError(
        "Complete all three pharmacist verification checks before approving for POS sale."
      );
      return;
    }

    if (decision === "reject" && !verificationNotes.trim()) {
      setError("Provide a clear rejection reason in verification notes.");
      return;
    }

    setError("");
    onVerify(prescription.id, {
      decision,
      pharmacist,
      verificationNotes,
    });
  };

  return (
    <Modal
      isOpen={Boolean(prescription)}
      onClose={onClose}
      size="xl"
      title={
        <span className="flex flex-wrap items-center gap-2.5">
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary-light text-primary">
            <ShieldCheck size={17} />
          </span>
          <span>Pharmacist Prescription Review</span>
          <span className="rounded-md border border-divider bg-table-header px-2 py-0.5 text-[12px] font-medium text-muted">
            {prescription.referenceNumber}
          </span>
          <StatusBadge
            status={getBadgeStatus(prescription.status)}
            label={prescription.status}
          />
        </span>
      }
      footer={
        isPending ? (
          <div className="flex w-full flex-wrap items-center justify-between gap-3">
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="danger"
                icon={<XCircle />}
                onClick={() => handleDecision("reject")}
              >
                Reject Prescription
              </Button>
              <Button
                variant="success"
                icon={<CheckCircle2 />}
                onClick={() => handleDecision("approve")}
              >
                Verify & Approve for Sale
              </Button>
            </div>
          </div>
        ) : (
          <Button onClick={onClose}>Close</Button>
        )
      }
    >
      <div className="space-y-6">
        {/* Customer Allergy Alert (Cross-module integration with FE-09) */}
        {customer?.notes && (
          <div className="flex items-start gap-3 rounded-[10px] border border-amber-200 bg-amber-50 p-4">
            <AlertTriangle
              size={19}
              className="mt-0.5 shrink-0 text-amber-700"
              aria-hidden="true"
            />
            <div>
              <p className="text-[13px] font-semibold text-amber-900">
                Customer Allergy / Clinical Alert ({customer.name})
              </p>
              <p className="mt-1 text-[13px] text-amber-800">{customer.notes}</p>
            </div>
          </div>
        )}

        {/* Prescription & Customer Summary */}
        <div className="grid grid-cols-1 gap-4 rounded-[10px] border border-divider bg-app-background p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="text-[12px] font-medium text-muted">Reference No</p>
            <p className="mt-1 text-[14px] font-semibold text-body-text">
              {prescription.referenceNumber}
            </p>
          </div>
          <div>
            <p className="text-[12px] font-medium text-muted">Customer</p>
            <p className="mt-1 text-[14px] font-semibold text-body-text">
              {prescription.customerName}
            </p>
            <p className="text-[12px] text-muted">
              {prescription.customerId} • {prescription.customerContact}
            </p>
          </div>
          <div>
            <p className="text-[12px] font-medium text-muted">
              Prescribing Doctor
            </p>
            <p className="mt-1 text-[14px] font-medium text-body-text">
              {prescription.prescribingDoctor}
            </p>
          </div>
          <div>
            <p className="text-[12px] font-medium text-muted">
              Prescription Date
            </p>
            <p className="mt-1 text-[14px] text-body-text">
              {prescription.prescriptionDate}
            </p>
          </div>
        </div>

        {/* Two-column Review: Prescribed Medicines + Document Preview */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* Prescribed Medicines List */}
          <div className="space-y-3 rounded-[10px] border border-divider bg-white p-4">
            <h3 className="text-[14px] font-semibold text-body-text">
              Prescribed Medicines ({prescription.items.length})
            </h3>

            <div className="space-y-2.5">
              {prescription.items.map((item, idx) => {
                const catalogMatch = PHARMACY_MEDICINES_CATALOG.find(
                  (med) => med.id === item.medicineId
                );
                const sufficientStock =
                  catalogMatch && catalogMatch.availableStock >= item.quantity;

                return (
                  <div
                    key={`${item.medicineId}-${idx}`}
                    className="rounded-[8px] border border-divider bg-app-background p-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-[14px] font-medium text-body-text">
                          {item.medicineName}
                        </p>
                        <p className="mt-0.5 text-[12px] text-muted">
                          Dosage: {item.dosage}
                        </p>
                      </div>
                      <span className="rounded-md bg-primary-light px-2 py-0.5 text-[12px] font-semibold text-primary-dark">
                        Qty: {item.quantity}
                      </span>
                    </div>

                    {catalogMatch && (
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-[12px]">
                        <StatusBadge
                          status={
                            catalogMatch.prescriptionRequired
                              ? "info"
                              : "neutral"
                          }
                          label={
                            catalogMatch.prescriptionRequired
                              ? "Rx Required"
                              : "OTC"
                          }
                          showDot={false}
                        />
                        <StatusBadge
                          status={sufficientStock ? "success" : "warning"}
                          label={
                            sufficientStock
                              ? `In Stock (${catalogMatch.availableStock})`
                              : `Low Stock (${catalogMatch.availableStock})`
                          }
                          showDot={false}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {prescription.notes && (
              <div className="rounded-[8px] border border-divider bg-white p-3 text-[13px] text-muted">
                <span className="font-medium text-body-text">Entry Notes: </span>
                {prescription.notes}
              </div>
            )}
          </div>

          {/* Uploaded Document Preview */}
          <div className="space-y-3 rounded-[10px] border border-divider bg-white p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[14px] font-semibold text-body-text">
                Uploaded Prescription Document
              </h3>
              {prescription.document?.previewUrl && (
                <a
                  href={prescription.document.previewUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[12px] font-medium text-primary hover:underline"
                >
                  Open full size
                  <ExternalLink size={13} />
                </a>
              )}
            </div>

            {prescription.document ? (
              prescription.document.previewUrl ? (
                <div className="overflow-hidden rounded-[8px] border border-divider bg-app-background p-2">
                  <img
                    src={prescription.document.previewUrl}
                    alt={`Prescription ${prescription.referenceNumber}`}
                    className="max-h-64 w-full rounded object-contain"
                  />
                  <p className="mt-2 text-center text-[12px] text-muted">
                    {prescription.document.name} •{" "}
                    {prescription.document.sizeLabel}
                  </p>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center gap-2 rounded-[8px] border border-divider bg-app-background p-6 text-center">
                  <FileText size={28} className="text-primary" />
                  <p className="text-[14px] font-medium text-body-text">
                    {prescription.document.name}
                  </p>
                  <p className="text-[12px] text-muted">
                    {prescription.document.sizeLabel || "PDF Document"}
                  </p>
                </div>
              )
            ) : (
              <div className="flex h-44 items-center justify-center rounded-[8px] border border-dashed border-divider bg-app-background text-[13px] text-muted">
                No prescription document uploaded
              </div>
            )}
          </div>
        </div>

        {/* Pharmacist Verification Decision Panel */}
        {isPending ? (
          <div className="space-y-4 rounded-[10px] border border-primary/20 bg-primary-light/20 p-4">
            <h3 className="text-[14px] font-semibold text-body-text">
              Pharmacist Verification Sign-Off
            </h3>

            <Select
              label="Responsible Pharmacist"
              options={RESPONSIBLE_PHARMACISTS}
              value={pharmacist}
              onChange={(value) => {
                setPharmacist(value);
                setError("");
              }}
              required
            />

            <div className="space-y-2.5 rounded-[8px] border border-divider bg-white p-3.5">
              <Checkbox
                label="Customer identity and allergy profile reviewed"
                checked={checkedIdentity}
                onChange={(value) => {
                  setCheckedIdentity(value);
                  setError("");
                }}
              />
              <Checkbox
                label="Medicine names, strengths, and quantities match uploaded prescription"
                checked={checkedDosage}
                onChange={(value) => {
                  setCheckedDosage(value);
                  setError("");
                }}
              />
              <Checkbox
                label="Prescription date and physician authorization confirmed valid"
                checked={checkedValidity}
                onChange={(value) => {
                  setCheckedValidity(value);
                  setError("");
                }}
              />
            </div>

            <Textarea
              label="Verification Notes / Rejection Reason"
              placeholder="Record verification remarks or required reason if rejecting..."
              rows={2}
              value={verificationNotes}
              onChange={(value) => {
                setVerificationNotes(value);
                setError("");
              }}
            />

            {error && (
              <p className="text-[13px] font-medium text-danger" role="alert">
                {error}
              </p>
            )}
          </div>
        ) : (
          <div
            className={`rounded-[10px] border p-4 ${
              prescription.status === "Verified"
                ? "border-success/30 bg-green-50"
                : "border-danger/30 bg-danger-light"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[14px] font-semibold text-body-text">
                {prescription.status === "Verified"
                  ? "Verified & Approved for POS Sale"
                  : "Prescription Rejected"}
              </p>
              <span className="text-[12px] text-muted">
                Recorded {prescription.verifiedAt}
              </span>
            </div>
            <p className="mt-1 text-[13px] text-body-text">
              <span className="font-medium">Responsible Pharmacist: </span>
              {prescription.verifiedBy}
            </p>
            {prescription.verificationNotes && (
              <p className="mt-1 text-[13px] text-muted">
                <span className="font-medium text-body-text">Notes: </span>
                {prescription.verificationNotes}
              </p>
            )}
          </div>
        )}

        {/* Prescription Audit History */}
        <div className="space-y-2.5">
          <h3 className="text-[14px] font-semibold text-body-text">
            Prescription History
          </h3>
          <div className="space-y-2">
            {prescription.history.map((entry, idx) => (
              <div
                key={idx}
                className="flex items-start gap-3 rounded-[8px] border border-divider bg-white px-3.5 py-2.5"
              >
                <Clock
                  size={15}
                  className="mt-0.5 shrink-0 text-muted"
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[13px] font-semibold text-body-text">
                      {entry.action} —{" "}
                      <span className="font-normal text-muted">{entry.by}</span>
                    </p>
                    <span className="text-[12px] text-muted">
                      {entry.timestamp}
                    </span>
                  </div>
                  {entry.detail && (
                    <p className="mt-0.5 text-[12px] text-muted">
                      {entry.detail}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Modal>
  );
}
