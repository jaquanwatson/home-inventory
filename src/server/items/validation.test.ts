import { describe, expect, it } from "vitest";
import { parseItemForm } from "./validation";

const form = (fields: Record<string, string>) => {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) fd.set(k, v);
  return fd;
};

describe("parseItemForm", () => {
  it("accepts a minimal item and normalises empty fields to null", () => {
    const result = parseItemForm(form({ name: "  Laptop  ", brand: "", categoryId: "" }));
    expect(result.success).toBe(true);
    if (!result.success) return;
    expect(result.data).toMatchObject({
      name: "Laptop",
      brand: null,
      categoryId: null,
      quantity: 1,
      purchasePrice: null,
      condition: null,
    });
  });

  it("parses ids, money, quantity and date", () => {
    const result = parseItemForm(
      form({
        name: "Drill",
        categoryId: "3",
        locationId: "12",
        purchasePrice: "$149.00",
        estValue: "100",
        quantity: "2",
        purchaseDate: "2024-02-29",
        condition: "good",
      }),
    );
    expect(result.success).toBe(true);
    if (!result.success) return;
    expect(result.data).toMatchObject({
      categoryId: 3,
      locationId: 12,
      purchasePrice: 14900,
      estValue: 10000,
      quantity: 2,
      purchaseDate: "2024-02-29",
      condition: "good",
    });
  });

  it("reports field errors", () => {
    const result = parseItemForm(
      form({
        name: "",
        categoryId: "abc",
        purchasePrice: "lots",
        quantity: "0",
        purchaseDate: "2023-02-30",
        condition: "mint",
      }),
    );
    expect(result.success).toBe(false);
    if (result.success) return;
    expect(Object.keys(result.errors).sort()).toEqual(
      ["categoryId", "condition", "name", "purchaseDate", "purchasePrice", "quantity"].sort(),
    );
  });

  it("rejects overly long text", () => {
    const result = parseItemForm(form({ name: "x".repeat(201) }));
    expect(result.success).toBe(false);
  });
});
