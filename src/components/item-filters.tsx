"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { type ItemSearch, itemSearchHref, PAGE_SIZE, type Sort } from "@/lib/item-search";

type Option = { id: number; label: string };

const SORT_LABELS: Record<Sort, string> = {
  relevance: "Best match",
  newest: "Newest",
  value: "Highest value",
  name: "Name A–Z",
};

const selectClass =
  "min-w-0 rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100";

/**
 * Search box, filters and sort for the item list. State lives in the URL, so results are
 * shareable and the back button works. Also works without JavaScript as a plain GET form.
 */
export function ItemFilters({
  search,
  locations,
  categories,
}: {
  search: ItemSearch;
  locations: Option[];
  categories: Option[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState(search.q);
  const lastPushedQ = useRef(search.q);
  const debounce = useRef<ReturnType<typeof setTimeout>>(undefined);
  // Latest requested state. Props lag behind while a navigation is in flight, so quick
  // successive changes (e.g. clear room, then pick a category) must build on this, not on props.
  const latest = useRef(search);
  useEffect(() => {
    latest.current = search;
  }, [search]);

  // Keep the box in sync when the URL changes from elsewhere (back button, "Clear filters").
  useEffect(() => {
    if (search.q !== lastPushedQ.current) {
      lastPushedQ.current = search.q;
      setQ(search.q);
    }
  }, [search.q]);
  useEffect(() => () => clearTimeout(debounce.current), []);

  // Filter and sort changes get their own history entry; typing in search updates the current one
  // so Back doesn't step through every keystroke.
  const go = (next: Partial<ItemSearch>, { replace = false } = {}) => {
    // Changing anything resets paging; drop "best match" sort when the search is cleared.
    const merged: ItemSearch = { ...latest.current, q, ...next, limit: PAGE_SIZE };
    if (!merged.q && merged.sort === "relevance") merged.sort = "newest";
    latest.current = merged;
    lastPushedQ.current = merged.q;
    const href = itemSearchHref(merged);
    startTransition(() => (replace ? router.replace(href, { scroll: false }) : router.push(href, { scroll: false })));
  };

  const onSearchInput = (value: string) => {
    setQ(value);
    clearTimeout(debounce.current);
    // A new search ranks by relevance unless another sort was explicitly chosen.
    const { q: prevQ, sort: prevSort } = latest.current;
    const sort = !prevQ && value && prevSort === "newest" ? "relevance" : prevSort;
    debounce.current = setTimeout(() => go({ q: value.trim(), sort }, { replace: true }), 250);
  };

  const tab = (active: boolean) =>
    `rounded-lg px-3 py-1.5 text-sm font-medium ${active ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900" : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"}`;

  return (
    <form
      action="/items"
      role="search"
      className="space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        clearTimeout(debounce.current);
        go({ q: q.trim() });
      }}
    >
      <div className="relative">
        <input
          type="search"
          name="q"
          value={q}
          onChange={(e) => onSearchInput(e.target.value)}
          placeholder="Search name, brand, model, serial, notes"
          aria-label="Search items"
          maxLength={200}
          enterKeyHint="search"
          className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-3 pr-9 text-base text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
        />
        {pending && (
          <span
            aria-label="Loading"
            className="absolute right-3 top-1/2 size-4 -translate-y-1/2 animate-spin rounded-full border-2 border-slate-300 border-t-blue-600"
          />
        )}
      </div>

      <div className="grid grid-cols-3 gap-2">
        <select
          name="location"
          aria-label="Room or location"
          value={search.locationId ?? ""}
          onChange={(e) => go({ locationId: e.target.value ? Number(e.target.value) : undefined })}
          className={selectClass}
        >
          <option value="">Room</option>
          {locations.map((l) => (
            <option key={l.id} value={l.id}>
              {l.label}
            </option>
          ))}
        </select>
        <select
          name="category"
          aria-label="Category"
          value={search.categoryId ?? ""}
          onChange={(e) => go({ categoryId: e.target.value ? Number(e.target.value) : undefined })}
          className={selectClass}
        >
          <option value="">Category</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>
        <select
          name="sort"
          aria-label="Sort"
          value={search.sort}
          onChange={(e) => go({ sort: e.target.value as Sort })}
          className={selectClass}
        >
          {(Object.keys(SORT_LABELS) as Sort[])
            .filter((s) => s !== "relevance" || search.q)
            .map((s) => (
              <option key={s} value={s}>
                {SORT_LABELS[s]}
              </option>
            ))}
        </select>
      </div>

      <div className="flex items-center gap-2">
        <Link href={itemSearchHref({ ...search, archived: false, limit: undefined })} scroll={false} className={tab(!search.archived)}>
          Active
        </Link>
        <Link href={itemSearchHref({ ...search, archived: true, limit: undefined })} scroll={false} className={tab(search.archived)}>
          Archived
        </Link>
        <noscript>
          {search.archived && <input type="hidden" name="archived" value="1" />}
          <button type="submit" className="ml-2 rounded-lg border px-3 py-1.5 text-sm">
            Apply
          </button>
        </noscript>
      </div>
    </form>
  );
}
