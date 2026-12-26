export const PHARMACY_MEDICINES_CATALOG = [
  {
    id: "MED-001",
    code: "AMX-500",
    name: "Amoxicillin 500mg Capsule",
    category: "Antibiotics",
    unitPrice: 35.0,
    availableStock: 45,
    prescriptionRequired: true,
  },
  {
    id: "MED-002",
    code: "PCM-500",
    name: "Paracetamol 500mg Tablet",
    category: "Analgesics",
    unitPrice: 10.0,
    availableStock: 320,
    prescriptionRequired: false,
  },
  {
    id: "MED-003",
    code: "MTF-500",
    name: "Metformin 500mg Tablet",
    category: "Antidiabetics",
    unitPrice: 18.0,
    availableStock: 180,
    prescriptionRequired: true,
  },
  {
    id: "MED-004",
    code: "ATV-020",
    name: "Atorvastatin 20mg Tablet",
    category: "Cardiovascular",
    unitPrice: 42.0,
    availableStock: 95,
    prescriptionRequired: true,
  },
  {
    id: "MED-005",
    code: "OMP-020",
    name: "Omeprazole 20mg Capsule",
    category: "Gastrointestinal",
    unitPrice: 28.0,
    availableStock: 140,
    prescriptionRequired: true,
  },
  {
    id: "MED-006",
    code: "CTZ-010",
    name: "Cetirizine 10mg Tablet",
    category: "Antihistamines",
    unitPrice: 15.0,
    availableStock: 260,
    prescriptionRequired: false,
  },
  {
    id: "MED-007",
    code: "AZT-500",
    name: "Azithromycin 500mg Tablet",
    category: "Antibiotics",
    unitPrice: 110.0,
    availableStock: 64,
    prescriptionRequired: true,
  },
  {
    id: "MED-008",
    code: "SLB-100",
    name: "Salbutamol Inhaler 100mcg",
    category: "Respiratory",
    unitPrice: 850.0,
    availableStock: 22,
    prescriptionRequired: true,
  },
];

export const RESPONSIBLE_PHARMACISTS = [
  {
    value: "Dr. Dhanushan Oditha (SLMC-4421)",
    label: "Dr. Dhanushan Oditha — SLMC-4421",
  },
  {
    value: "Dr. Kavindi Senanayake (SLMC-5108)",
    label: "Dr. Kavindi Senanayake — SLMC-5108",
  },
  {
    value: "Dr. Nirmal Senevirathna (SLMC-3890)",
    label: "Dr. Nirmal Senevirathna — SLMC-3890",
  },
];

