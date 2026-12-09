import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { addDays, weekStart } from "@/lib/dates";
import type { Correlation, InsightDay } from "@/lib/insights/correlations";

/**
 * PDF "Resumo para o médico": 3 meses de registos, em texto e tabelas simples (secção 9.4).
 * Gerado no servidor, sem IA. Letras normalizadas (WinAnsi), por isso só caracteres latinos.
 */

export interface DoctorReportData {
  from: string;
  to: string;
  name: string | null;
  age: number | null;
  phase: string | null;
  hrt: string | null;
  days: (InsightDay & { period: boolean | null })[];
  weights: { date: string; weight: number }[];
  correlations: Correlation[];
}

export interface DoctorReportText {
  t: (key: string, values?: Record<string, string | number>) => string;
  phaseName: (phase: string) => string;
  symptomName: (symptom: string) => string;
  correlationText: (c: Correlation) => string;
  formatDate: (iso: string) => string;
  formatNumber: (n: number) => string;
  today: string;
}

const A4 = { w: 595.28, h: 841.89 };
const M = 50;
const INK = rgb(0.13, 0.13, 0.16);
const MUTED = rgb(0.38, 0.38, 0.42);
const ACCENT = rgb(0.45, 0.22, 0.42);

/** Tira caracteres que as letras normalizadas não têm (por exemplo emojis). */
const safe = (s: string) =>
  s
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/–|—/g, "-")
    .replace(/[^\x20-\x7E -ÿ•…€]/g, "");

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

export function doctorSummary(data: DoctorReportData) {
  const logged = data.days.filter((d) => d.sleep != null || d.energy != null || d.mood != null || d.symptoms.length);
  const symptomCounts = new Map<string, number>();
  for (const d of logged) for (const s of d.symptoms) symptomCounts.set(s, (symptomCounts.get(s) ?? 0) + 1);
  const moods = new Map<string, number>();
  for (const d of logged) if (d.mood) moods.set(d.mood, (moods.get(d.mood) ?? 0) + 1);
  const hf = logged.filter((d) => d.hotFlashes != null);
  const weeks = new Map<string, typeof logged>();
  for (const d of logged) {
    const w = weekStart(d.date);
    weeks.set(w, [...(weeks.get(w) ?? []), d]);
  }
  return {
    totalDays: data.days.length,
    loggedDays: logged.length,
    avgSleep: avg(logged.flatMap((d) => (d.sleep != null ? [d.sleep] : []))),
    avgEnergy: avg(logged.flatMap((d) => (d.energy != null ? [d.energy] : []))),
    moods: ["very_low", "low", "okay", "good", "great"].map((m) => ({ mood: m, days: moods.get(m) ?? 0 })).filter((m) => m.days),
    hotFlashesTotal: hf.reduce((a, d) => a + (d.hotFlashes ?? 0), 0),
    hotFlashesDays: hf.length,
    periodDays: data.days.filter((d) => d.period).length,
    alcoholDays: data.days.filter((d) => d.alcohol).length,
    caffeineDays: data.days.filter((d) => d.caffeine).length,
    symptoms: [...symptomCounts.entries()].sort((a, b) => b[1] - a[1]).map(([symptom, days]) => ({ symptom, days, percent: logged.length ? Math.round((days / logged.length) * 100) : 0 })),
    weeks: [...weeks.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([week, ds]) => ({
        week,
        days: ds.length,
        sleep: avg(ds.flatMap((d) => (d.sleep != null ? [d.sleep] : []))),
        energy: avg(ds.flatMap((d) => (d.energy != null ? [d.energy] : []))),
        hotFlashes: ds.some((d) => d.hotFlashes != null) ? ds.reduce((a, d) => a + (d.hotFlashes ?? 0), 0) : null,
      })),
  };
}

class Writer {
  page!: PDFPage;
  y = 0;
  pages: PDFPage[] = [];
  constructor(
    private doc: PDFDocument,
    private font: PDFFont,
    private bold: PDFFont,
  ) {
    this.addPage();
  }
  addPage() {
    this.page = this.doc.addPage([A4.w, A4.h]);
    this.pages.push(this.page);
    this.y = A4.h - M;
  }
  ensure(h: number) {
    if (this.y - h < M + 30) this.addPage();
  }
  /** Texto com quebra de linha automática. */
  text(s: string, opts: { size?: number; bold?: boolean; color?: ReturnType<typeof rgb>; gap?: number; indent?: number } = {}) {
    const size = opts.size ?? 11;
    const font = opts.bold ? this.bold : this.font;
    const width = A4.w - 2 * M - (opts.indent ?? 0);
    const words = safe(s).split(/\s+/);
    const lines: string[] = [];
    let line = "";
    for (const w of words) {
      const next = line ? `${line} ${w}` : w;
      if (font.widthOfTextAtSize(next, size) > width && line) {
        lines.push(line);
        line = w;
      } else line = next;
    }
    if (line) lines.push(line);
    for (const l of lines) {
      this.ensure(size * 1.4);
      this.page.drawText(l, { x: M + (opts.indent ?? 0), y: this.y - size, size, font, color: opts.color ?? INK });
      this.y -= size * 1.4;
    }
    this.y -= opts.gap ?? 4;
  }
  heading(s: string) {
    this.y -= 8;
    this.ensure(40);
    this.text(s, { size: 14, bold: true, color: ACCENT, gap: 6 });
  }
  row(cols: string[], widths: number[], bold = false) {
    const size = 10;
    this.ensure(size * 1.6);
    let x = M;
    cols.forEach((c, i) => {
      this.page.drawText(safe(c), { x, y: this.y - size, size, font: bold ? this.bold : this.font, color: INK });
      x += widths[i];
    });
    this.y -= size * 1.6;
  }
  bar(label: string, ratio: number) {
    const size = 10;
    this.ensure(18);
    this.page.drawText(safe(label), { x: M, y: this.y - size, size, font: this.font, color: INK });
    const x0 = M + 300;
    const w = A4.w - M - x0;
    this.page.drawRectangle({ x: x0, y: this.y - size, width: w, height: 8, color: rgb(0.9, 0.88, 0.9) });
    this.page.drawRectangle({ x: x0, y: this.y - size, width: Math.max(1, w * Math.min(1, ratio)), height: 8, color: ACCENT });
    this.y -= 18;
  }
}

