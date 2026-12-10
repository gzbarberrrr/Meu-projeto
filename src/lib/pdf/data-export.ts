import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";

/**
 * Versão legível de "Exportar os meus dados": as mesmas secções do ficheiro JSON,
 * registo a registo. Os nomes dos campos são os da base de dados (o JSON é a cópia completa).
 */

export interface DataExportText {
  title: string;
  intro: string;
  exportedAt: string;
  account: string;
  sectionTitle: (key: string) => string;
  count: (n: number) => string;
  empty: string;
  truncated: (shown: number, total: number) => string;
  fieldsNote: string;
  page: (n: number, total: number) => string;
}

export const MAX_ROWS_PER_SECTION = 200;
const MAX_VALUE = 600;

const A4 = { w: 595.28, h: 841.89 };
const M = 50;
const INK = rgb(0.13, 0.13, 0.16);
const MUTED = rgb(0.38, 0.38, 0.42);
const ACCENT = rgb(0.45, 0.22, 0.42);

const safe = (s: string) =>
  s
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/–|—/g, "-")
    .replace(/[\r\n\t]+/g, " ")
    .replace(/[^\x20-\x7E -ÿ•…€]/g, "");

/** Valor de um campo em texto: objetos e listas em JSON compacto, cortados se forem enormes. */
export function formatValue(v: unknown): string {
  if (v === null || v === undefined) return "-";
  const s = typeof v === "string" ? v : typeof v === "number" || typeof v === "boolean" ? String(v) : JSON.stringify(v);
  return s.length > MAX_VALUE ? `${s.slice(0, MAX_VALUE)}…` : s;
}

class Writer {
  pages: PDFPage[] = [];
  page!: PDFPage;
  y = 0;
  constructor(
    private doc: PDFDocument,
    public regular: PDFFont,
    public bold: PDFFont,
    public mono: PDFFont,
  ) {
    this.newPage();
  }
  newPage() {
    this.page = this.doc.addPage([A4.w, A4.h]);
    this.pages.push(this.page);
    this.y = A4.h - M;
  }
  ensure(h: number) {
    if (this.y - h < M + 20) this.newPage();
  }
  wrap(text: string, font: PDFFont, size: number, width: number) {
    const words = safe(text).split(" ");
    const lines: string[] = [];
    let line = "";
    for (const w of words) {
      const next = line ? `${line} ${w}` : w;
      if (font.widthOfTextAtSize(next, size) <= width) {
        line = next;
        continue;
      }
      if (line) lines.push(line);
      // Palavras sem espaços mais largas do que a linha (ex.: JSON) partem-se à força.
      let rest = w;
      while (font.widthOfTextAtSize(rest, size) > width) {
        let i = rest.length;
        while (i > 1 && font.widthOfTextAtSize(rest.slice(0, i), size) > width) i--;
        lines.push(rest.slice(0, i));
        rest = rest.slice(i);
      }
      line = rest;
    }
    if (line) lines.push(line);
    return lines;
  }
  text(text: string, o: { font?: PDFFont; size?: number; color?: ReturnType<typeof rgb>; indent?: number; gap?: number } = {}) {
    const font = o.font ?? this.regular;
    const size = o.size ?? 10.5;
    const indent = o.indent ?? 0;
    const lh = size * 1.35;
    for (const line of this.wrap(text, font, size, A4.w - 2 * M - indent)) {
      this.ensure(lh);
      this.page.drawText(line, { x: M + indent, y: this.y - size, size, font, color: o.color ?? INK });
      this.y -= lh;
    }
    this.y -= o.gap ?? 0;
  }
  field(name: string, value: string) {
    const label = `${safe(name)}: `;
    const size = 9.5;
    const w = this.mono.widthOfTextAtSize(label, size);
    const lines = this.wrap(value, this.regular, size, A4.w - 2 * M - 12 - w);
    const lh = size * 1.35;
    lines.forEach((line, i) => {
      this.ensure(lh);
      if (i === 0) this.page.drawText(label, { x: M + 12, y: this.y - size, size, font: this.mono, color: MUTED });
      this.page.drawText(line, { x: M + 12 + w, y: this.y - size, size, font: this.regular, color: INK });
      this.y -= lh;
    });
  }
}

export async function buildDataExportPdf(data: Record<string, unknown>, tx: DataExportText): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(safe(tx.title));
  doc.setCreator("NutriPhase");
  const w = new Writer(doc, await doc.embedFont(StandardFonts.Helvetica), await doc.embedFont(StandardFonts.HelveticaBold), await doc.embedFont(StandardFonts.Courier));

  w.text(tx.title, { font: w.bold, size: 20, color: ACCENT, gap: 6 });
  w.text(tx.intro, { gap: 4 });
  w.text(tx.exportedAt, { color: MUTED });
  w.text(tx.fieldsNote, { color: MUTED, gap: 12 });

  const account = data.account as Record<string, unknown> | undefined;
  w.text(tx.account, { font: w.bold, size: 14, color: ACCENT, gap: 4 });
  for (const [k, v] of Object.entries(account ?? {})) w.field(k, formatValue(v));
  w.y -= 10;

  for (const [key, value] of Object.entries(data)) {
    if (key === "account" || key === "exported_at" || !Array.isArray(value)) continue;
    const rows = value as Record<string, unknown>[];
    w.ensure(60);
    w.text(tx.sectionTitle(key), { font: w.bold, size: 14, color: ACCENT });
    w.text(rows.length ? tx.count(rows.length) : tx.empty, { color: MUTED, gap: 4 });
    rows.slice(0, MAX_ROWS_PER_SECTION).forEach((row, i) => {
      if (i > 0) w.y -= 5;
      for (const [k, v] of Object.entries(row)) w.field(k, formatValue(v));
    });
    if (rows.length > MAX_ROWS_PER_SECTION) w.text(tx.truncated(MAX_ROWS_PER_SECTION, rows.length), { color: MUTED });
    w.y -= 12;
  }

  w.pages.forEach((p, i) =>
    p.drawText(safe(tx.page(i + 1, w.pages.length)), { x: M, y: M - 20, size: 9, font: w.regular, color: MUTED }),
  );
  return doc.save();
}
