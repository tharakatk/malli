"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { STRINGS } from "./strings";
import { detectLocale, type Locale } from "./detect";

interface LocaleState {
  locale: Locale;
  /** true once the user taps the toggle — auto-detect stops overriding */
  pinned: boolean;
  setLocale: (locale: Locale, pinned?: boolean) => void;
  followMessage: (text: string) => void;
}

export const useLocaleStore = create<LocaleState>()(
  persist(
    (set, get) => ({
      locale: "en",
      pinned: false,
      setLocale: (locale, pinned = true) => set({ locale, pinned }),
      followMessage: (text) => {
        if (get().pinned) return;
        const detected = detectLocale(text);
        if (detected !== get().locale) set({ locale: detected });
      },
    }),
    { name: "malli-locale" }
  )
);

export function useStrings() {
  const locale = useLocaleStore((s) => s.locale);
  return STRINGS[locale];
}