export async function buildDoctorReport(data: DoctorReportData, tx: DoctorReportText): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(safe(tx.t("title")));
  doc.setProducer("NutriPhase");
  doc.setCreator("NutriPhase");
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const w = new Writer(doc, font, bold);
  const s = doctorSummary(data);
  const n1 = (v: number | null) => (v == null ? "-" : tx.formatNumber(Math.round(v * 10) / 10));

  w.text(tx.t("title"), { size: 20, bold: true, color: ACCENT, gap: 2 });
  w.text(tx.t("subtitle", { from: tx.formatDate(data.from), to: tx.formatDate(data.to) }), { color: MUTED, gap: 10 });

  w.heading(tx.t("patient"));
  if (data.name) w.text(tx.t("name", { name: data.name }));
  if (data.age) w.text(tx.t("age", { age: data.age }));
  if (data.phase) w.text(tx.t("phase", { phase: tx.phaseName(data.phase) }));
  w.text(tx.t("hrt", { hrt: tx.t(`hrtOptions.${data.hrt ?? "unknown"}`) }));

  w.heading(tx.t("overview"));
  w.text(tx.t("daysLogged", { days: s.loggedDays, total: s.totalDays }));
  if (s.avgSleep != null) w.text(tx.t("avgSleep", { value: n1(s.avgSleep) }));
  if (s.avgEnergy != null) w.text(tx.t("avgEnergy", { value: n1(s.avgEnergy) }));
  if (s.moods.length) w.text(tx.t("mood", { list: s.moods.map((m) => `${tx.t(`moodOptions.${m.mood}`)} (${m.days})`).join(", ") }));
  if (s.hotFlashesDays) w.text(tx.t("hotFlashes", { total: s.hotFlashesTotal, days: s.hotFlashesDays, avg: n1(s.hotFlashesTotal / s.hotFlashesDays) }));
  if (s.periodDays) w.text(tx.t("period", { days: s.periodDays }));
  if (s.alcoholDays || s.caffeineDays) w.text(tx.t("habits", { alcohol: s.alcoholDays, caffeine: s.caffeineDays }));
  if (data.weights.length >= 2) {
    const first = data.weights[0];
    const last = data.weights[data.weights.length - 1];
    w.text(tx.t("weight", { first: tx.formatNumber(first.weight), firstDate: tx.formatDate(first.date), last: tx.formatNumber(last.weight), lastDate: tx.formatDate(last.date) }));
  }

  w.heading(tx.t("symptoms"));
  if (!s.symptoms.length) w.text(tx.t("noSymptoms"));
  for (const sy of s.symptoms) w.bar(tx.t("symptomRow", { symptom: tx.symptomName(sy.symptom), days: sy.days, percent: sy.percent }), sy.percent / 100);

  if (s.weeks.length) {
    w.heading(tx.t("weeks"));
    const widths = [150, 70, 80, 80, 110];
    w.row([tx.t("weekCol"), tx.t("daysCol"), tx.t("sleepCol"), tx.t("energyCol"), tx.t("flashesCol")], widths, true);
    for (const wk of s.weeks) {
      w.row([tx.formatDate(wk.week), String(wk.days), n1(wk.sleep), n1(wk.energy), wk.hotFlashes == null ? "-" : String(wk.hotFlashes)], widths);
    }
  }

  if (data.correlations.length) {
    w.heading(tx.t("patterns"));
    for (const c of data.correlations) w.text(`• ${tx.correlationText(c)}`, { indent: 4 });
    w.text(tx.t("patternsNote"), { color: MUTED });
  }

  // Rodapé em todas as páginas.
  const footer = safe(tx.t("footer", { date: tx.formatDate(tx.today) }));
  w.pages.forEach((p, i) => {
    p.drawText(footer, { x: M, y: 30, size: 8, font, color: MUTED, maxWidth: A4.w - 2 * M - 80 });
    const label = safe(tx.t("page", { n: i + 1, total: w.pages.length }));
    p.drawText(label, { x: A4.w - M - font.widthOfTextAtSize(label, 8), y: 30, size: 8, font, color: MUTED });
  });
  return doc.save();
}

/** Intervalo de 3 meses que termina hoje. */
export function doctorRange(today: string) {
  return { from: addDays(today, -89), to: today };
}
