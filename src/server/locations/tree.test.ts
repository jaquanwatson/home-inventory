import { describe, expect, it } from "vitest";
import { buildLocationTree, flattenTree, subtreeIds } from "./tree";

const t = (count: number, value: number, quantity = count) => ({ count, quantity, value });

describe("buildLocationTree", () => {
  const rows = [
    { id: 1, name: "Garage", parentId: null },
    { id: 2, name: "Bin 10", parentId: 1 },
    { id: 3, name: "Bin 3", parentId: 1 },
    { id: 4, name: "Bedroom", parentId: null },
    { id: 5, name: "Closet", parentId: 4 },
    { id: 6, name: "Top shelf", parentId: 5 },
  ];
  const totals = new Map([
    [1, t(1, 1000)],
    [3, t(2, 500, 5)],
    [6, t(1, 20000)],
  ]);

  it("nests children, sorts naturally and sets depth", () => {
    const roots = buildLocationTree(rows, totals);
    expect(flattenTree(roots).map((n) => `${"-".repeat(n.depth)}${n.name}`)).toEqual([
      "Bedroom",
      "-Closet",
      "--Top shelf",
      "Garage",
      "-Bin 3",
      "-Bin 10",
    ]);
  });

  it("rolls totals up to every ancestor and keeps own totals", () => {
    const [bedroom, garage] = buildLocationTree(rows, totals);
    expect(bedroom.own).toEqual(t(0, 0));
    expect(bedroom.total).toEqual(t(1, 20000));
    expect(garage.own).toEqual(t(1, 1000));
    expect(garage.total).toEqual({ count: 3, quantity: 6, value: 1500 });
  });

  it("returns subtree ids", () => {
    const [bedroom] = buildLocationTree(rows, totals);
    expect(subtreeIds(bedroom).sort()).toEqual([4, 5, 6]);
  });

  it("treats orphans and cycles as roots so nothing disappears", () => {
    const roots = buildLocationTree(
      [
        { id: 1, name: "Orphan", parentId: 99 },
        { id: 2, name: "Loop A", parentId: 3 },
        { id: 3, name: "Loop B", parentId: 2 },
      ],
      new Map(),
    );
    expect(flattenTree(roots).map((n) => n.name).sort()).toEqual(["Loop A", "Loop B", "Orphan"]);
  });
});
