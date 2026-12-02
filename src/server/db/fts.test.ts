import { describe, expect, it } from "vitest";
import { toFtsQuery } from "./fts";

describe("toFtsQuery", () => {
  it("turns words into quoted prefix terms", () => {
    expect(toFtsQuery("sony wh-1000")).toBe('"sony"* "wh"* "1000"*');
  });

  it("neutralises FTS5 syntax", () => {
    expect(toFtsQuery('name:"tv" OR NEAR(a b) ^x*')).toBe('"name"* "tv"* "OR"* "NEAR"* "a"* "b"* "x"*');
  });

  it("keeps non-English letters", () => {
    expect(toFtsQuery("café crème")).toBe('"café"* "crème"*');
  });

  it("returns null when there's nothing to search", () => {
    expect(toFtsQuery("")).toBeNull();
    expect(toFtsQuery("  -- !! ")).toBeNull();
  });
});
