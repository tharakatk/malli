"use client";

import type { CategoryNode } from "@/lib/kapruka/types";

export function CategoryChips({
  categories,
  onPick,
}: {
  categories: CategoryNode[];
  onPick: (name: string) => void;
}) {
  if (categories.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1.5 max-w-md">
      {categories.slice(0, 14).map((c) => (
        <button
          key={c.name}
          onClick={() => onPick(c.name)}
          className="text-xs rounded-full border border-zinc-300 dark:border-zinc-700 px-3 py-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
        >
          {c.name}
        </button>
      ))}
    </div>
  );
}
