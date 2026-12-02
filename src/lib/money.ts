// Money is stored as integer cents everywhere; these helpers convert at the edges.

const MONEY_RE = /^\d{1,9}(\.\d{1,2})?$/;

/** Parses user input like "49.99", "$1,200" or "5.5" into integer cents. Returns null if invalid. */
export function parseMoneyToCents(input: string): number | null {
  const cleaned = input.replace(/[$,\s]/g, "");
  if (!MONEY_RE.test(cleaned)) return null;
  const [whole, fraction = ""] = cleaned.split(".");
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
}

/** Formats cents for form inputs: 4999 -> "49.99". */
export function centsToInput(cents: number | null | undefined): string {
  if (cents == null) return "";
  return (cents / 100).toFixed(2);
}

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

/** Formats cents for display: 4999 -> "$49.99". */
export function formatCents(cents: number | null | undefined): string {
  if (cents == null) return "—";
  return usd.format(cents / 100);
}
