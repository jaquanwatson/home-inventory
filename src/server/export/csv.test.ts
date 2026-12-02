import { describe, expect, it } from "vitest";
import { centsToDecimal, csvCell, toCsv } from "./csv";

describe("csvCell", () => {
  it("passes plain values through", () => {
    expect(csvCell("Laptop")).toBe("Laptop");
    expect(csvCell(3)).toBe("3");
    expect(csvCell(null)).toBe("");
    expect(csvCell(undefined)).toBe("");
  });

  it("quotes commas, quotes and newlines", () => {
    expect(csvCell("Desk, standing")).toBe('"Desk, standing"');
    expect(csvCell('27" monitor')).toBe('"27"" monitor"');
    expect(csvCell("line 1\nline 2")).toBe('"line 1\nline 2"');
  });

  it("neutralises spreadsheet formulas in text", () => {
    expect(csvCell("=HYPERLINK(\"http://x\")")).toBe("\"'=HYPERLINK(\"\"http://x\"\")\"");
    expect(csvCell("+1 spare")).toBe("'+1 spare");
    expect(csvCell("-")).toBe("'-");
    expect(csvCell("@sum")).toBe("'@sum");
    expect(csvCell(-5)).toBe("-5"); // real numbers are fine
  });
});

describe("toCsv", () => {
  it("adds a BOM and uses CRLF", () => {
    expect(toCsv(["A", "B"], [["x", 1], [null, "y,z"]])).toBe('﻿A,B\r\nx,1\r\n,"y,z"\r\n');
  });
});

describe("centsToDecimal", () => {
  it("formats cents for spreadsheets", () => {
    expect(centsToDecimal(129950)).toBe("1299.50");
    expect(centsToDecimal(7)).toBe("0.07");
    expect(centsToDecimal(null)).toBe("");
  });
});
