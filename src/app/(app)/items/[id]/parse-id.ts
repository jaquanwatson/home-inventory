/** Route params are untrusted strings; only accept positive integers. */
export function parseIdParam(raw: string): number | null {
  return /^[1-9]\d{0,15}$/.test(raw) ? Number(raw) : null;
}
