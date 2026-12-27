import { jsPDF } from "jspdf";

export interface MatrixExportRow {
  staffId: number;
  staffName: string;
  role: string;
  courseId: number;
  courseTitle: string;
  status: string;
  knowledgeCompletionDate: string;
  practicalSignOffDate: string;
  practicalAssessor: string;
  retakeRequired: boolean;
  renewalExpiryDate: string;
}

export interface MatrixExportPayload {
  organisation: string;
  exportedAt: string;
  staffCount: number;
  courseCount: number;
  rows: MatrixExportRow[];
}

export function generateTrainingMatrixPdf(payload: MatrixExportPayload): void {
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const pageWidth = 297;
  const pageHeight = 210;
  const marginX = 10;
  const headerBottomY = 26;
  const footerTopY = pageHeight - 12;
  const rowHeight = 6.5;

  const columns = [
    { label: "Staff Name", width: 34 },
    { label: "Role", width: 28 },
    { label: "Course Title", width: 65 },
    { label: "Status", width: 28 },
    { label: "Knowledge Date", width: 24 },
    { label: "Practical Date", width: 24 },
    { label: "Assessor", width: 30 },
    { label: "Retake", width: 16 },
    { label: "Renewal / Expiry", width: 28 },
  ];

  const drawPageHeader = () => {
    doc.setFillColor("#0D9488");
    doc.rect(0, 0, pageWidth, 16, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor("#FFFFFF");
    doc.text(`${payload.organisation} — Full Training Matrix`, marginX, 10.5);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.text(
      `Exported: ${payload.exportedAt}  |  Active staff: ${payload.staffCount}  |  Published courses: ${payload.courseCount}`,
      pageWidth - marginX,
      10.5,
      { align: "right" },
    );

    // Table header row
    let x = marginX;
    doc.setFillColor("#F1F5F9");
    doc.rect(marginX, 19, pageWidth - marginX * 2, 7, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor("#1E293B");
    for (const col of columns) {
      doc.text(col.label, x + 1.5, 23.8);
      x += col.width;
    }
  };

  drawPageHeader();
  let y = headerBottomY;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.2);

  payload.rows.forEach((row, index) => {
    if (y + rowHeight > footerTopY) {
      doc.addPage("a4", "landscape");
      drawPageHeader();
      y = headerBottomY;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.2);
    }

    if (index % 2 === 1) {
      doc.setFillColor("#F8FAFC");
      doc.rect(marginX, y, pageWidth - marginX * 2, rowHeight, "F");
    }

    const values = [
      row.staffName,
      row.role,
      row.courseTitle,
      row.status,
      row.knowledgeCompletionDate || "—",
      row.practicalSignOffDate || "—",
      row.practicalAssessor || "—",
      row.retakeRequired ? "Yes" : "No",
      row.renewalExpiryDate || "—",
    ];

    let x = marginX;
    values.forEach((val, colIdx) => {
      const col = columns[colIdx];
      const text = doc.splitTextToSize(String(val), col.width - 3)[0] ?? "";
      if (colIdx === 3 && row.retakeRequired) {
        doc.setTextColor("#C2410C");
      } else {
        doc.setTextColor("#1E293B");
      }
      doc.text(text, x + 1.5, y + 4.4);
      x += col.width;
    });

    doc.setDrawColor("#E2E8F0");
    doc.setLineWidth(0.15);
    doc.line(marginX, y + rowHeight, pageWidth - marginX, y + rowHeight);
    y += rowHeight;
  });

  // Add page numbers & footer to every page
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor("#64748B");
    doc.text(
      `${payload.organisation} — CQC Training Matrix Export (${payload.exportedAt})`,
      marginX,
      pageHeight - 6,
    );
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - marginX, pageHeight - 6, { align: "right" });
  }

  const todayIso = new Date().toISOString().slice(0, 10);
  doc.save(`unique-homecare-training-matrix-${todayIso}.pdf`);
}