// Inline SVG prescription preview used as a sample uploaded prescription scan
function createSamplePrescriptionPreview(refNo, doctor, patient, date, medicines) {
  const lines = medicines
    .map(
      (item, idx) =>
        `<text x="36" y="${210 + idx * 28}" font-family="Inter, Arial, sans-serif" font-size="13" fill="#334155">${idx + 1}. ${item.medicineName} — Qty: ${item.quantity} (${item.dosage})</text>`
    )
    .join("");

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="560" height="380" viewBox="0 0 560 380">
    <rect width="560" height="380" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2" rx="8"/>
    <rect x="0" y="0" width="560" height="64" fill="#EFF6FF" rx="8"/>
    <text x="28" y="30" font-family="Inter, Arial, sans-serif" font-size="16" font-weight="700" fill="#1D4ED8">MEDICAL PRESCRIPTION SCAN</text>
    <text x="28" y="50" font-family="Inter, Arial, sans-serif" font-size="12" fill="#64748B">Ref: ${refNo}  |  Issued: ${date}</text>
    <text x="28" y="96" font-family="Inter, Arial, sans-serif" font-size="13" font-weight="600" fill="#334155">Prescribing Physician: ${doctor}</text>
    <text x="28" y="120" font-family="Inter, Arial, sans-serif" font-size="13" fill="#334155">Patient: ${patient}</text>
    <line x1="28" y1="142" x2="532" y2="142" stroke="#E2E8F0" stroke-width="1.5"/>
    <text x="28" y="175" font-family="Inter, Arial, sans-serif" font-size="22" font-weight="700" fill="#2563EB">Rx</text>
    ${lines}
    <line x1="28" y1="322" x2="532" y2="322" stroke="#E2E8F0" stroke-width="1.5"/>
    <text x="28" y="350" font-family="Inter, Arial, sans-serif" font-size="12" fill="#64748B">Authorized Physician Signature: ${doctor}</text>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const INITIAL_CUSTOMERS = [
  {
    id: "CUS-0001",
    name: "Nimal Perera",
    contactNumber: "0771234567",
    email: "nimal@example.com",
    address: "42 Galle Road, Colombo 03",
    registeredDate: "2025-01-12",
    status: "Active",
    notes: "Penicillin allergy reported. Prefers evening pickup.",
    purchaseHistory: [
      {
        invoiceId: "INV-2025-0142",
        date: "2025-12-08",
        itemsCount: 3,
        totalAmount: 1850,
        paymentMethod: "Card",
      },
      {
        invoiceId: "INV-2025-0098",
        date: "2025-11-19",
        itemsCount: 2,
        totalAmount: 940,
        paymentMethod: "Cash",
      },
      {
        invoiceId: "INV-2025-0041",
        date: "2025-10-03",
        itemsCount: 5,
        totalAmount: 3420,
        paymentMethod: "Cash",
      },
    ],
  },
  {
    id: "CUS-0002",
    name: "Kasun Fernando",
    contactNumber: "0714567890",
    email: "kasun@example.com",
    address: "18 Kandy Road, Kadawatha",
    registeredDate: "2025-02-04",
    status: "Active",
    notes: "Regular diabetic medication refill every month.",
    purchaseHistory: [
      {
        invoiceId: "INV-2025-0136",
        date: "2025-12-04",
        itemsCount: 4,
        totalAmount: 2640,
        paymentMethod: "Card",
      },
      {
        invoiceId: "INV-2025-0077",
        date: "2025-11-02",
        itemsCount: 2,
        totalAmount: 1180,
        paymentMethod: "Cash",
      },
    ],
  },
  {
    id: "CUS-0003",
    name: "Amaya Silva",
    contactNumber: "0768901234",
    email: "amaya@example.com",
    address: "75 Negombo Road, Wattala",
    registeredDate: "2025-03-19",
    status: "Inactive",
    notes: "Sulfa drug sensitivity.",
    purchaseHistory: [
      {
        invoiceId: "INV-2025-0029",
        date: "2025-07-15",
        itemsCount: 1,
        totalAmount: 650,
        paymentMethod: "Cash",
      },
    ],
  },
  {
    id: "CUS-0004",
    name: "Sumith Jayawardena",
    contactNumber: "0752345678",
    email: "sumith@example.com",
    address: "102 High Level Rd, Nugegoda",
    registeredDate: "2025-05-08",
    status: "Active",
    notes: "",
    purchaseHistory: [
      {
        invoiceId: "INV-2025-0149",
        date: "2025-12-10",
        itemsCount: 3,
        totalAmount: 2150,
        paymentMethod: "Card",
      },
    ],
  },
  {
    id: "CUS-0005",
    name: "Dilani Wickramasinghe",
    contactNumber: "0779087654",
    email: "dilani@example.com",
    address: "15 Temple Lane, Maharagama",
    registeredDate: "2026-12-03",
    status: "Active",
    notes: "Asthma inhaler prescription on file.",
    purchaseHistory: [
      {
        invoiceId: "INV-2026-0011",
        date: "2026-12-06",
        itemsCount: 2,
        totalAmount: 1150,
        paymentMethod: "Cash",
      },
    ],
  },
  {
    id: "CUS-0006",
    name: "Ruwan Bandara",
    contactNumber: "0723456789",
    email: "ruwan@example.com",
    address: "88 Peradeniya Rd, Kandy",
    registeredDate: "2026-12-11",
    status: "Active",
    notes: "",
    purchaseHistory: [],
  },
  {
    id: "CUS-0007",
    name: "Tharushi Gamage",
    contactNumber: "0774411223",
    email: "tharushi@example.com",
    address: "29 Horton Place, Colombo 07",
    registeredDate: "2026-12-14",
    status: "Active",
    notes: "No known drug allergies.",
    purchaseHistory: [
      {
        invoiceId: "INV-2026-0018",
        date: "2026-12-14",
        itemsCount: 2,
        totalAmount: 780,
        paymentMethod: "Card",
      },
    ],
  },
  {
    id: "CUS-0008",
    name: "Chamara Gunasekara",
    contactNumber: "0718822334",
    email: "chamara@example.com",
    address: "54 Main Street, Gampaha",
    registeredDate: "2025-09-22",
    status: "Inactive",
    notes: "Account deactivated on customer request.",
    purchaseHistory: [],
  },
];

const rx1Items = [
  {
    medicineId: "MED-003",
    medicineName: "Metformin 500mg Tablet",
    quantity: 30,
    dosage: "1 tablet twice daily after meals",
  },
  {
    medicineId: "MED-004",
    medicineName: "Atorvastatin 20mg Tablet",
    quantity: 30,
    dosage: "1 tablet at night",
  },
];

const rx2Items = [
  {
    medicineId: "MED-008",
    medicineName: "Salbutamol Inhaler 100mcg",
    quantity: 1,
    dosage: "2 puffs when needed for shortness of breath",
  },
  {
    medicineId: "MED-006",
    medicineName: "Cetirizine 10mg Tablet",
    quantity: 14,
    dosage: "1 tablet once daily at bedtime",
  },
];

const rx3Items = [
  {
    medicineId: "MED-007",
    medicineName: "Azithromycin 500mg Tablet",
    quantity: 5,
    dosage: "1 tablet daily for 5 days",
  },
  {
    medicineId: "MED-005",
    medicineName: "Omeprazole 20mg Capsule",
    quantity: 14,
    dosage: "1 capsule before breakfast",
  },
];

const rx4Items = [
  {
    medicineId: "MED-001",
    medicineName: "Amoxicillin 500mg Capsule",
    quantity: 21,
    dosage: "1 capsule every 8 hours for 7 days",
  },
];

export const INITIAL_PRESCRIPTIONS = [
  {
    id: "PRX-001",
    referenceNumber: "RX-2026-0101",
    customerId: "CUS-0002",
    customerName: "Kasun Fernando",
    customerContact: "0714567890",
    prescriptionDate: "2026-12-15",
    prescribingDoctor: "Dr. Rohan Wijeratne",
    status: "Pending",
    notes: "Monthly chronic care refill — verify Metformin and Atorvastatin quantities.",
    items: rx1Items,
    document: {
      name: "RX-2026-0101-scan.svg",
      type: "image/svg+xml",
      sizeLabel: "42 KB",
      previewUrl: createSamplePrescriptionPreview(
        "RX-2026-0101",
        "Dr. Rohan Wijeratne",
        "Kasun Fernando (CUS-0002)",
        "2026-12-15",
        rx1Items
      ),
    },
    verifiedBy: null,
    verifiedAt: null,
    verificationNotes: "",
    history: [
      {
        action: "Prescription Created",
        by: "Front Desk Staff",
        timestamp: "2026-12-15 09:40",
        detail: "Uploaded prescription scan RX-2026-0101-scan.svg",
      },
    ],
  },
  {
    id: "PRX-002",
    referenceNumber: "RX-2026-0102",
    customerId: "CUS-0005",
    customerName: "Dilani Wickramasinghe",
    customerContact: "0779087654",
    prescriptionDate: "2026-12-16",
    prescribingDoctor: "Dr. Anushka Samarasinghe",
    status: "Pending",
    notes: "Patient requested inhaler refill prior to POS checkout.",
    items: rx2Items,
    document: {
      name: "RX-2026-0102-inhaler.svg",
      type: "image/svg+xml",
      sizeLabel: "38 KB",
      previewUrl: createSamplePrescriptionPreview(
        "RX-2026-0102",
        "Dr. Anushka Samarasinghe",
        "Dilani Wickramasinghe (CUS-0005)",
        "2026-12-16",
        rx2Items
      ),
    },
    verifiedBy: null,
    verifiedAt: null,
    verificationNotes: "",
    history: [
      {
        action: "Prescription Created",
        by: "Front Desk Staff",
        timestamp: "2026-12-16 10:15",
        detail: "Added 2 prescribed items and uploaded document.",
      },
    ],
  },
  {
    id: "PRX-003",
    referenceNumber: "RX-2026-0098",
    customerId: "CUS-0004",
    customerName: "Sumith Jayawardena",
    customerContact: "0752345678",
    prescriptionDate: "2026-12-12",
    prescribingDoctor: "Dr. Malith De Silva",
    status: "Verified",
    notes: "Verified and cleared for POS dispensing.",
    items: rx3Items,
    document: {
      name: "RX-2026-0098-rx.svg",
      type: "image/svg+xml",
      sizeLabel: "40 KB",
      previewUrl: createSamplePrescriptionPreview(
        "RX-2026-0098",
        "Dr. Malith De Silva",
        "Sumith Jayawardena (CUS-0004)",
        "2026-12-12",
        rx3Items
      ),
    },
    verifiedBy: "Dr. Dhanushan Oditha (SLMC-4421)",
    verifiedAt: "2026-12-12 14:22",
    verificationNotes: "Dosage and duration confirmed against physician signature.",
    history: [
      {
        action: "Prescription Created",
        by: "Front Desk Staff",
        timestamp: "2026-12-12 14:05",
        detail: "Uploaded document and 2 medicines.",
      },
      {
        action: "Verified for Sale",
        by: "Dr. Dhanushan Oditha (SLMC-4421)",
        timestamp: "2026-12-12 14:22",
        detail: "Dosage and duration confirmed against physician signature.",
      },
    ],
  },
  {
    id: "PRX-004",
    referenceNumber: "RX-2026-0094",
    customerId: "CUS-0001",
    customerName: "Nimal Perera",
    customerContact: "0771234567",
    prescriptionDate: "2026-12-10",
    prescribingDoctor: "Dr. S. Karunaratne",
    status: "Rejected",
    notes: "Patient has documented penicillin allergy; Amoxicillin flagged.",
    items: rx4Items,
    document: {
      name: "RX-2026-0094-scan.svg",
      type: "image/svg+xml",
      sizeLabel: "36 KB",
      previewUrl: createSamplePrescriptionPreview(
        "RX-2026-0094",
        "Dr. S. Karunaratne",
        "Nimal Perera (CUS-0001)",
        "2026-12-10",
        rx4Items
      ),
    },
    verifiedBy: "Dr. Kavindi Senanayake (SLMC-5108)",
    verifiedAt: "2026-12-10 16:45",
    verificationNotes: "Rejected due to recorded Penicillin allergy on customer profile. Contact prescribing doctor for alternative antibiotic.",
    history: [
      {
        action: "Prescription Created",
        by: "Front Desk Staff",
        timestamp: "2026-12-10 16:20",
        detail: "Uploaded prescription scan.",
      },
      {
        action: "Rejected",
        by: "Dr. Kavindi Senanayake (SLMC-5108)",
        timestamp: "2026-12-10 16:45",
        detail: "Rejected due to recorded Penicillin allergy on customer profile.",
      },
    ],
  },
];

export const INITIAL_SALES = [
  {
    id: "SALE-20250142",
    transactionNumber: "TXN-2025-0142",
    invoiceId: "INV-2025-0142",
    date: "2025-12-08",
    timestamp: "2025-12-08 09:45",
    customerId: "CUS-0001",
    customerName: "Nimal Perera",
    cashierName: "Admin",
    prescriptionId: null,
    prescriptionReference: null,
    items: [
      {
        medicineId: "MED-002",
        code: "PCM-500",
        name: "Paracetamol 500mg Tablet",
        unitPrice: 10.0,
        quantity: 30,
        lineTotal: 300.0,
        prescriptionRequired: false,
      },
      {
        medicineId: "MED-006",
        code: "CTZ-010",
        name: "Cetirizine 10mg Tablet",
        unitPrice: 15.0,
        quantity: 20,
        lineTotal: 300.0,
        prescriptionRequired: false,
      },
      {
        medicineId: "MED-008",
        code: "SLB-100",
        name: "Salbutamol Inhaler 100mcg",
        unitPrice: 850.0,
        quantity: 2,
        lineTotal: 1700.0,
        prescriptionRequired: true,
      },
    ],
    subtotal: 2300.0,
    discountType: "fixed",
    discountValue: 450.0,
    discountAmount: 450.0,
    totalAmount: 1850.0,
    paymentMethod: "Card",
    amountPaid: 1850.0,
    balance: 0.0,
    paymentReference: "VISA **** 4821",
    status: "Completed",
  },
  {
    id: "SALE-20250136",
    transactionNumber: "TXN-2025-0136",
    invoiceId: "INV-2025-0136",
    date: "2025-12-04",
    timestamp: "2025-12-04 15:20",
    customerId: "CUS-0002",
    customerName: "Kasun Fernando",
    cashierName: "Pharmacy Man",
    prescriptionId: "PRX-001",
    prescriptionReference: "RX-2026-0101",
    items: [
      {
        medicineId: "MED-003",
        code: "MTF-500",
        name: "Metformin 500mg Tablet",
        unitPrice: 18.0,
        quantity: 60,
        lineTotal: 1080.0,
        prescriptionRequired: true,
      },
      {
        medicineId: "MED-004",
        code: "ATV-020",
        name: "Atorvastatin 20mg Tablet",
        unitPrice: 42.0,
        quantity: 30,
        lineTotal: 1260.0,
        prescriptionRequired: true,
      },
      {
        medicineId: "MED-002",
        code: "PCM-500",
        name: "Paracetamol 500mg Tablet",
        unitPrice: 10.0,
        quantity: 30,
        lineTotal: 300.0,
        prescriptionRequired: false,
      },
    ],
    subtotal: 2640.0,
    discountType: "fixed",
    discountValue: 0,
    discountAmount: 0,
    totalAmount: 2640.0,
    paymentMethod: "Cash",
    amountPaid: 3000.0,
    balance: 360.0,
    paymentReference: "",
    status: "Completed",
  },
  {
    id: "SALE-20250149",
    transactionNumber: "TXN-2025-0149",
    invoiceId: "INV-2025-0149",
    date: "2025-12-10",
    timestamp: "2025-12-10 11:10",
    customerId: "CUS-0004",
    customerName: "Sumith Jayawardena",
    cashierName: "Admin",
    prescriptionId: "PRX-003",
    prescriptionReference: "RX-2026-0098",
    items: [
      {
        medicineId: "MED-007",
        code: "AZT-500",
        name: "Azithromycin 500mg Tablet",
        unitPrice: 110.0,
        quantity: 10,
        lineTotal: 1100.0,
        prescriptionRequired: true,
      },
      {
        medicineId: "MED-005",
        code: "OMP-020",
        name: "Omeprazole 20mg Capsule",
        unitPrice: 28.0,
        quantity: 30,
        lineTotal: 840.0,
        prescriptionRequired: true,
      },
      {
        medicineId: "MED-006",
        code: "CTZ-010",
        name: "Cetirizine 10mg Tablet",
        unitPrice: 15.0,
        quantity: 14,
        lineTotal: 210.0,
        prescriptionRequired: false,
      },
    ],
    subtotal: 2150.0,
    discountType: "fixed",
    discountValue: 0,
    discountAmount: 0,
    totalAmount: 2150.0,
    paymentMethod: "Card",
    amountPaid: 2150.0,
    balance: 0.0,
    paymentReference: "MASTER **** 9012",
    status: "Completed",
  },
];
