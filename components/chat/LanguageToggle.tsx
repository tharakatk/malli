"use client";

import { useLocaleStore } from "@/lib/i18n/locale-store";
import type { Locale } from "@/lib/i18n/detect";

const OPTIONS: Array<{ value: Locale; label: string }> = [
  { value: "en", label: "EN" },
  { value: "si", label: "සිං" },
  { value: "ta", label: "Tanglish" },
];

export function LanguageToggle() {
  const locale = useLocaleStore((s) => s.locale);
  const setLocale = useLocaleStore((s) => s.setLocale);

  return (
    <div
      className="flex rounded-full border border-zinc-300 dark:border-zinc-700 p-0.5 text-xs"
      role="radiogroup"
      aria-label="Language"
    >
      {OPTIONS.map((o) => (
        <button
          key={o.value}
          role="radio"
          aria-checked={locale === o.value}
          onClick={() => setLocale(o.value)}
          className={`rounded-full px-2.5 py-1 transition-colors ${
            locale === o.value
              ? "bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 font-medium"
              : "text-zinc-500"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
