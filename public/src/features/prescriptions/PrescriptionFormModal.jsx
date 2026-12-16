import { useRef, useState } from "react";
import {
  FilePlus2,
  FilePenLine,
  Plus,
  Trash2,
  Upload,
  FileText,
  X,
} from "lucide-react";

import { PHARMACY_MEDICINES_CATALOG } from "../../data/odithaMockData";
import { Modal } from "../../components/common/Overlays";
import Button from "../../components/common/Button";
import InputField from "../../components/common/InputField";
import Select from "../../components/common/Select";
import DatePicker from "../../components/common/DatePicker";
import Textarea from "../../components/common/Textarea";

function generateNextReference(existingPrescriptions) {
  const year = new Date().getFullYear();
  const maxNumber = existingPrescriptions.reduce((max, rx) => {
    const match = rx.referenceNumber?.match(/(\d+)$/);
    if (!match) return max;
    const numeric = Number.parseInt(match[1], 10);
    return Number.isNaN(numeric) ? max : Math.max(max, numeric);
  }, 100);

  return `RX-${year}-${String(maxNumber + 1).padStart(4, "0")}`;
}

function getTodayIso() {
  const now = new Date();
  const pad = (value) => String(value).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(
    now.getDate()
  )}`;
}

function formatFileSize(bytes) {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function createEmptyItem() {
  return {
    medicineId: "",
    medicineName: "",
    quantity: "1",
    dosage: "",
  };
}

export default function PrescriptionFormModal({
  isOpen,
  onClose,
  onSubmit,
  editingPrescription,
  customers = [],
  existingPrescriptions = [],
}) {
  const fileInputRef = useRef(null);

  const [referenceNumber, setReferenceNumber] = useState(() =>
    editingPrescription
      ? editingPrescription.referenceNumber || ""
      : generateNextReference(existingPrescriptions)
  );
  const [customerId, setCustomerId] = useState(
    () => editingPrescription?.customerId || ""
  );
  const [prescriptionDate, setPrescriptionDate] = useState(
    () => editingPrescription?.prescriptionDate || getTodayIso()
  );
  const [prescribingDoctor, setPrescribingDoctor] = useState(
    () => editingPrescription?.prescribingDoctor || ""
  );
  const [notes, setNotes] = useState(() => editingPrescription?.notes || "");
  const [items, setItems] = useState(() =>
    editingPrescription?.items?.length
      ? editingPrescription.items.map((item) => ({
          medicineId: item.medicineId,
          medicineName: item.medicineName,
          quantity: String(item.quantity),
          dosage: item.dosage || "",
        }))
      : [createEmptyItem()]
  );
  const [documentFile, setDocumentFile] = useState(
    () => editingPrescription?.document || null
  );
  const [errors, setErrors] = useState({});

  const customerOptions = customers
    .filter(
      (customer) =>
        customer.status === "Active" || customer.id === editingPrescription?.customerId
    )
    .map((customer) => ({
      value: customer.id,
      label: `${customer.name} (${customer.id} — ${customer.contactNumber})`,
    }));

  const medicineOptions = PHARMACY_MEDICINES_CATALOG.map((med) => ({
    value: med.id,
    label: `${med.name}${med.prescriptionRequired ? " [Rx]" : ""} — Stock: ${
      med.availableStock
    }`,
  }));

  const handleMedicineChange = (rowIndex, selectedId) => {
    const selectedMed = PHARMACY_MEDICINES_CATALOG.find(
      (item) => item.id === selectedId
    );
    setItems((prev) =>
      prev.map((row, idx) =>
        idx === rowIndex
          ? {
              ...row,
              medicineId: selectedId,
              medicineName: selectedMed ? selectedMed.name : "",
            }
          : row
      )
    );
    if (errors.items) {
      setErrors((prev) => ({ ...prev, items: undefined }));
    }
  };

  const handleItemFieldChange = (rowIndex, field, value) => {
    setItems((prev) =>
      prev.map((row, idx) =>
        idx === rowIndex ? { ...row, [field]: value } : row
      )
    );
    if (errors.items) {
      setErrors((prev) => ({ ...prev, items: undefined }));
    }
  };

  const addMedicineRow = () => {
    setItems((prev) => [...prev, createEmptyItem()]);
  };

  const removeMedicineRow = (rowIndex) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((_, idx) => idx !== rowIndex));
  };

  const handleFileSelected = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const allowedTypes = [
      "application/pdf",
      "image/png",
      "image/jpeg",
      "image/webp",
      "image/svg+xml",
    ];
    if (!allowedTypes.includes(file.type)) {
      setErrors((prev) => ({
        ...prev,
        document: "Upload a PDF, JPG, PNG, or WEBP prescription document.",
      }));
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setErrors((prev) => ({
        ...prev,
        document: "Document size must be 5 MB or smaller.",
      }));
      return;
    }

    const previewUrl = file.type.startsWith("image/")
      ? URL.createObjectURL(file)
      : null;

    setDocumentFile({
      name: file.name,
      type: file.type,
      sizeLabel: formatFileSize(file.size),
      previewUrl,
    });
    setErrors((prev) => ({ ...prev, document: undefined }));
  };

  const validate = () => {
    const nextErrors = {};
    const trimmedRef = referenceNumber.trim().toUpperCase();

    if (!trimmedRef) {
      nextErrors.referenceNumber = "Prescription reference number is required.";
    } else {
      const duplicateRef = existingPrescriptions.some(
        (rx) =>
          rx.referenceNumber.toUpperCase() === trimmedRef &&
          rx.id !== editingPrescription?.id
      );
      if (duplicateRef) {
        nextErrors.referenceNumber =
          "This prescription reference number already exists.";
      }
    }

    if (!customerId) {
      nextErrors.customerId = "Please select a customer.";
    }

    if (!prescriptionDate) {
      nextErrors.prescriptionDate = "Prescription date is required.";
    }

    if (!prescribingDoctor.trim()) {
      nextErrors.prescribingDoctor = "Prescribing doctor name is required.";
    }

    const validItems = items.filter((item) => item.medicineId);
    if (validItems.length === 0) {
      nextErrors.items = "Add at least one medicine with a valid quantity.";
    } else {
      const hasInvalidQty = items.some(
        (item) =>
          !item.medicineId ||
          !Number.isInteger(Number(item.quantity)) ||
          Number(item.quantity) <= 0
      );
      if (hasInvalidQty) {
        nextErrors.items =
          "Each row must have a selected medicine and quantity of at least 1.";
      } else {
        const selectedIds = items.map((item) => item.medicineId);
        if (new Set(selectedIds).size !== selectedIds.length) {
          nextErrors.items =
            "Each medicine should only appear once; adjust quantity instead.";
        }
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!validate()) return;

    onSubmit({
      referenceNumber,
      customerId,
      prescriptionDate,
      prescribingDoctor,
      notes,
      document: documentFile,
      items: items.map((item) => ({
        medicineId: item.medicineId,
        medicineName: item.medicineName,
        quantity: Number(item.quantity),
        dosage: item.dosage.trim() || "As directed by physician",
      })),
    });
  };

  const isEditing = Boolean(editingPrescription);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="xl"
      title={
        <span className="flex items-center gap-2.5">
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary-light text-primary">
            {isEditing ? <FilePenLine size={17} /> : <FilePlus2 size={17} />}
          </span>
          <span>
            {isEditing ? "Edit Prescription" : "Create New Prescription"}
          </span>
        </span>
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="prescription-form">
            {isEditing ? "Update Prescription" : "Save Prescription"}
          </Button>
        </>
      }
    >
      <form
        id="prescription-form"
        onSubmit={handleSubmit}
        className="space-y-5"
      >
        {/* Prescription Metadata */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <InputField
            label="Reference Number"
            placeholder="e.g. RX-2026-0105"
            value={referenceNumber}
            onChange={(value) => {
              setReferenceNumber(value);
              if (errors.referenceNumber) {
                setErrors((prev) => ({ ...prev, referenceNumber: undefined }));
              }
            }}
            error={errors.referenceNumber}
            required
          />

          <Select
            label="Customer"
            placeholder="Select a registered customer"
            options={customerOptions}
            value={customerId}
            onChange={(value) => {
              setCustomerId(value);
              if (errors.customerId) {
                setErrors((prev) => ({ ...prev, customerId: undefined }));
              }
            }}
            error={errors.customerId}
            required
          />

          <DatePicker
            label="Prescription Date"
            value={prescriptionDate}
            onChange={(value) => {
              setPrescriptionDate(value);
              if (errors.prescriptionDate) {
                setErrors((prev) => ({
                  ...prev,
                  prescriptionDate: undefined,
                }));
              }
            }}
            error={errors.prescriptionDate}
            required
          />

          <InputField
            label="Prescribing Doctor"
            placeholder="e.g. Dr. Rohan Wijeratne"
            value={prescribingDoctor}
            onChange={(value) => {
              setPrescribingDoctor(value);
              if (errors.prescribingDoctor) {
                setErrors((prev) => ({
                  ...prev,
                  prescribingDoctor: undefined,
                }));
              }
            }}
            error={errors.prescribingDoctor}
            required
          />
        </div>

        {/* Medicines & Quantities */}
        <div className="space-y-3 rounded-[10px] border border-divider bg-app-background p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-[14px] font-semibold text-body-text">
                Prescribed Medicines & Quantities{" "}
                <span className="text-danger">*</span>
              </h3>
              <p className="text-[12px] text-muted">
                Add all medicines, quantities, and dosage instructions listed on
                the prescription.
              </p>
            </div>

            <Button
              variant="secondary"
              icon={<Plus />}
              onClick={addMedicineRow}
            >
              Add Medicine
            </Button>
          </div>

          <div className="space-y-3">
            {items.map((row, index) => (
              <div
                key={index}
                className="grid grid-cols-1 gap-3 rounded-[8px] border border-divider bg-white p-3 sm:grid-cols-12 sm:items-end"
              >
                <div className="sm:col-span-5">
                  <Select
                    label={index === 0 ? "Medicine" : undefined}
                    placeholder="Select medicine..."
                    options={medicineOptions}
                    value={row.medicineId}
                    onChange={(value) => handleMedicineChange(index, value)}
                  />
                </div>

                <div className="sm:col-span-2">
                  <InputField
                    label={index === 0 ? "Qty" : undefined}
                    type="number"
                    min="1"
                    value={row.quantity}
                    onChange={(value) =>
                      handleItemFieldChange(index, "quantity", value)
                    }
                  />
                </div>

                <div className="sm:col-span-4">
                  <InputField
                    label={index === 0 ? "Dosage / Instructions" : undefined}
                    placeholder="e.g. 1 tab twice daily"
                    value={row.dosage}
                    onChange={(value) =>
                      handleItemFieldChange(index, "dosage", value)
                    }
                  />
                </div>

                <div className="flex justify-end sm:col-span-1">
                  <button
                    type="button"
                    onClick={() => removeMedicineRow(index)}
                    disabled={items.length <= 1}
                    aria-label={`Remove medicine row ${index + 1}`}
                    title="Remove row"
                    className="inline-flex h-[42px] w-[42px] items-center justify-center rounded-[6px] border border-divider bg-white text-danger transition-colors hover:bg-danger-light disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {errors.items && (
            <p className="text-[13px] text-danger" role="alert">
              {errors.items}
            </p>
          )}
        </div>

        {/* Document Upload */}
        <div className="space-y-2">
          <label className="block text-[13px] font-medium text-body-text">
            Prescription Document (Scan / Photo / PDF)
          </label>

          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.png,.jpg,.jpeg,.webp"
            onChange={handleFileSelected}
            className="hidden"
          />

          {!documentFile ? (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex w-full flex-col items-center justify-center gap-2 rounded-[10px] border-2 border-dashed border-input-border bg-app-background px-4 py-6 text-center transition-colors hover:border-primary hover:bg-primary-light/20"
            >
              <span className="flex size-10 items-center justify-center rounded-full bg-primary-light text-primary">
                <Upload size={18} />
              </span>
              <span className="text-[14px] font-medium text-body-text">
                Click to upload prescription document
              </span>
              <span className="text-[12px] text-muted">
                Supports PDF, PNG, JPG, or WEBP up to 5 MB
              </span>
            </button>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-divider bg-app-background p-3">
              <div className="flex min-w-0 items-center gap-3">
                {documentFile.previewUrl ? (
                  <img
                    src={documentFile.previewUrl}
                    alt={documentFile.name}
                    className="h-14 w-14 shrink-0 rounded-[6px] border border-divider bg-white object-cover"
                  />
                ) : (
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[6px] border border-divider bg-white text-primary">
                    <FileText size={22} />
                  </div>
                )}

                <div className="min-w-0">
                  <p className="truncate text-[14px] font-medium text-body-text">
                    {documentFile.name}
                  </p>
                  <p className="text-[12px] text-muted">
                    {documentFile.sizeLabel || "Attached document"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  onClick={() => fileInputRef.current?.click()}
                >
                  Replace
                </Button>
                <button
                  type="button"
                  onClick={() => setDocumentFile(null)}
                  aria-label="Remove uploaded document"
                  className="inline-flex size-9 items-center justify-center rounded-[6px] bg-danger-light text-danger transition-colors hover:bg-danger-hover-light"
                >
                  <X size={16} />
                </button>
              </div>
            </div>
          )}

          {errors.document && (
            <p className="text-[13px] text-danger" role="alert">
              {errors.document}
            </p>
          )}
        </div>

        <Textarea
          label="Clinical Notes / Remarks (optional)"
          placeholder="Add any special dispensing instructions or pharmacist remarks..."
          rows={2}
          value={notes}
          onChange={setNotes}
        />
      </form>
    </Modal>
  );
}
