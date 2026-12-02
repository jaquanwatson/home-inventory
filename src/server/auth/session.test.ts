import { describe, expect, it } from "vitest";
import { createSessionToken, passwordMatches, safeNextPath, verifySessionToken } from "./session";

const secret = "s".repeat(64);
const pw = "correct horse battery";

describe("session tokens", () => {
  it("round-trips a valid token", async () => {
    const token = await createSessionToken(secret, pw, 3600, 1_000_000);
    expect(await verifySessionToken(token, secret, pw, 1_000_000)).toEqual({ iat: 1000, exp: 4600 });
  });

  it("rejects expired tokens", async () => {
    const token = await createSessionToken(secret, pw, 60, 0);
    expect(await verifySessionToken(token, secret, pw, 61_000)).toBeNull();
  });

  it("rejects tokens after the password or secret changes", async () => {
    const token = await createSessionToken(secret, pw, 3600);
    expect(await verifySessionToken(token, secret, "new password!")).toBeNull();
    expect(await verifySessionToken(token, "t".repeat(64), pw)).toBeNull();
  });

  it("rejects tampered and malformed tokens", async () => {
    const token = await createSessionToken(secret, pw, 3600);
    const [payload, sig] = token.split(".");
    const forged = Buffer.from(JSON.stringify({ iat: 0, exp: 9_999_999_999 })).toString("base64url");
    for (const bad of [`${forged}.${sig}`, `${payload}.${sig.slice(0, -2)}AA`, `${payload}`, `${token}.x`, "", undefined, "a.b!", "x".repeat(600)]) {
      expect(await verifySessionToken(bad, secret, pw)).toBeNull();
    }
  });
});

describe("passwordMatches", () => {
  it("compares exactly", async () => {
    expect(await passwordMatches(pw, pw)).toBe(true);
    expect(await passwordMatches(`${pw} `, pw)).toBe(false);
    expect(await passwordMatches("", pw)).toBe(false);
  });
});

describe("safeNextPath", () => {
  it("allows local paths only", () => {
    expect(safeNextPath("/items?q=tv")).toBe("/items?q=tv");
    for (const bad of ["//evil.com", "/\\evil.com", "https://evil.com", "javascript:alert(1)", "", null, "/login?next=/x"]) {
      expect(safeNextPath(bad)).toBe("/");
    }
  });
});
