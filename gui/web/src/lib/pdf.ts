import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import type { FieldKey } from "@/lib/api";
import { FIELD_LABELS } from "@/lib/labels";

export interface PdfPlaceRow {
  name?: string | null;
  email?: string | null;
  phone?: string | null;
  website?: string | null;
  city?: string | null;
  state?: string | null;
  address?: string | null;
  category?: string | null;
  maps_url?: string | null;
  place_id?: string | null;
  country?: string | null;
  [key: string]: string | null | undefined;
}

export function downloadLeadsPdf(opts: {
  title: string;
  categoryLabel: string;
  places: PdfPlaceRow[];
  columns: FieldKey[];
}) {
  const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
  const margin = 36;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text(opts.title, margin, 40);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(90);
  doc.text(
    `${opts.categoryLabel} · ${opts.places.length} businesses · ${new Date().toLocaleString()}`,
    margin,
    58,
  );
  doc.setTextColor(0);

  const keys = opts.columns.filter((k) => k in FIELD_LABELS);
  const head = [keys.map((k) => FIELD_LABELS[k].title)];
  const body = opts.places.map((p) =>
    keys.map((k) => {
      const value = p[k];
      return value?.toString().trim() || "—";
    }),
  );

  autoTable(doc, {
    startY: 72,
    head,
    body,
    styles: {
      fontSize: 8,
      cellPadding: 4,
      overflow: "linebreak",
      valign: "middle",
    },
    headStyles: {
      fillColor: [30, 127, 114],
      textColor: 255,
      fontStyle: "bold",
    },
    alternateRowStyles: {
      fillColor: [245, 248, 250],
    },
    margin: { left: margin, right: margin },
  });

  const stamp = new Date().toISOString().slice(0, 10);
  const slug = opts.categoryLabel.toLowerCase().replace(/\s+/g, "-");
  doc.save(`leadmap-${slug}-${stamp}.pdf`);
}
