import { describe, expect, it } from "vitest";
import { contrastRatio, palette } from "@/lib/palette";

const AA = 4.5;

describe("contraste WCAG AA da paleta", () => {
  for (const mode of ["light", "dark"] as const) {
    const p = palette[mode];
    const pairs: [string, string, string][] = [
      ["texto / fundo", p.text, p.background],
      ["texto / superfície", p.text, p.surface],
      ["texto secundário / fundo", p.textMuted, p.background],
      ["texto secundário / superfície", p.textMuted, p.surface],
      ["botão primário", p.primaryForeground, p.primary],
      ["primária como texto / fundo", p.primary, p.background],
      ["terracota texto / fundo", p.secondaryInk, p.background],
      ["sucesso texto / fundo", p.successInk, p.background],
      ["alerta texto / fundo", p.warningInk, p.background],
      ["erro / fundo", p.error, p.background],
      ["erro / superfície", p.error, p.surface],
    ];
    for (const [name, fg, bg] of pairs) {
      it(`${mode}: ${name} ≥ ${AA}:1`, () => {
        expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(AA);
      });
    }
  }
});
