import { describe, expect, it } from "vitest";
import { scaleQuantity } from "@/lib/plans/portions";
import { buildShoppingList, type IngredientRow } from "@/lib/plans/shopping";

describe("quantidades para a família", () => {
  it("mantém a quantidade exata para uma pessoa", () => {
    expect(scaleQuantity(120, "g", 1, 1)).toBe(120);
    expect(scaleQuantity(null, null, 1, 4)).toBeNull();
  });
  it("multiplica e arredonda a medidas de cozinha", () => {
    expect(scaleQuantity(120, "g", 1, 3)).toBe(360);
    expect(scaleQuantity(12, "g", 1, 3)).toBe(35);
    expect(scaleQuantity(1, "un", 1, 3)).toBe(3);
    expect(scaleQuantity(0.5, "un", 1, 3)).toBe(1.5);
    expect(scaleQuantity(200, "ml", 2, 3)).toBe(300);
  });
  it("a lista de compras soma uma dose por pessoa", () => {
    const rows: IngredientRow[] = [{ recipeId: "r", position: 1, name: { "pt-PT": "Frango" }, quantity: 150, unit: "g", region: null, section: "meat_fish" }];
    const [sec] = buildShoppingList(rows, new Map([["r", 4]]), new Map([["r", 1]]), "PT", "pt-PT");
    expect(sec.items[0].quantity).toBe(600);
  });
});
