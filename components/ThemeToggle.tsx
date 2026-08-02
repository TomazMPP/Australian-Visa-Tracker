"use client";

import { useEffect, useState } from "react";
import { MoonIcon, SunIcon } from "@phosphor-icons/react";

function effectiveDark(): boolean {
  const pinned = document.documentElement.dataset.theme;
  if (pinned) return pinned === "dark";
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export default function ThemeToggle() {
  const [dark, setDark] = useState<boolean | null>(null);

  useEffect(() => {
    setDark(effectiveDark());
  }, []);

  const toggle = () => {
    const next = effectiveDark() ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    localStorage.setItem("theme", next);
    setDark(next === "dark");
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Toggle dark mode"
      className="rounded-lg border border-hairline p-2 text-ink-2 transition-colors hover:bg-surface hover:text-ink active:scale-[0.98]"
    >
      {dark === null ? (
        <span className="block size-4" />
      ) : dark ? (
        <SunIcon size={16} aria-hidden />
      ) : (
        <MoonIcon size={16} aria-hidden />
      )}
    </button>
  );
}
