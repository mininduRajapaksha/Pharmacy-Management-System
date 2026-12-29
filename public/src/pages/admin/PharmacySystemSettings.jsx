
import { useEffect, useRef, useState } from "react";
import { Upload, ImagePlus, Building2, ReceiptText } from "lucide-react";

import Button from "../../components/common/Button";
import InputField from "../../components/common/InputField";
import Textarea from "../../components/common/Textarea";
import Toggle from "../../components/common/Toggle";

const initialPharmacyInfo = {
  pharmacyName: "MediPharm Pharmacy",
  address: "105, Dehiwala Road, Maharagama",
  phoneNumber: "0738548544",
  email: "medipharm@pharmacy.lk",
  website: "info@medipharm.lk",
  licenseNumber: "PMC215621562135",
};

const initialReceiptSettings = {
  receiptHeader: "Thank you for choosing MediPharm!",
  receiptFooter: "Thank you for your purchase. Please keep this receipt for returns.",
  showPharmacyName: true,
  showPharmacyLogo: true,
  showLicenseNumber: true,
  showAddressPhone: true,
  showEmailWebsite: true,
  showCashierName: true,
};

function PharmacySystemSettings() {
  const [pharmacyInfo, setPharmacyInfo] = useState(initialPharmacyInfo);
  const [receiptSettings, setReceiptSettings] = useState(initialReceiptSettings);

  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState(null);
  const logoPreviewUrl = useRef(null);

  const [pharmacySaved, setPharmacySaved] = useState(false);
  const [receiptSaved, setReceiptSaved] = useState(false);

  // Release the active preview URL when this page unmounts.
  useEffect(() => {
    return () => {
      if (logoPreviewUrl.current) URL.revokeObjectURL(logoPreviewUrl.current);
    };
  }, []);

  function handlePharmacyChange(field, value) {
    setPharmacyInfo((previous) => ({
      ...previous,
      [field]: value,
    }));

    setPharmacySaved(false);
  }

  function handleReceiptChange(field, value) {
    setReceiptSettings((previous) => ({
      ...previous,
      [field]: value,
    }));

    setReceiptSaved(false);
  }

  function handleLogoChange(event) {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      event.target.value = "";
      return;
    }

    if (logoPreviewUrl.current) URL.revokeObjectURL(logoPreviewUrl.current);
    logoPreviewUrl.current = URL.createObjectURL(file);
    setLogoPreview(logoPreviewUrl.current);
    setLogoFile(file);
    setPharmacySaved(false);
  }

  function handleSavePharmacy(event) {
    event.preventDefault();

    // Connect this handler to the backend API when available.
    console.log("Pharmacy information:", pharmacyInfo);
    console.log("Pharmacy logo:", logoFile);

    setPharmacySaved(true);
  }

  function handleSaveReceipt(event) {
    event.preventDefault();

    // Connect this handler to the backend API when available.
    console.log("Receipt settings:", receiptSettings);

    setReceiptSaved(true);
  }

  return (
    <div className="min-w-0 space-y-6">
      {/* Page heading */}
      <div>
        <h1 className="text-main-heading font-semibold text-body-text">
          System Settings
        </h1>

        <p className="mt-1 text-body text-muted">
          Manage your pharmacy's business details
        </p>
      </div>

      {/* Pharmacy Information */}
      <section className="rounded-xl border border-divider bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-lg bg-primary-light text-primary">
            <Building2 size={20} />
          </div>

          <div>
            <h2 className="text-section-heading font-semibold text-body-text">
              Pharmacy Information
            </h2>
            <p className="mt-0.5 text-label text-muted">
              Update your pharmacy's identity and contact information.
            </p>
          </div>
        </div>

        <form onSubmit={handleSavePharmacy} className="space-y-6">
          {/* Logo upload */}
          <div>
            <label className="mb-2 block text-label font-medium text-body-text">
              Pharmacy Logo
            </label>

            <div className="flex flex-wrap items-center gap-5">
              <div className="flex h-24 w-32 items-center justify-center overflow-hidden rounded-lg border border-dashed border-divider bg-app-background p-3">
                {logoPreview ? (
                  <img
                    src={logoPreview}
                    alt="Pharmacy logo preview"
                    className="max-h-full max-w-full object-contain"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-1 text-muted">
                    <ImagePlus size={25} />
                    <span className="text-[11px]">No logo uploaded</span>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="pharmacy-logo"
                  className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-primary px-4 py-2 text-body font-medium text-primary transition-colors hover:bg-primary-light"
                >
                  <Upload size={16} />
                  Upload Logo
                </label>

                <input
                  id="pharmacy-logo"
                  type="file"
                  accept="image/*"
                  onChange={handleLogoChange}
                  className="hidden"
                />

                <p className="text-label text-muted">
                  Upload a PNG, JPG, or WebP image.
                </p>

                {logoFile && (
                  <p className="max-w-xs truncate text-label text-success">
                    {logoFile.name}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Pharmacy details */}
          <div className="grid grid-cols-1 gap-x-5 gap-y-5 md:grid-cols-2">
            <div className="md:col-span-2">
              <InputField
                id="pharmacy-name"
                label="Pharmacy Name"
                value={pharmacyInfo.pharmacyName}
                onChange={(value) =>
                  handlePharmacyChange("pharmacyName", value)
                }
                placeholder="Enter pharmacy name"
                required
              />
            </div>

            <InputField
              id="pharmacy-address"
              label="Address"
              value={pharmacyInfo.address}
              onChange={(value) =>
                handlePharmacyChange("address", value)
              }
              placeholder="Enter pharmacy address"
              required
            />

            <InputField
              id="pharmacy-phone"
              label="Phone Number"
              type="tel"
              value={pharmacyInfo.phoneNumber}
              onChange={(value) =>
                handlePharmacyChange("phoneNumber", value)
              }
              placeholder="Enter phone number"
              required
            />

            <InputField
              id="pharmacy-email"
              label="Email"
              type="email"
              value={pharmacyInfo.email}
              onChange={(value) =>
                handlePharmacyChange("email", value)
              }
              placeholder="Enter email address"
              required
            />

            <InputField
              id="pharmacy-website"
              label="Website"
              value={pharmacyInfo.website}
              onChange={(value) =>
                handlePharmacyChange("website", value)
              }
              placeholder="Enter website"
            />

            <div className="md:col-span-2">
              <InputField
                id="pharmacy-license"
                label="Pharmacy License Number"
                value={pharmacyInfo.licenseNumber}
                onChange={(value) =>
                  handlePharmacyChange("licenseNumber", value)
                }
                placeholder="Enter pharmacy license number"
                required
              />
            </div>
          </div>

          {/* Save pharmacy information */}
          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-divider pt-5">
            {pharmacySaved && (
              <p className="mr-auto text-body font-medium text-success">
                Pharmacy information saved.
              </p>
            )}

            <Button variant="primary" type="submit">
              Save Changes
            </Button>
          </div>
        </form>
      </section>

      {/* Billing and Receipt Settings */}
      <section className="rounded-xl border border-divider bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-lg bg-primary-light text-primary">
            <ReceiptText size={20} />
          </div>

          <div>
            <h2 className="text-section-heading font-semibold text-body-text">
              Billing & Receipt Settings
            </h2>
            <p className="mt-0.5 text-label text-muted">
              Customize the information displayed on printed receipts.
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveReceipt} className="space-y-6">
          {/* Receipt messages */}
          <div className="space-y-5">
            <Textarea
              id="receipt-header"
              label="Receipt Header"
              placeholder="Enter receipt header message"
              value={receiptSettings.receiptHeader}
              onChange={(value) =>
                handleReceiptChange("receiptHeader", value)
              }
              rows={2}
              maxLength={200}
              showCount
            />

            <Textarea
              id="receipt-footer"
              label="Receipt Footer"
              placeholder="Enter receipt footer message"
              value={receiptSettings.receiptFooter}
              onChange={(value) =>
                handleReceiptChange("receiptFooter", value)
              }
              rows={2}
              maxLength={200}
              showCount
            />
          </div>

          {/* Receipt visibility options */}
          <div className="border-t border-divider pt-5">
            <div className="mb-5">
              <h3 className="text-body font-semibold text-body-text">
                Receipt Display Options
              </h3>

              <p className="mt-1 text-label text-muted">
                Choose what appears at the top of the receipt.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
              <Toggle
                label="Pharmacy name"
                checked={receiptSettings.showPharmacyName}
                onChange={(value) =>
                  handleReceiptChange("showPharmacyName", value)
                }
              />

              <Toggle
                label="Pharmacy logo"
                checked={receiptSettings.showPharmacyLogo}
                onChange={(value) =>
                  handleReceiptChange("showPharmacyLogo", value)
                }
              />

              <Toggle
                label="Pharmacy license number"
                checked={receiptSettings.showLicenseNumber}
                onChange={(value) =>
                  handleReceiptChange("showLicenseNumber", value)
                }
              />

              <Toggle
                label="Address and phone number"
                checked={receiptSettings.showAddressPhone}
                onChange={(value) =>
                  handleReceiptChange("showAddressPhone", value)
                }
              />

              <Toggle
                label="Email and website"
                checked={receiptSettings.showEmailWebsite}
                onChange={(value) =>
                  handleReceiptChange("showEmailWebsite", value)
                }
              />

              <Toggle
                label="Cashier name"
                checked={receiptSettings.showCashierName}
                onChange={(value) =>
                  handleReceiptChange("showCashierName", value)
                }
              />
            </div>
          </div>

          {/* Save receipt settings */}
          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-divider pt-5">
            {receiptSaved && (
              <p className="mr-auto text-body font-medium text-success">
                Receipt settings saved.
              </p>
            )}

            <Button variant="primary" type="submit">
              Save Changes
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}

export default PharmacySystemSettings;
