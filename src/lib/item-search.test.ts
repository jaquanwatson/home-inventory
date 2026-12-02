import { describe, expect, it } from "vitest";
import { itemSearchHref, PAGE_SIZE, parseItemSearch } from "./item-search";

describe("parseItemSearch", () => {
  it("uses defaults for an empty URL", () => {
    expect(parseItemSearch({})).toEqual({
      q: "",
      locationId: undefined,
      categoryId: undefined,
      archived: false,
      sort: "newest",
      limit: PAGE_SIZE,
    });
  });

  it("parses valid params and defaults to relevance when searching", () => {
    expect(parseItemSearch({ q: "  drill ", location: "3", category: "2", archived: "1", limit: "120" })).toEqual({
      q: "drill",
      locationId: 3,
      categoryId: 2,
      archived: true,
      sort: "relevance",
      limit: 120,
    });
  });

  it("ignores invalid values instead of failing", () => {
    const s = parseItemSearch({ location: "abc", category: "-1", archived: "yes", sort: "price", limit: "99999" });
    expect(s).toMatchObject({ locationId: undefined, categoryId: undefined, archived: false, sort: "newest", limit: PAGE_SIZE });
  });

  it("drops relevance sort without a search term", () => {
    expect(parseItemSearch({ sort: "relevance" }).sort).toBe("newest");
  });

  it("takes the first value of repeated params", () => {
    expect(parseItemSearch({ q: ["a", "b"] }).q).toBe("a");
  });
});

describe("itemSearchHref", () => {
  it("omits defaults", () => {
    expect(itemSearchHref({})).toBe("/items");
    expect(itemSearchHref({ q: "tv", sort: "relevance" })).toBe("/items?q=tv");
    expect(itemSearchHref({ sort: "newest", limit: PAGE_SIZE })).toBe("/items");
  });

  it("round-trips through parseItemSearch", () => {
    const search = { q: "sony wh", locationId: 4, categoryId: 2, archived: true, sort: "value" as const, limit: 120 };
    const params = Object.fromEntries(new URL(itemSearchHref(search), "http://x").searchParams);
    expect(parseItemSearch(params)).toEqual(search);
  });
});
