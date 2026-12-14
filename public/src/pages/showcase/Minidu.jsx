import { useState } from "react";

import Pagination from "../../components/common/Pagination";
import Button from "../../components/common/Button";

import {
  Modal,
  ConfirmationDialog,
} from "../../components/common/Overlays";

import Feedback from "../../components/common/Feedback";

import {
  FieldError,
  HelperText,
} from "../../components/common/Validation";

// Reusable preview card (same layout style as Visal's showcase)
function PreviewCard({ number, title, description, children }) {
  return (
    <article className="min-w-0 rounded-[10px] border border-divider bg-white p-5">
      <div className="mb-5 border-b border-divider pb-4">
        <div className="flex items-center gap-2">
          <span className="rounded-[6px] bg-primary-light px-2 py-1 text-label font-semibold text-primary-dark">
            {number}
          </span>

          <h3 className="text-section-heading font-medium text-body-text">
            {title}
          </h3>
        </div>

        <p className="mt-2 text-body text-muted">
          {description}
        </p>
      </div>

      {children}
    </article>
  );
}

function PreviewLabel({ children }) {
  return (
    <p className="mb-2 text-label font-medium text-body-text">
      {children}
    </p>
  );
}

export default function Components09To12() {
  // 09 - Pagination
  const [currentPage, setCurrentPage] = useState(1);

  // 10 - Overlays
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // 11 - Feedback
  const [showSuccess, setShowSuccess] = useState(true);
  const [showError, setShowError] = useState(true);
  const [showWarning, setShowWarning] = useState(true);

  // 12 - Validation
  const [email, setEmail] = useState("");
  const [showEmailError, setShowEmailError] = useState(false);

  // Pagination sample data
  const totalItems = 50;
  const itemsPerPage = 5;
  const totalPages = Math.ceil(totalItems / itemsPerPage);

  const records = Array.from(
    { length: totalItems },
    (_, index) => ({
      id: String(index + 1).padStart(3, "0"),
      name: `Sample Record ${index + 1}`,
      type: ["Pharmacy", "Restaurant", "Learning", "Customer", "Supplier"][index % 5],
    })
  );

  const startIndex = (currentPage - 1) * itemsPerPage;

  const currentRecords = records.slice(
    startIndex,
    startIndex + itemsPerPage
  );

  // Confirmation demo action
  const handleConfirm = () => {
    setIsLoading(true);

    setTimeout(() => {
      setIsLoading(false);
      setIsConfirmOpen(false);
    }, 1000);
  };

  // Email validation demo
  const handleValidation = (event) => {
    event.preventDefault();

    const isValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

    setShowEmailError(!isValid);

    if (isValid) {
      alert("Email validation successful!");
    }
  };

  return (
    <div className="grid gap-5 lg:grid-cols-2">

      {/* 09 - Pagination */}
      <PreviewCard
        number="09"
        title="Pagination"
        description="Navigate through records using page numbers, previous and next controls."
      >
        <PreviewLabel>Sample records</PreviewLabel>

        <div className="overflow-hidden rounded-[6px] border border-divider">
          <table className="w-full border-collapse text-left text-label">
            <thead className="bg-table-header">
              <tr>
                <th className="px-3 py-3 font-medium">ID</th>
                <th className="px-3 py-3 font-medium">Record Name</th>
                <th className="px-3 py-3 font-medium">Type</th>
              </tr>
            </thead>

            <tbody>
              {currentRecords.map((record) => (
                <tr
                  key={record.id}
                  className="h-[52px] border-t border-divider"
                >
                  <td className="px-3 text-muted">{record.id}</td>
                  <td className="px-3 font-medium text-body-text">
                    {record.name}
                  </td>
                  <td className="px-3 text-muted">{record.type}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={totalItems}
          itemsPerPage={itemsPerPage}
          onPageChange={setCurrentPage}
        />
      </PreviewCard>

      {/* 10 - Overlays */}
      <PreviewCard
        number="10"
        title="Overlays"
        description="Reusable modal and confirmation dialog components for different actions."
      >
        <PreviewLabel>Modal example</PreviewLabel>

        <div className="flex flex-wrap gap-3">
          <Button onClick={() => setIsModalOpen(true)}>
            Open Modal
          </Button>

          <Button
            variant="danger"
            onClick={() => setIsConfirmOpen(true)}
          >
            Open Confirmation
          </Button>
        </div>

        <div className="mt-5 rounded-[6px] bg-app-background p-3">
          <p className="text-label text-muted">
            Includes modal sizes, optional footer actions,
            confirmation messages and loading states.
          </p>
        </div>

        {/* Modal */}
        <Modal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          title="Sample Modal"
          size="md"
          footer={
            <>
              <Button
                variant="secondary"
                onClick={() => setIsModalOpen(false)}
              >
                Cancel
              </Button>

              <Button onClick={() => setIsModalOpen(false)}>
                Save
              </Button>
            </>
          }
        >
          <p className="text-body leading-6 text-muted">
            This is a reusable modal example. Use the close
            button or Cancel to close it.
          </p>
        </Modal>

        {/* Confirmation Dialog */}
        <ConfirmationDialog
          isOpen={isConfirmOpen}
          onClose={() => setIsConfirmOpen(false)}
          onConfirm={handleConfirm}
          title="Confirm Action"
          message="Are you sure you want to continue with this action?"
          confirmText="Confirm"
          cancelText="Cancel"
          variant="danger"
          loading={isLoading}
        />
      </PreviewCard>

      {/* 11 - Feedback */}
      <PreviewCard
        number="11"
        title="Feedback"
        description="Display success, error and warning messages to communicate system status."
      >
        <div className="grid gap-4">

          <div>
            <PreviewLabel>Success message</PreviewLabel>

            {showSuccess ? (
              <Feedback
                type="success"
                title="Success!"
                message="Student details saved successfully."
                onClose={() => setShowSuccess(false)}
              />
            ) : (
              <Button
                variant="secondary"
                onClick={() => setShowSuccess(true)}
              >
                Show Success Message
              </Button>
            )}
          </div>

          <div>
            <PreviewLabel>Error message</PreviewLabel>

            {showError ? (
              <Feedback
                type="error"
                title="Something went wrong!"
                message="Unable to save the information. Please try again."
                onClose={() => setShowError(false)}
              />
            ) : (
              <Button
                variant="secondary"
                onClick={() => setShowError(true)}
              >
                Show Error Message
              </Button>
            )}
          </div>

          <div>
            <PreviewLabel>Warning message</PreviewLabel>

            {showWarning ? (
              <Feedback
                type="warning"
                title="Warning!"
                message="Some required information is missing."
                onClose={() => setShowWarning(false)}
              />
            ) : (
              <Button
                variant="secondary"
                onClick={() => setShowWarning(true)}
              >
                Show Warning Message
              </Button>
            )}
          </div>

        </div>
      </PreviewCard>

      {/* 12 - Validation */}
      <PreviewCard
        number="12"
        title="Validation"
        description="Reusable field error and helper messages for form inputs."
      >
        <form
          onSubmit={handleValidation}
          className="grid gap-5"
        >
          <div>
            <PreviewLabel>Helper text example</PreviewLabel>

            <label
              htmlFor="helper-email"
              className="mb-1.5 block text-label font-medium text-body-text"
            >
              Email Address
            </label>

            <input
              id="helper-email"
              type="email"
              placeholder="Enter your email address"
              className="w-full rounded-md border border-input-border bg-white px-3 py-2 text-body text-body-text outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/10"
            />

            <HelperText>
              Enter a valid email address, for example user@example.com.
            </HelperText>
          </div>

          <div>
            <PreviewLabel>Field error example</PreviewLabel>

            <label
              htmlFor="error-email"
              className="mb-1.5 block text-label font-medium text-body-text"
            >
              Email Address
            </label>

            <input
              id="error-email"
              type="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setShowEmailError(false);
              }}
              placeholder="Enter your email address"
              aria-invalid={showEmailError}
              aria-describedby={
                showEmailError ? "email-error-message" : undefined
              }
              className={`
                w-full rounded-md border bg-white px-3 py-2
                text-body text-body-text outline-none transition-colors
                focus:ring-2 focus:ring-primary/10
                ${
                  showEmailError
                    ? "border-danger focus:border-danger"
                    : "border-input-border focus:border-primary"
                }
              `}
            />

            {showEmailError && (
              <div id="email-error-message">
                <FieldError>
                  Please enter a valid email address.
                </FieldError>
              </div>
            )}

            {!showEmailError && (
              <HelperText>
                Enter your email address to validate the field.
              </HelperText>
            )}
          </div>

          <div>
            <Button type="submit">
              Validate Email
            </Button>
          </div>
        </form>
      </PreviewCard>

    </div>
  );
}
