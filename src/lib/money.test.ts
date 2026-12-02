import { describe, expect, it } from "vitest";
import { centsToInput, formatCents, parseMoneyToCents } from "./money";

describe("parseMoneyToCents", () => {
  it.each([
    ["49.99", 4999],
    ["5", 500],
    ["5.5", 550],
    ["$1,200", 120000],
    [" 0.07 ", 7],
  ])("parses %j as %i cents", (input, cents) => {
    expect(parseMoneyToCents(input)).toBe(cents);
  });

  it.each(["", "abc", "-5", "1.234", "1e5", "12.", "1234567890"])("rejects %j", (input) => {
    expect(parseMoneyToCents(input)).toBeNull();
  });

  it("avoids floating point errors", () => {
    expect(parseMoneyToCents("0.29")).toBe(29);
    expect(parseMoneyToCents("1.15")).toBe(115);
  });
});

describe("formatting", () => {
  it("round-trips through the form input format", () => {
    expect(centsToInput(4999)).toBe("49.99");
    expect(parseMoneyToCents(centsToInput(4999))).toBe(4999);
    expect(centsToInput(null)).toBe("");
  });

  it("formats for display", () => {
    expect(formatCents(123456)).toBe("$1,234.56");
    expect(formatCents(null)).toBe("—");
  });
});
