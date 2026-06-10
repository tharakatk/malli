// Sri Lankan occasion calendar (2026) — feeds the hero banner and Malli's
// persona context. Shared by server (system prompt) and client (Hero).

import type { Locale } from "@/lib/i18n/detect";

export interface Occasion {
  date: string; // YYYY-MM-DD
  emoji: string;
  name: Record<Locale, string>;
  /** courier-impact note, shown to the model */
  note?: string;
}

export const OCCASIONS_2026: Occasion[] = [
  {
    date: "2026-02-14",
    emoji: "💝",
    name: { en: "Valentine's Day", si: "ආදරවන්තයින්ගේ දිනය", ta: "Valentine's Day" },
  },
  {
    date: "2026-03-03",
    emoji: "🌕",
    name: { en: "Medin Poya", si: "මැදින් පෝය", ta: "Medin Poya" },
    note: "Poya day — couriers may not deliver; suggest the day before.",
  },
  {
    date: "2026-04-14",
    emoji: "🎉",
    name: { en: "Sinhala & Tamil New Year (Avurudu)", si: "සිංහල අලුත් අවුරුද්ද", ta: "Avurudu" },
    note: "Biggest gifting season — kavum/kokis hampers, order early, courier holidays Apr 13-15.",
  },
  {
    date: "2026-05-01",
    emoji: "🪔",
    name: { en: "Vesak Poya", si: "වෙසක් පෝය", ta: "Vesak Poya" },
    note: "Vesak — couriers may not deliver on Poya; lanterns and sweets popular.",
  },
  {
    date: "2026-05-10",
    emoji: "💐",
    name: { en: "Mother's Day", si: "මව්වරුන්ගේ දිනය", ta: "Mother's Day" },
  },
  {
    date: "2026-06-21",
    emoji: "👔",
    name: { en: "Father's Day", si: "පියවරුන්ගේ දිනය", ta: "Father's Day" },
  },
  {
    date: "2026-06-29",
    emoji: "🌕",
    name: { en: "Poson Poya", si: "පොසොන් පෝය", ta: "Poson Poya" },
    note: "Poson Poya — couriers likely OFF this day. If a delivery date lands here, checkDelivery will fail; proactively suggest June 27-28 instead.",
  },
  {
    date: "2026-07-29",
    emoji: "🌕",
    name: { en: "Esala Poya", si: "ඇසළ පෝය", ta: "Esala Poya" },
    note: "Poya day — couriers may not deliver.",
  },
  {
    date: "2026-12-25",
    emoji: "🎄",
    name: { en: "Christmas", si: "නත්තල", ta: "Christmas" },
    note: "Peak season — order early, delivery slots fill fast.",
  },
];

export function upcomingOccasion(
  now: Date,
  withinDays = 21
): (Occasion & { daysAway: number }) | null {
  const today = new Date(
    now.toLocaleDateString("en-CA", { timeZone: "Asia/Colombo" })
  );
  for (const o of OCCASIONS_2026) {
    const d = new Date(o.date);
    const daysAway = Math.round((d.getTime() - today.getTime()) / 86_400_000);
    if (daysAway >= 0 && daysAway <= withinDays) return { ...o, daysAway };
  }
  return null;
}
