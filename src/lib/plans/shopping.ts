/** Lista de compras da semana: junta os ingredientes das receitas do plano, por secção do supermercado. */

export const SUPERMARKET_SECTIONS = ["produce", "meat_fish", "dairy", "bakery", "pantry", "frozen", "other"] as const;
export type SupermarketSection = (typeof SUPERMARKET_SECTIONS)[number];

export interface IngredientRow {
  recipeId: string;
  position: number;
  name: Record<string, string>;
  quantity: number | null;
  unit: string | null;
  /** Nulo = igual nas duas regiões. */
  region: "PT" | "BR" | null;
  section: string;
}

export interface ShoppingItem {
  key: string;
  name: string;
  /** Nulo = "q.b." (sem quantidade). */
  quantity: number | null;
  unit: string | null;
}

export interface ShoppingSection {
  section: SupermarketSection;
  items: ShoppingItem[];
}

/**
 * Ingredientes de uma receita para a região dela: em cada posição, a versão da região
 * ganha à versão comum; versões da outra região nunca entram.
 */
export function ingredientsForRegion(rows: IngredientRow[], region: "PT" | "BR"): IngredientRow[] {
  const byPos = new Map<string, IngredientRow>();
  for (const r of rows) {
    if (r.region && r.region !== region) continue;
    const k = `${r.recipeId}:${r.position}`;
    const cur = byPos.get(k);
    if (!cur || (r.region === region && cur.region !== region)) byPos.set(k, r);
  }
  return [...byPos.values()].sort((a, b) => (a.recipeId === b.recipeId ? a.position - b.position : a.recipeId < b.recipeId ? -1 : 1));
}

/** Arredonda para o que faz sentido comprar: gramas e mililitros de 5 em 5, o resto às metades. */
export function roundForShopping(quantity: number, unit: string | null): number {
  if (unit === "g" || unit === "ml") return Math.max(5, Math.ceil(quantity / 5) * 5);
  return Math.max(0.5, Math.ceil(quantity * 2) / 2);
}

/**
 * @param timesPlanned quantas vezes cada receita aparece no plano (cada vez = uma dose)
 * @param servings para quantas doses são as quantidades de cada receita
 */
export function buildShoppingList(
  rows: IngredientRow[],
  timesPlanned: Map<string, number>,
  servings: Map<string, number>,
  region: "PT" | "BR",
  locale: string,
): ShoppingSection[] {
  const items = new Map<string, ShoppingItem & { section: SupermarketSection; exact: number | null }>();
  for (const r of ingredientsForRegion(rows, region)) {
    const times = timesPlanned.get(r.recipeId) ?? 0;
    if (!times) continue;
    const name = (r.name[locale] ?? r.name["pt-PT"] ?? "").trim();
    if (!name) continue;
    const section = (SUPERMARKET_SECTIONS as readonly string[]).includes(r.section) ? (r.section as SupermarketSection) : "other";
    const unit = r.unit?.trim() || null;
    const key = `${section}|${name.toLocaleLowerCase(locale)}|${unit ?? ""}`;
    const perServing = r.quantity == null ? null : r.quantity / Math.max(1, servings.get(r.recipeId) ?? 1);
    const cur = items.get(key);
    const add = perServing == null ? null : perServing * times;
    if (cur) {
      cur.exact = cur.exact == null || add == null ? (cur.exact ?? add) : cur.exact + add;
    } else {
      items.set(key, { key, name, unit, section, quantity: null, exact: add });
    }
  }
  const out: ShoppingSection[] = [];
  for (const section of SUPERMARKET_SECTIONS) {
    const list = [...items.values()]
      .filter((i) => i.section === section)
      .map((i) => ({ key: i.key, name: i.name, unit: i.unit, quantity: i.exact == null ? null : roundForShopping(i.exact, i.unit) }))
      .sort((a, b) => a.name.localeCompare(b.name, locale));
    if (list.length) out.push({ section, items: list });
  }
  return out;
}

/** Texto simples para partilhar (WhatsApp ou partilha do telemóvel). */
export function shoppingListText(
  title: string,
  sections: ShoppingSection[],
  sectionLabel: (s: SupermarketSection) => string,
  formatQuantity: (q: number) => string,
  toTaste: string,
  skip: Set<string> = new Set(),
): string {
  const lines = [title];
  for (const s of sections) {
    const items = s.items.filter((i) => !skip.has(i.key));
    if (!items.length) continue;
    lines.push("", `*${sectionLabel(s.section)}*`);
    for (const i of items) {
      const q = i.quantity == null ? toTaste : `${formatQuantity(i.quantity)}${i.unit ? ` ${i.unit}` : ""}`;
      lines.push(`• ${i.name} (${q})`);
    }
  }
  return lines.join("\n");
}
