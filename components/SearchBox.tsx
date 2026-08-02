"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { MagnifyingGlassIcon } from "@phosphor-icons/react";

export type SearchVisa = {
  code: string;
  name: string;
  category_name: string;
};

export default function SearchBox({ visas }: { visas: SearchVisa[] }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const router = useRouter();
  const listRef = useRef<HTMLUListElement>(null);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return visas
      .filter(
        (v) =>
          v.code.includes(q) ||
          v.name.toLowerCase().includes(q) ||
          v.category_name.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [query, visas]);

  const go = (code: string) => {
    setOpen(false);
    router.push(`/visa/${code}`);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!results.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      go(results[active].code);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  return (
    <div className="relative w-full max-w-xl">
      <label htmlFor="visa-search" className="sr-only">
        Search visas by subclass or name
      </label>
      <MagnifyingGlassIcon
        size={18}
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-ink-3"
      />
      <input
        id="visa-search"
        type="search"
        autoComplete="off"
        placeholder="Search by subclass or name, e.g. 482 or Student"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
          setActive(0);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={onKeyDown}
        role="combobox"
        aria-expanded={open && results.length > 0}
        aria-controls="visa-search-results"
        aria-activedescendant={
          open && results.length ? `visa-option-${active}` : undefined
        }
        className="w-full rounded-xl border border-hairline bg-surface py-3 pr-4 pl-11 text-base text-ink placeholder:text-ink-3 focus:border-accent focus:ring-2 focus:ring-accent/30 focus:outline-none"
      />
      {open && query.trim() && (
        <ul
          id="visa-search-results"
          ref={listRef}
          role="listbox"
          className="absolute z-30 mt-2 w-full overflow-hidden rounded-xl border border-hairline bg-surface shadow-lg shadow-ring-soft"
        >
          {results.length === 0 && (
            <li className="px-4 py-3 text-sm text-ink-2">
              No visa matches “{query.trim()}”. Try the subclass number.
            </li>
          )}
          {results.map((v, i) => (
            <li key={v.code} id={`visa-option-${i}`} role="option" aria-selected={i === active}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => go(v.code)}
                onMouseEnter={() => setActive(i)}
                className={`flex w-full items-baseline gap-3 px-4 py-2.5 text-left text-sm ${
                  i === active ? "bg-page" : ""
                }`}
              >
                <span className="font-mono text-ink-3 tabular-nums">{v.code}</span>
                <span className="flex-1 text-ink">{v.name}</span>
                <span className="hidden text-xs text-ink-3 sm:inline">
                  {v.category_name}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
