// Minimal RFC 4180 CSV writer with spreadsheet formula-injection protection.

export type CsvValue = string | number | null | undefined;

/** Cells that start with these characters are run as formulas by Excel, Sheets and Numbers. */
const FORMULA_START = /^[=+\-@\t\r]/;

/**
 * Formats one cell. Text that looks like a formula is prefixed with an apostrophe so a spreadsheet
 * shows it as text instead of running it (item names and notes are free text). Numbers pass through.
 */
export function csvCell(value: CsvValue): string {
  if (value == null) return "";
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : "";
  const text = FORMULA_START.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** Builds a CSV document: CRLF line endings and a UTF-8 BOM so Excel reads accents and emoji correctly. */
export function toCsv(header: string[], rows: CsvValue[][]): string {
  const lines = [header, ...rows].map((row) => row.map(csvCell).join(","));
  return `﻿${lines.join("\r\n")}\r\n`;
}

/** Cents to a plain decimal string for spreadsheets: 129950 -> "1299.50". */
export function centsToDecimal(cents: number | null | undefined): string {
  return cents == null ? "" : (cents / 100).toFixed(2);
}
