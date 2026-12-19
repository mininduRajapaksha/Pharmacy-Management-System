function formatCurrency(amount) {
  return `LKR ${Number(amount || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function escapeHtml(text) {
  return String(text ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function escapePdfText(text) {
  return String(text ?? "")
    .replaceAll("\\", "\\\\")
    .replaceAll("(", "\\(")
    .replaceAll(")", "\\)")
    .replace(/[^\x20-\x7E]/g, " ");
}

/**
 * Opens an isolated print window containing only the formatted MediPharm Sales Receipt.
 */
export function printReceipt(sale) {
  if (!sale) return;

  const printWindow = window.open("", "_blank", "width=820,height=900");
  if (!printWindow) {
    window.print();
    return;
  }

  const itemRows = sale.items
    .map(
      (item) => `
      <tr>
        <td>${escapeHtml(item.name)}</td>
        <td style="text-align:center;">${item.quantity}</td>
        <td style="text-align:right;">${escapeHtml(formatCurrency(item.unitPrice))}</td>
        <td style="text-align:right;font-weight:600;">${escapeHtml(formatCurrency(item.lineTotal))}</td>
      </tr>`
    )
    .join("");

  printWindow.document.write(`<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>MediPharm Receipt - ${escapeHtml(sale.transactionNumber)}</title>
    <style>
      @page { size: auto; margin: 14mm; }
      body { font-family: Inter, Arial, sans-serif; color: #334155; margin: 0; padding: 24px; background: #ffffff; }
      .receipt { max-width: 640px; margin: 0 auto; border: 1px solid #E2E8F0; border-radius: 10px; padding: 28px; }
      .brand { text-align: center; border-bottom: 1px solid #E2E8F0; padding-bottom: 16px; }
      .brand h1 { margin: 0; font-size: 20px; color: #1D4ED8; letter-spacing: 0.4px; }
      .brand p { margin: 4px 0 0; font-size: 12px; color: #64748B; }
      .title { text-align: center; font-size: 13px; font-weight: 700; letter-spacing: 1.5px; margin: 16px 0; color: #334155; }
      .meta { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 24px; font-size: 12px; margin-bottom: 18px; }
      .meta-row { display: flex; justify-content: space-between; gap: 8px; }
      .meta-label { color: #64748B; }
      .meta-value { font-weight: 600; color: #334155; }
      table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 13px; }
      th { background: #F1F5F9; color: #334155; font-size: 12px; text-align: left; padding: 10px 8px; border-top: 1px solid #E2E8F0; border-bottom: 1px solid #E2E8F0; }
      td { padding: 10px 8px; border-bottom: 1px solid #E2E8F0; }
      .totals { margin-top: 16px; border-top: 1px solid #E2E8F0; padding-top: 12px; font-size: 13px; }
      .total-row { display: flex; justify-content: space-between; margin-bottom: 6px; }
      .grand-total { font-size: 16px; font-weight: 700; color: #2563EB; border-top: 1px solid #E2E8F0; padding-top: 8px; margin-top: 8px; }
      .footer { text-align: center; margin-top: 24px; border-top: 1px dashed #CBD5E1; padding-top: 16px; font-size: 12px; color: #64748B; }
    </style>
  </head>
  <body>
    <div class="receipt">
      <div class="brand">
        <h1>MEDIPHARM PHARMACY</h1>
        <p>No. 42, Galle Road, Colombo 03, Sri Lanka</p>
        <p>Tel: +94 11 234 5678 | Email: support@medipharm.lk</p>
      </div>
      <div class="title">SALES RECEIPT</div>
      <div class="meta">
        <div class="meta-row"><span class="meta-label">Transaction ID:</span><span class="meta-value">${escapeHtml(sale.transactionNumber)}</span></div>
        <div class="meta-row"><span class="meta-label">Date & Time:</span><span class="meta-value">${escapeHtml(sale.timestamp)}</span></div>
        <div class="meta-row"><span class="meta-label">Invoice No:</span><span class="meta-value">${escapeHtml(sale.invoiceId)}</span></div>
        <div class="meta-row"><span class="meta-label">Customer:</span><span class="meta-value">${escapeHtml(sale.customerName)}</span></div>
        <div class="meta-row"><span class="meta-label">Linked Rx:</span><span class="meta-value">${escapeHtml(sale.prescriptionReference || "OTC / None")}</span></div>
        <div class="meta-row"><span class="meta-label">Payment Status:</span><span class="meta-value">Paid</span></div>
      </div>
      <table>
        <thead>
          <tr>
            <th>Medicine Name</th>
            <th style="text-align:center;">Qty</th>
            <th style="text-align:right;">Unit Price</th>
            <th style="text-align:right;">Total</th>
          </tr>
        </thead>
        <tbody>${itemRows}</tbody>
      </table>
      <div class="totals">
        <div class="total-row"><span>Subtotal</span><span>${escapeHtml(formatCurrency(sale.subtotal))}</span></div>
        <div class="total-row"><span>Discount</span><span>- ${escapeHtml(formatCurrency(sale.discountAmount))}</span></div>
        <div class="total-row grand-total"><span>Total Amount</span><span>${escapeHtml(formatCurrency(sale.totalAmount))}</span></div>
        <div class="total-row" style="margin-top:10px;"><span>Payment Method</span><span>${escapeHtml(sale.paymentMethod)}${sale.paymentReference ? ` (${escapeHtml(sale.paymentReference)})` : ""}</span></div>
        <div class="total-row"><span>Amount Paid</span><span>${escapeHtml(formatCurrency(sale.amountPaid))}</span></div>
        <div class="total-row"><span>Balance / Change</span><span>${escapeHtml(formatCurrency(sale.balance))}</span></div>
      </div>
      <div class="footer">
        <strong>Thank you for choosing MediPharm!</strong><br/>
        Please keep this receipt for your records and returns.
      </div>
    </div>
  </body>
</html>`);

  printWindow.document.close();
  printWindow.focus();
  printWindow.print();
}

/**
 * Generates a standalone valid PDF (PDF 1.4) receipt and triggers direct file download.
 */
export function downloadReceiptPdf(sale) {
  if (!sale) return;

  const commands = [];
  const addText = (font, size, x, y, text) => {
    commands.push(
      `BT /${font} ${size} Tf 1 0 0 1 ${x} ${y} Tm (${escapePdfText(text)}) Tj ET`
    );
  };
  const addLine = (x1, y1, x2, y2) => {
    commands.push(`0.75 w 0.85 0.88 0.92 RG ${x1} ${y1} m ${x2} ${y2} l S`);
  };

  let y = 780;
  addText("F2", 16, 185, y, "MEDIPHARM PHARMACY");
  y -= 18;
  addText("F1", 10, 155, y, "No. 42, Galle Road, Colombo 03, Sri Lanka");
  y -= 14;
  addText("F1", 10, 145, y, "Tel: +94 11 234 5678  |  Email: support@medipharm.lk");
  y -= 14;
  addLine(50, y, 545, y);
  y -= 22;

  addText("F2", 12, 245, y, "SALES RECEIPT");
  y -= 24;

  addText("F1", 10, 50, y, `Transaction ID: ${sale.transactionNumber}`);
  addText("F1", 10, 320, y, `Date & Time: ${sale.timestamp}`);
  y -= 16;
  addText("F1", 10, 50, y, `Invoice No:     ${sale.invoiceId}`);
  addText("F1", 10, 320, y, `Customer:    ${sale.customerName}`);
  y -= 16;
  addText(
    "F1",
    10,
    50,
    y,
    `Linked Rx:      ${sale.prescriptionReference || "None (OTC Sale)"}`
  );
  addText("F1", 10, 320, y, "Status:      Paid");
  y -= 14;
  addLine(50, y, 545, y);
  y -= 18;

  // Table header
  addText("F2", 10, 50, y, "Medicine Name");
  addText("F2", 10, 305, y, "Qty");
  addText("F2", 10, 365, y, "Unit Price");
  addText("F2", 10, 465, y, "Total");
  y -= 8;
  addLine(50, y, 545, y);
  y -= 16;

  sale.items.forEach((item) => {
    if (y < 140) return;
    const name =
      item.name.length > 38 ? `${item.name.slice(0, 35)}...` : item.name;
    addText("F1", 10, 50, y, name);
    addText("F1", 10, 308, y, String(item.quantity));
    addText("F1", 10, 365, y, formatCurrency(item.unitPrice));
    addText("F2", 10, 465, y, formatCurrency(item.lineTotal));
    y -= 18;
  });

  y -= 4;
  addLine(50, y, 545, y);
  y -= 18;

  addText("F1", 10, 340, y, "Subtotal:");
  addText("F1", 10, 465, y, formatCurrency(sale.subtotal));
  y -= 16;
  addText("F1", 10, 340, y, "Discount:");
  addText("F1", 10, 465, y, `- ${formatCurrency(sale.discountAmount)}`);
  y -= 12;
  addLine(340, y, 545, y);
  y -= 18;

  addText("F2", 12, 340, y, "Total Amount:");
  addText("F2", 12, 455, y, formatCurrency(sale.totalAmount));
  y -= 24;

  addText(
    "F1",
    10,
    50,
    y,
    `Payment Method: ${sale.paymentMethod}${
      sale.paymentReference ? ` (${sale.paymentReference})` : ""
    }`
  );
  y -= 16;
  addText("F1", 10, 50, y, `Amount Paid:    ${formatCurrency(sale.amountPaid)}`);
  y -= 16;
  addText("F1", 10, 50, y, `Balance/Change: ${formatCurrency(sale.balance)}`);
  y -= 24;

  addLine(50, y, 545, y);
  y -= 20;
  addText("F2", 10, 195, y, "Thank you for choosing MediPharm!");
  y -= 14;
  addText(
    "F1",
    9,
    170,
    y,
    "Please keep this receipt for your records and returns."
  );

  const streamContent = commands.join("\n");
  const encoder = new TextEncoder();
  const streamBytes = encoder.encode(streamContent).length;

  const objects = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n",
    "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n",
    `6 0 obj\n<< /Length ${streamBytes} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
  ];

  let pdf = "%PDF-1.4\n";
  const offsets = [0];

  objects.forEach((obj) => {
    offsets.push(encoder.encode(pdf).length);
    pdf += obj;
  });

  const xrefOffset = encoder.encode(pdf).length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  offsets.slice(1).forEach((offset) => {
    pdf += `${String(offset).padStart(10, "0")} 00000 n \n`;
  });
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  const blob = new Blob([pdf], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `MediPharm-Receipt-${sale.transactionNumber}.pdf`;
  anchor.click();
  URL.revokeObjectURL(url);
}
