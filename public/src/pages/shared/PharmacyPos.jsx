import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ShoppingCart,
  Receipt,
  ShieldCheck,
  Banknote,
} from "lucide-react";

import { useOdithaPharmacy } from "../../hooks/useOdithaPharmacy";
import StatCard from "../../components/project-specific/StatCard";
import Button from "../../components/common/Button";
import Feedback from "../../components/common/Feedback";

import PosCatalogPanel from "../../features/pos/PosCatalogPanel";
import PosCartAndCheckoutPanel from "../../features/pos/PosCartAndCheckoutPanel";
import SaleConfirmationModal from "../../features/pos/SaleConfirmationModal";

function formatCurrency(amount) {
  return `LKR ${Number(amount || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function PharmacyPos() {
  const navigate = useNavigate();
  const {
    medicines,
    customers,
    prescriptions,
    sales,
    completeSale,
  } = useOdithaPharmacy();

  const [cartItems, setCartItems] = useState([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState("");
  const [selectedPrescriptionId, setSelectedPrescriptionId] = useState("");

  const [discountType, setDiscountType] = useState("fixed");
  const [discountValue, setDiscountValue] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [amountPaid, setAmountPaid] = useState("");
  const [paymentReference, setPaymentReference] = useState("");

  const [feedback, setFeedback] = useState(null);
  const [checkoutError, setCheckoutError] = useState("");
  const [confirmedSale, setConfirmedSale] = useState(null);

  const verifiedRxCount = useMemo(
    () => prescriptions.filter((rx) => rx.status === "Verified").length,
    [prescriptions]
  );

  const todaySalesTotal = useMemo(
    () => sales.reduce((sum, sale) => sum + sale.totalAmount, 0),
    [sales]
  );

  const cartUnitsCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems]
  );

  const cartSubtotal = useMemo(
    () =>
      cartItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
    [cartItems]
  );

  const handleAddMedicine = (med) => {
    setCheckoutError("");
    if (med.availableStock <= 0) {
      setFeedback({
        type: "error",
        title: "Out of stock",
        message: `${med.name} currently has 0 units in stock.`,
      });
      return;
    }

    setCartItems((prev) => {
      const existing = prev.find((item) => item.medicineId === med.id);
      if (existing) {
        if (existing.quantity >= med.availableStock) {
          setFeedback({
            type: "warning",
            title: "Stock limit reached",
            message: `Cannot add more ${med.name}; only ${med.availableStock} units available.`,
          });
          return prev;
        }
        return prev.map((item) =>
          item.medicineId === med.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [
        ...prev,
        {
          medicineId: med.id,
          code: med.code,
          name: med.name,
          unitPrice: med.unitPrice,
          prescriptionRequired: med.prescriptionRequired,
          quantity: 1,
        },
      ];
    });
  };

  const handleUpdateQuantity = (medicineId, nextQuantity) => {
    setCheckoutError("");
    const med = medicines.find((item) => item.id === medicineId);

    if (nextQuantity <= 0) {
      setCartItems((prev) =>
        prev.filter((item) => item.medicineId !== medicineId)
      );
      return;
    }

    if (med && nextQuantity > med.availableStock) {
      setFeedback({
        type: "warning",
        title: "Quantity blocked",
        message: `Only ${med.availableStock} units of ${med.name} are available in stock.`,
      });
    }

    setCartItems((prev) =>
      prev.map((item) =>
        item.medicineId === medicineId
          ? { ...item, quantity: nextQuantity }
          : item
      )
    );
  };

  const handleRemoveItem = (medicineId) => {
    setCheckoutError("");
    setCartItems((prev) =>
      prev.filter((item) => item.medicineId !== medicineId)
    );
  };

  const handleClearCart = () => {
    setCartItems([]);
    setDiscountValue("");
    setAmountPaid("");
    setPaymentReference("");
    setCheckoutError("");
  };

  const handleSelectCustomer = (customerId) => {
    setSelectedCustomerId(customerId);
    if (selectedPrescriptionId) {
      const rx = prescriptions.find(
        (item) => item.id === selectedPrescriptionId
      );
      if (rx && customerId && rx.customerId !== customerId) {
        setSelectedPrescriptionId("");
      }
    }
  };

  const handleSelectPrescription = (prescriptionId) => {
    setSelectedPrescriptionId(prescriptionId);
    if (prescriptionId) {
      const rx = prescriptions.find((item) => item.id === prescriptionId);
      if (rx && rx.customerId) {
        const customerActive = customers.some(
          (c) => c.id === rx.customerId && c.status === "Active"
        );
        if (customerActive) {
          setSelectedCustomerId(rx.customerId);
        }
      }
    }
  };

  const handleLoadPrescriptionItems = (rx) => {
    if (!rx?.items?.length) return;
    setCheckoutError("");

    const loaded = [];
    const warnings = [];

    rx.items.forEach((rxItem) => {
      const med = medicines.find((m) => m.id === rxItem.medicineId);
      if (!med || med.availableStock <= 0) {
        warnings.push(`${rxItem.medicineName} is out of stock`);
        return;
      }

      const qty = Math.min(rxItem.quantity, med.availableStock);
      if (qty < rxItem.quantity) {
        warnings.push(
          `${med.name} adjusted from ${rxItem.quantity} to ${qty} (available stock)`
        );
      }

      loaded.push({
        medicineId: med.id,
        code: med.code,
        name: med.name,
        unitPrice: med.unitPrice,
        prescriptionRequired: med.prescriptionRequired,
        quantity: qty,
      });
    });

    setCartItems(loaded);

    if (warnings.length > 0) {
      setFeedback({
        type: "warning",
        title: `Loaded ${rx.referenceNumber} with stock adjustments`,
        message: warnings.join(". "),
      });
    } else {
      setFeedback({
        type: "success",
        title: `Loaded prescription ${rx.referenceNumber}`,
        message: `Added ${loaded.length} prescribed medicine(s) to the POS cart.`,
      });
    }
  };

  const handleConfirmSale = ({
    subtotal,
    discountAmount,
    totalAmount,
    amountPaid: paidAmount,
    balance,
  }) => {
    if (cartItems.length === 0) {
      setCheckoutError("Add at least one medicine before confirming sale.");
      return;
    }

    const overStockItem = cartItems.find((item) => {
      const med = medicines.find((m) => m.id === item.medicineId);
      return !med || item.quantity > med.availableStock || item.quantity < 1;
    });
    if (overStockItem) {
      setCheckoutError(
        `Adjust quantity for ${overStockItem.name} to stay within available stock.`
      );
      return;
    }

    const saleRecord = completeSale({
      items: cartItems,
      customerId: selectedCustomerId,
      prescriptionId: selectedPrescriptionId,
      subtotal,
      discountType,
      discountValue: Number(discountValue) || 0,
      discountAmount,
      totalAmount,
      paymentMethod,
      amountPaid: paidAmount,
      balance,
      paymentReference,
    });

    setConfirmedSale(saleRecord);
    setCartItems([]);
    setSelectedCustomerId("");
    setSelectedPrescriptionId("");
    setDiscountValue("");
    setAmountPaid("");
    setPaymentReference("");
    setCheckoutError("");
    setFeedback({
      type: "success",
      title: `Sale ${saleRecord.transactionNumber} completed`,
      message: `Recorded ${formatCurrency(
        saleRecord.totalAmount
      )} via ${saleRecord.paymentMethod}. Stock levels updated.`,
    });
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-main-heading font-semibold text-body-text">
            Point of Sale (POS) & Checkout
          </h1>
          <p className="mt-1 text-body text-muted">
            Search medicines, build customer carts, link verified prescriptions,
            and process payments
          </p>
        </div>

        {sales.length > 0 && (
          <Button
            variant="secondary"
            icon={<Receipt />}
            onClick={() => navigate(`/receipt/${sales[0].transactionNumber}`)}
          >
            View Latest Receipt
          </Button>
        )}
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

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="POS Transactions (Session)"
          value={sales.length}
          description="Completed sales this shift"
          icon={Receipt}
          color="blue"
        />
        <StatCard
          title="Session Sales Total"
          value={formatCurrency(todaySalesTotal)}
          description="Total collected revenue"
          icon={Banknote}
          color="green"
        />
        <StatCard
          title="Current Cart"
          value={`${cartUnitsCount} units`}
          description={`Subtotal: ${formatCurrency(cartSubtotal)}`}
          icon={ShoppingCart}
          color="yellow"
        />
        <StatCard
          title="Verified Prescriptions"
          value={verifiedRxCount}
          description="Ready to link at checkout"
          icon={ShieldCheck}
          color="blue"
        />
      </div>

      {/* Main Two-Column POS Layout */}
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <PosCatalogPanel
            medicines={medicines}
            cartItems={cartItems}
            onAddMedicine={handleAddMedicine}
          />
        </div>

        <div className="xl:col-span-5">
          <PosCartAndCheckoutPanel
            cartItems={cartItems}
            medicines={medicines}
            customers={customers}
            prescriptions={prescriptions}
            selectedCustomerId={selectedCustomerId}
            onSelectCustomer={handleSelectCustomer}
            selectedPrescriptionId={selectedPrescriptionId}
            onSelectPrescription={handleSelectPrescription}
            onLoadPrescriptionItems={handleLoadPrescriptionItems}
            onUpdateQuantity={handleUpdateQuantity}
            onRemoveItem={handleRemoveItem}
            onClearCart={handleClearCart}
            discountType={discountType}
            onDiscountTypeChange={setDiscountType}
            discountValue={discountValue}
            onDiscountValueChange={setDiscountValue}
            paymentMethod={paymentMethod}
            onPaymentMethodChange={(method) => {
              setPaymentMethod(method);
              setCheckoutError("");
            }}
            amountPaid={amountPaid}
            onAmountPaidChange={(val) => {
              setAmountPaid(val);
              setCheckoutError("");
            }}
            paymentReference={paymentReference}
            onPaymentReferenceChange={setPaymentReference}
            onConfirmSale={handleConfirmSale}
            checkoutError={checkoutError}
          />
        </div>
      </div>

      {/* Sale Confirmation Modal */}
      {confirmedSale && (
        <SaleConfirmationModal
          key={confirmedSale.id}
          sale={confirmedSale}
          onClose={() => setConfirmedSale(null)}
        />
      )}
    </div>
  );
}
