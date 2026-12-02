import { describe, expect, it } from "vitest";
import { parseLocationForm } from "./validation";

const form = (o: Record<string, string>) => {
  const fd = new FormData();
  for (const [k, v] of Object.entries(o)) fd.set(k, v);
  return fd;
};

describe("parseLocationForm", () => {
  it("trims the name and parses the parent", () => {
    expect(parseLocationForm(form({ name: "  Hall closet ", parentId: "4" }))).toEqual({
      success: true,
      data: { name: "Hall closet", parentId: 4 },
    });
    expect(parseLocationForm(form({ name: "Bedroom", parentId: "" }))).toMatchObject({ data: { parentId: null } });
  });

  it("rejects a missing name, long names and bad parents", () => {
    const r = parseLocationForm(form({ name: " ", parentId: "x" }));
    expect(r.success).toBe(false);
    if (!r.success) expect(Object.keys(r.errors).sort()).toEqual(["name", "parentId"]);
    expect(parseLocationForm(form({ name: "x".repeat(101) })).success).toBe(false);
  });
});
