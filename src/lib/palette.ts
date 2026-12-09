/**
 * Paleta da NutriPhase. Fonte única: o CSS (globals.css) usa estes mesmos valores
 * e o teste de contraste (tests/unit/contrast.test.ts) verifica-os.
 */
export const palette = {
  light: {
    primary: "#6B3E5E", // ameixa profunda
    primaryForeground: "#FFFFFF",
    secondary: "#C9785D", // terracota suave (decorativo / superfícies)
    secondaryInk: "#9A4F36", // terracota para texto sobre creme (AA)
    background: "#FBF7F2", // creme quente
    surface: "#FFFFFF",
    border: "#EDE4DA",
    text: "#2B2227",
    textMuted: "#6E6168",
    success: "#6F9A7A", // sálvia (decorativo)
    successInk: "#3F6B4B",
    warning: "#D9A441", // âmbar (decorativo)
    warningInk: "#7A5512",
    error: "#B5483F",
  },
  dark: {
    primary: "#D9A9C9",
    primaryForeground: "#2B1626",
    secondary: "#C9785D",
    secondaryInk: "#E9A48C",
    background: "#1C1619",
    surface: "#271F23",
    border: "#3D3238",
    text: "#F5EEE8",
    textMuted: "#C9BBC2",
    success: "#6F9A7A",
    successInk: "#A6CCB0",
    warning: "#D9A441",
    warningInk: "#EBC77E",
    error: "#F0948B",
  },
} as const;

function channel(c: number) {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

export function luminance(hex: string) {
  const n = parseInt(hex.replace("#", ""), 16);
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
}

export function contrastRatio(a: string, b: string) {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}
