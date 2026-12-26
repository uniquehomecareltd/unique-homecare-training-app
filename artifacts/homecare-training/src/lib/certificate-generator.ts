import { jsPDF } from "jspdf";
import logoUrl from "@assets/Unique_logo_nov_1780934385763.png";

export interface CertificateOptions {
  learnerName: string;
  courseTitle: string;
  completionDate: string;
  renewalDate?: string | null;
  quizScore?: number | null;
  jobTitle?: string | null;
  /** Required so callers cannot issue local certificates for external-route courses. */
  deliveryMode: string;
  /** Optional metadata for CQC issued-certificate audit trail. */
  staffUserId?: number;
  courseId?: number;
  completedAtIso?: string | null;
}

const TEAL      = "#0D9488";
const TEAL_DARK = "#0F766E";
const ORANGE    = "#F97316";
const ORANGE_LIGHT = "#FFF7ED";
const DARK      = "#1E293B";
const MID       = "#64748B";
const LIGHT     = "#F8FAFC";

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload  = () => resolve(img);
    img.onerror = reject;
    img.src     = src;
  });
}

export async function generateCertificate(opts: CertificateOptions): Promise<void> {
  if (opts.deliveryMode === "external") {
    throw new Error("External courses need the official provider certificate; no local certificate is issued.");
  }
  const logo = await loadImage(logoUrl).catch(() => null);

  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const W = 297;
  const H = 210;

  // ── Background ──────────────────────────────────────────────────────────
  doc.setFillColor(LIGHT);
  doc.rect(0, 0, W, H, "F");

  // ── Outer decorative border (teal thick) ────────────────────────────────
  doc.setDrawColor(TEAL);
  doc.setLineWidth(3);
  doc.rect(8, 8, W - 16, H - 16);

  // ── Inner border (thin orange) ───────────────────────────────────────────
  doc.setDrawColor(ORANGE);
  doc.setLineWidth(0.6);
  doc.rect(11, 11, W - 22, H - 22);

  // ── Top accent bar ───────────────────────────────────────────────────────
  doc.setFillColor(TEAL);
  doc.rect(8, 8, W - 16, 26, "F");

  // ── Bottom accent bar ────────────────────────────────────────────────────
  doc.setFillColor(TEAL_DARK);
  doc.rect(8, H - 30, W - 16, 22, "F");

  // ── Decorative corner squares ────────────────────────────────────────────
  const sq = 6;
  doc.setFillColor(ORANGE);
  doc.rect(13, 13, sq, sq, "F");
  doc.rect(W - 13 - sq, 13, sq, sq, "F");
  doc.rect(13, H - 13 - sq, sq, sq, "F");
  doc.rect(W - 13 - sq, H - 13 - sq, sq, sq, "F");

  // ── Logo (top-left of header bar) ────────────────────────────────────────
  if (logo) {
    const logoH = 18;
    const logoW = (logo.naturalWidth / logo.naturalHeight) * logoH;
    doc.addImage(logo, "PNG", 16, 11, logoW, logoH);
  }

  // ── Organisation name in top bar (centred) ───────────────────────────────
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor("#FFFFFF");
  doc.text("UNIQUE HOMECARE", W / 2, 24, { align: "center" });

  // ── "Certificate of Completion" headline ─────────────────────────────────
  doc.setFont("times", "bold");
  doc.setFontSize(30);
  doc.setTextColor(TEAL_DARK);
  doc.text("Certificate of Knowledge Completion", W / 2, 54, { align: "center" });

  // ── Thin divider below headline ──────────────────────────────────────────
  doc.setDrawColor(ORANGE);
  doc.setLineWidth(1);
  doc.line(70, 59, W - 70, 59);

  // ── "This certifies that" ────────────────────────────────────────────────
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(MID);
  doc.text("This is to certify that", W / 2, 71, { align: "center" });

  // ── Learner name ─────────────────────────────────────────────────────────
  doc.setFont("times", "bolditalic");
  doc.setFontSize(28);
  doc.setTextColor(DARK);
  doc.text(opts.learnerName, W / 2, 87, { align: "center" });

  // ── Name underline ───────────────────────────────────────────────────────
  const nameWidth = doc.getTextWidth(opts.learnerName);
  doc.setDrawColor(TEAL);
  doc.setLineWidth(0.5);
  doc.line(W / 2 - nameWidth / 2 - 4, 90, W / 2 + nameWidth / 2 + 4, 90);

  // ── Job title ────────────────────────────────────────────────────────────
  if (opts.jobTitle) {
    doc.setFont("helvetica", "italic");
    doc.setFontSize(10);
    doc.setTextColor(MID);
    doc.text(opts.jobTitle, W / 2, 98, { align: "center" });
  }

  // ── "has successfully completed" ─────────────────────────────────────────
  const completedY = opts.jobTitle ? 107 : 100;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(MID);
  doc.text("has successfully completed the course", W / 2, completedY, { align: "center" });

  // ── Course title ─────────────────────────────────────────────────────────
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(TEAL_DARK);
  const maxTitleWidth = 200;
  const titleLines = doc.splitTextToSize(opts.courseTitle, maxTitleWidth) as string[];
  const titleY = completedY + 10;
  doc.text(titleLines, W / 2, titleY, { align: "center" });

  // ── Completion date — prominent central block ─────────────────────────────
  const dateBlockY = titleY + titleLines.length * 7 + 6;

  // Completion date box
  const boxW = opts.renewalDate ? 118 : 80;
  const boxX = W / 2 - boxW / 2;
  doc.setFillColor("#F0FDFA");
  doc.setDrawColor(TEAL);
  doc.setLineWidth(0.5);
  doc.roundedRect(boxX, dateBlockY, boxW, opts.renewalDate ? 16 : 12, 2, 2, "FD");

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(MID);

  if (opts.renewalDate) {
    doc.text(`Date of Completion:`, boxX + 6, dateBlockY + 6);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(DARK);
    doc.text(opts.completionDate, boxX + 48, dateBlockY + 6);

    doc.setFont("helvetica", "normal");
    doc.setTextColor(MID);
    doc.text(`Renewal Due:`, boxX + 6, dateBlockY + 12.5);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(ORANGE);
    doc.text(opts.renewalDate, boxX + 48, dateBlockY + 12.5);
  } else {
    doc.text("Date of Completion:", boxX + 6, dateBlockY + 5);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(DARK);
    doc.text(opts.completionDate, W / 2, dateBlockY + 10, { align: "center" });
  }

  // ── Score badge (if available) ────────────────────────────────────────────
  if (opts.quizScore != null) {
    const badgeY = dateBlockY + (opts.renewalDate ? 22 : 18);
    const badgeText = `Knowledge Check Score: ${opts.quizScore}%`;
    const bW = doc.getTextWidth(badgeText) + 12;
    doc.setFillColor(ORANGE_LIGHT);
    doc.setDrawColor(ORANGE);
    doc.setLineWidth(0.5);
    doc.roundedRect(W / 2 - bW / 2, badgeY - 6, bW, 9, 2, 2, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(ORANGE);
    doc.text(badgeText, W / 2, badgeY, { align: "center" });
  }

  // ── Footer ───────────────────────────────────────────────────────────────
  const footerY = H - 18;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor("#FFFFFF");
  doc.text(`Issued: ${opts.completionDate}`, 18, footerY, { align: "left" });
  if (opts.jobTitle) {
    doc.text(opts.jobTitle, W - 18, footerY, { align: "right" });
  }
  const refNum = `UHC-${Date.now().toString(36).toUpperCase().slice(-8)}`;
  doc.setFontSize(7);
  doc.setTextColor(MID);
  doc.text(`Certificate No: ${refNum}`, W / 2, footerY, { align: "center" });

  doc.text(
    "Confirms online knowledge only. Not a Care Certificate award, an official Oliver McGowan certificate, or proof of practical competence.",
    W / 2, H - 10, { align: "center" }
  );

  // ── Save ─────────────────────────────────────────────────────────────────
  const safeName  = opts.learnerName.replace(/[^a-z0-9]/gi, "_");
  const safeTitle = opts.courseTitle.slice(0, 40).replace(/[^a-z0-9]/gi, "_");
  doc.save(`${safeName}_${safeTitle}_Certificate.pdf`);

  // ── Non-blocking CQC issuance audit log ──────────────────────────────────
  if (opts.courseId && opts.courseId > 0) {
    fetch("/api/governance/certificates/log", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        staffUserId: opts.staffUserId,
        courseId: opts.courseId,
        quizScore: opts.quizScore ?? null,
        completedAt: opts.completedAtIso ?? null,
        certificateType: "knowledge_pdf",
      }),
    }).catch(() => undefined);
  }
}
