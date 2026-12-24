import { getLeadStatusLabel, type Lead } from "@/lib/leads";
import {
  LEAD_TYPE_LABELS,
  PREFERRED_VISIT_SLOT_LABELS,
} from "@/lib/property-meta";

export type LeadExportScope = "filtered" | "all";
export type LeadExportFormat = "xlsx" | "csv";

const exportHeaders = [
  "Entry #",
  "Created At",
  "Status",
  "Lead Type",
  "Preferred Visit Date",
  "Preferred Visit Slot",
  "Full Name",
  "Phone",
  "Email",
  "Property Title",
  "Property ID",
  "Message",
  "Admin Notes",
  "Verified At",
] as const;

const unsafeSpreadsheetPrefix = /^[=+\-@\t\r\n＝＋－＠]/u;

function getExportValues(
  lead: Lead,
  sanitizeForCsv = false,
): (string | number)[] {
  return [
    lead.entry_no,
    lead.created_at,
    getLeadStatusLabel(lead.status),
    LEAD_TYPE_LABELS[lead.lead_type],
    lead.preferred_visit_date ?? "",
    lead.preferred_visit_slot
      ? PREFERRED_VISIT_SLOT_LABELS[lead.preferred_visit_slot]
      : "",
    lead.full_name,
    lead.phone,
    lead.email,
    lead.property_title,
    lead.property_id ?? "",
    lead.message,
    lead.admin_notes ?? "",
    lead.verified_at ?? "",
  ].map((value) => {
    const text = String(value);
    return sanitizeForCsv && unsafeSpreadsheetPrefix.test(text)
      ? `'${text}`
      : value;
  });
}

function createCsv(leads: Lead[]): string {
  const rows = [
    exportHeaders,
    ...leads.map((lead) => getExportValues(lead, true)),
  ];

  return (
    "\uFEFF" +
    rows
      .map((row) =>
        row
          .map((value) => `"${String(value).replaceAll('"', '""')}"`)
          .join(","),
      )
      .join("\r\n")
  );
}

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = "none";
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function createExcel(leads: Lead[]): Promise<Blob> {
  const ExcelJS = await import("exceljs");
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet("Leads");
  const widths = [12, 25, 16, 16, 22, 30, 24, 21, 30, 36, 38, 60, 45, 25];

  worksheet.addRow([...exportHeaders]);
  worksheet.getRow(1).font = {
    bold: true,
    color: { argb: "FFFFFFFF" },
  };
  worksheet.getRow(1).fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF315D4C" },
  };
  worksheet.getRow(1).alignment = { vertical: "middle", wrapText: true };
  worksheet.views = [{ state: "frozen", ySplit: 1 }];
  worksheet.autoFilter = {
    from: "A1",
    to: { row: leads.length + 1, column: exportHeaders.length },
  };

  for (const [index, width] of widths.entries()) {
    worksheet.getColumn(index + 1).width = width;
  }
  worksheet.getColumn(8).numFmt = "@";
  worksheet.getColumn(12).alignment = { vertical: "top", wrapText: true };
  worksheet.getColumn(13).alignment = { vertical: "top", wrapText: true };

  for (const lead of leads) {
    worksheet.addRow(getExportValues(lead));
  }

  const buffer = await workbook.xlsx.writeBuffer();
  return new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
}

export async function exportLeads(
  leads: Lead[],
  scope: LeadExportScope,
  format: LeadExportFormat,
): Promise<string> {
  const date = new Date().toISOString().slice(0, 10);
  const filename = `leads-${scope}-${date}.${format}`;
  const blob =
    format === "csv"
      ? new Blob([createCsv(leads)], { type: "text/csv;charset=utf-8" })
      : await createExcel(leads);

  downloadBlob(blob, filename);
  return filename;
}
