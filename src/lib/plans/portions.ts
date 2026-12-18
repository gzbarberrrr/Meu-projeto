/** Quantidade de um ingrediente para N pessoas, arredondada ao que se mede na cozinha. */
export function scaleQuantity(quantity: number | null, unit: string | null, baseServings: number, people: number): number | null {
  if (quantity == null) return null;
  const base = Math.max(1, baseServings);
  if (people === base) return quantity;
  const v = (quantity / base) * people;
  if (unit === "g" || unit === "ml") return Math.max(5, Math.round(v / 5) * 5);
  return Math.max(0.5, Math.round(v * 2) / 2);
}
