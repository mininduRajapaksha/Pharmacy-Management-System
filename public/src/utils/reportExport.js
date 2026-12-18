export function downloadCsv(filename, headers, rows) {
  const escapeCell = (cell) => `"${String(cell ?? "").replaceAll('"', '""')}"`;
  const csv = [headers, ...rows].map((row) => row.map(escapeCell).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function printReport(title, content) {
  const printWindow = window.open("", "_blank", "width=1100,height=800");
  if (!printWindow) return;
  printWindow.document.write(`<!doctype html><html><head><title>${title}</title><style>body{font-family:Arial,sans-serif;padding:32px;color:#1e293b}h1{font-size:24px}p{color:#64748b}table{border-collapse:collapse;width:100%;margin-top:24px}th,td{border:1px solid #cbd5e1;padding:10px;text-align:left;font-size:12px}th{background:#f1f5f9;text-transform:uppercase;font-size:10px}</style></head><body><h1>${title}</h1><p>Generated ${new Date().toLocaleString()}</p>${content}</body></html>`);
  printWindow.document.close();
  printWindow.focus();
  printWindow.print();
}
