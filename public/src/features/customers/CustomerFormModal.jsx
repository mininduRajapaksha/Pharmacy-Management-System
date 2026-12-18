import { useState } from "react";
import { UserPlus, UserRoundPen } from "lucide-react";

import { Modal } from "../../components/common/Overlays";
import Button from "../../components/common/Button";
import InputField from "../../components/common/InputField";
import Textarea from "../../components/common/Textarea";
import Toggle from "../../components/common/Toggle";
import StatusBadge from "../../components/common/StatusBadge";

function getInitialForm(editingCustomer) {
  if (!editingCustomer) {
    return {
      name: "",
      contactNumber: "",
      email: "",
      address: "",
      notes: "",
      status: "Active",
    };
  }
  return {
    name: editingCustomer.name || "",
    contactNumber: editingCustomer.contactNumber || "",
    email: editingCustomer.email || "",
    address: editingCustomer.address || "",
    notes: editingCustomer.notes || "",
    status: editingCustomer.status || "Active",
  };
}

export default function CustomerFormModal({
  isOpen,
  onClose,
  onSubmit,
  editingCustomer,
  existingCustomers = [],
}) {
  const [formData, setFormData] = useState(() => getInitialForm(editingCustomer));
  const [errors, setErrors] = useState({});

  const updateField = (field) => (value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const validate = () => {
    const nextErrors = {};
    const trimmedName = formData.name.trim();
    const trimmedContact = formData.contactNumber.trim();
    const trimmedEmail = formData.email.trim();

    if (!trimmedName) {
      nextErrors.name = "Full name is required.";
    }

    if (!trimmedContact) {
      nextErrors.contactNumber = "Contact number is required.";
    } else if (!/^[0-9+\-\s]{9,15}$/.test(trimmedContact)) {
      nextErrors.contactNumber = "Enter a valid contact number (9–15 digits).";
    } else {
      const normalized = trimmedContact.replace(/[\s-]/g, "");
      const duplicate = existingCustomers.some(
        (customer) =>
          customer.contactNumber.replace(/[\s-]/g, "") === normalized &&
          customer.id !== editingCustomer?.id
      );
      if (duplicate) {
        nextErrors.contactNumber =
          "A customer with this contact number is already registered.";
      }
    }

    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextErrors.email = "Enter a valid email address.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleFormSubmit = (event) => {
    event.preventDefault();
    if (!validate()) return;
    onSubmit(formData);
  };

  const isEditing = Boolean(editingCustomer);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="lg"
      title={
        <span className="flex items-center gap-2.5">
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary-light text-primary">
            {isEditing ? <UserRoundPen size={17} /> : <UserPlus size={17} />}
          </span>
          <span>{isEditing ? "Edit Customer" : "Add New Customer"}</span>
          {isEditing && (
            <span className="rounded-md border border-divider bg-table-header px-2 py-0.5 text-[12px] font-medium text-muted">
              {editingCustomer.id}
            </span>
          )}
        </span>
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="customer-form">
            {isEditing ? "Save Changes" : "Save Customer"}
          </Button>
        </>
      }
    >
      <form id="customer-form" onSubmit={handleFormSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <InputField
            label="Full Name"
            placeholder="e.g. Nimal Perera"
            value={formData.name}
            onChange={updateField("name")}
            error={errors.name}
            required
          />

          <InputField
            label="Contact Number"
            type="tel"
            placeholder="e.g. 0771234567"
            value={formData.contactNumber}
            onChange={updateField("contactNumber")}
            error={errors.contactNumber}
            required
          />

          <InputField
            label="Email Address"
            type="email"
            placeholder="e.g. nimal@example.com"
            value={formData.email}
            onChange={updateField("email")}
            error={errors.email}
          />

          <InputField
            label="Address"
            placeholder="e.g. 42 Galle Road, Colombo 03"
            value={formData.address}
            onChange={updateField("address")}
          />
        </div>

        <Textarea
          label="Allergies / Notes (optional)"
          placeholder="Allergies, chronic conditions, notes, or delivery preferences..."
          rows={3}
          value={formData.notes}
          onChange={updateField("notes")}
        />

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-divider bg-app-background px-4 py-3">
          <Toggle
            label="Account Status"
            description="Enable or disable this customer account for counter sales"
            checked={formData.status === "Active"}
            onChange={(checked) =>
              updateField("status")(checked ? "Active" : "Inactive")
            }
          />
          <StatusBadge status={formData.status.toLowerCase()} />
        </div>
      </form>
    </Modal>
  );
}
