"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ListIcon, MagnifyingGlassIcon, XIcon } from "@phosphor-icons/react";

export type SidebarVisa = { code: string; name: string; short: string };
export type SidebarGroup = {
  slug: string;
  name: string;
  img: string;
  visas: SidebarVisa[];
};

/**
 * App shell navigation: every tracked visa, grouped by category, with a
 * filter. Sticky full-height column on large screens; a collapsible panel
 * under the top bar on small ones.
 */
export default function Sidebar({ groups, total }: { groups: SidebarGroup[]; total: number }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const current = pathname.startsWith("/visa/") ? pathname.split("/")[2] : null;

  const q = query.trim().toLowerCase();
  const filtered = groups
    .map((g) => ({
      ...g,
      visas: q
        ? g.visas.filter((v) => v.code.includes(q) || v.name.toLowerCase().includes(q))
        : g.visas,
    }))
    .filter((g) => g.visas.length);

  return (
    <aside className="bg-side text-side-fg lg:sticky lg:top-0 lg:h-screen lg:w-[288px] lg:shrink-0 lg:overflow-y-auto side-scroll">
      <div className="flex items-center justify-between gap-3 px-4 py-4 lg:px-5 lg:pt-6">
        <Link href="/" className="flex items-center gap-2.5" onClick={() => setOpen(false)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/thiings/kangaroo.webp" alt="" width={38} height={38} className="size-[38px] object-contain" />
          <span className="font-display text-base leading-[1.1] font-bold tracking-tight">
            Australian
            <br />
            Visa Tracker
          </span>
        </Link>
        <button
          type="button"
          className="grid size-11 place-items-center rounded-xl text-side-fg hover:bg-white/10 lg:hidden"
          aria-expanded={open}
          aria-controls="visa-nav"
          aria-label={open ? "Close visa list" : "Open visa list"}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <XIcon size={20} aria-hidden /> : <ListIcon size={20} aria-hidden />}
        </button>
      </div>

      <div id="visa-nav" className={`${open ? "block" : "hidden"} px-3 pb-10 lg:block lg:px-3.5`}>
        <div className="mx-1 flex h-10 items-center gap-2 rounded-xl bg-black/20 px-3 ring-1 ring-white/10 ring-inset">
          <MagnifyingGlassIcon size={15} aria-hidden className="opacity-70" />
          <label htmlFor="visa-filter" className="sr-only">
            Filter visas by subclass or name
          </label>
          <input
            id="visa-filter"
            type="search"
            autoComplete="off"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Filter ${total} visas`}
            className="min-w-0 flex-1 bg-transparent text-sm text-side-fg outline-none placeholder:text-side-fg/50"
          />
        </div>

        <nav aria-label="Visas by category">
          {filtered.map((g) => (
            <div key={g.slug}>
              <Link
                href={`/categories/${g.slug}`}
                onClick={() => setOpen(false)}
                className="mx-1 mt-5 mb-1.5 flex items-center gap-2 text-xs font-semibold tracking-wider text-side-muted uppercase hover:text-side-fg"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={g.img} alt="" width={22} height={22} className="size-[22px] object-contain" />
                {g.name}
              </Link>
              <ul>
                {g.visas.map((v) => {
                  const active = v.code === current;
                  return (
                    <li key={v.code}>
                      <Link
                        href={`/visa/${v.code}`}
                        onClick={() => setOpen(false)}
                        aria-current={active ? "page" : undefined}
                        className={`grid min-h-[34px] grid-cols-[34px_1fr_auto] items-center gap-2 rounded-[9px] px-2 text-[13px] transition-colors ${
                          active ? "bg-sel-bg text-sel-fg" : "hover:bg-white/[0.06]"
                        }`}
                      >
                        <span className="text-xs font-semibold opacity-70">{v.code}</span>
                        <span className="truncate">{v.name}</span>
                        <span className="text-[11px] opacity-70">{v.short}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
          {!filtered.length && (
            <p className="mx-1 mt-5 text-sm text-side-muted">No visa matches “{query}”.</p>
          )}
        </nav>
      </div>
    </aside>
  );
}
