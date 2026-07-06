// UI chrome strings × {en, si, ta(nglish)}.
// Conversation language is handled by the model; these cover buttons,
// placeholders, and labels around the chat.

import type { Locale } from "./detect";

export type { Locale };

interface Strings {
  tagline: string;
  heroTitle: string;
  heroSub: string;
  greetingMorning: string;
  greetingAfternoon: string;
  greetingEvening: string;
  occasionPrefix: string;
  placeholder: string;
  starters: string[];
  thinking: string;
  searching: string;
  gettingDetails: string;
  checkingDelivery: string;
  placingOrder: string;
  trackingOrder: string;
  preparingSummary: string;
  cartTitle: string;
  cartEmpty: string;
  itemsTotal: string;
  deliveryNote: string;
  checkoutBtn: string;
  confirmBtn: string;
  editBtn: string;
  confirmed: string;
  changesRequested: string;
  payBtn: string;
  priceLock: string;
  orderReady: string;
  retry: string;
  errBusy: string;
  cartUpdated: string;
}

export const STRINGS: Record<Locale, Strings> = {
  en: {
    tagline: "Mokadda hoyanne? Let's find it.",
    heroTitle: "Ayubowan! I'm Malli",
    heroSub:
      "Your shopping buddy for all of Kapruka — in English, සිංහල, or Tanglish.",
    greetingMorning: "Suba dawasak! Morning shopping? ☀️",
    greetingAfternoon: "Good afternoon! What shall we find today?",
    greetingEvening: "Late-night shopping ද? I'm here 🌙",
    occasionPrefix: "Coming up:",
    placeholder: "What are you looking for?",
    starters: [
      "I need wireless headphones under Rs. 15,000 🎧",
      "✨ Show me sarees — I want to try one on virtually",
      "Birthday gift for my mother under Rs. 5,000 🎁",
      "What can you deliver to Kandy by this weekend?",
      "Track my order VPAY827982BA 📦",
    ],
    thinking: "Malli is thinking…",
    searching: "Malli is checking the shelves…",
    gettingDetails: "Getting the details…",
    checkingDelivery: "Checking delivery…",
    placingOrder: "Placing your order…",
    trackingOrder: "Tracking your order…",
    preparingSummary: "Preparing your summary…",
    cartTitle: "Your cart",
    cartEmpty: "Cart's empty — ask Malli for ideas!",
    itemsTotal: "Items total",
    deliveryNote: "+ flat delivery fee per order (Malli checks it for your city)",
    checkoutBtn: "Checkout with Malli",
    confirmBtn: "Confirm order ✓",
    editBtn: "Edit",
    confirmed: "Confirmed",
    changesRequested: "Changes requested",
    payBtn: "Pay on Kapruka",
    priceLock: "Price locked for 60 minutes.",
    orderReady: "Order ready",
    retry: "Retry",
    errBusy: "Kapruka's a bit busy — that didn't work.",
    cartUpdated: "Cart updated",
  },
  si: {
    tagline: "මොකද්ද හොයන්නේ? අපි හොයමු.",
    heroTitle: "ආයුබෝවන්! මම මල්ලි",
    heroSub: "කප්රුකා එකේ ඕනම දෙයක් ගන්න මං උදව් කරන්නම් — සිංහලෙන්ම කතා කරන්න.",
    greetingMorning: "සුබ දවසක්! උදේම shopping ද? ☀️",
    greetingAfternoon: "සුබ සන්ධ්‍යාවක්! අද මොනවද හොයන්නේ?",
    greetingEvening: "රෑ වෙලා shopping ද? මම ඉන්නවා 🌙",
    occasionPrefix: "ළඟ එන:",
    placeholder: "මොකද්ද ඕනේ?",
    starters: [
      "මට headphones එකක් ඕනේ — රු. 15,000ට අඩුවෙන් 🎧",
      "✨ සාරි පෙන්නන්න — මට virtually ඇඳලා බලන්න ඕනේ",
      "අම්මට උපන්දින තෑග්ගක් — රු. 5,000ට අඩුවෙන් 🎁",
      "මේ සති අන්තය වෙද්දී නුවරට ගෙනත් දෙන්න පුළුවන් මොනවද?",
      "මගේ ඇණවුම track කරන්න VPAY827982BA 📦",
    ],
    thinking: "මල්ලි හිතනවා…",
    searching: "මල්ලි හොයනවා…",
    gettingDetails: "විස්තර ගන්නවා…",
    checkingDelivery: "ඩිලිවරි බලනවා…",
    placingOrder: "ඇණවුම දාන‍වා…",
    trackingOrder: "ඇණවුම හොයනවා…",
    preparingSummary: "සාරාංශය හදනවා…",
    cartTitle: "ඔයාගේ කාට් එක",
    cartEmpty: "කාට් එක හිස් — මල්ලිගෙන් අදහස් අහන්න!",
    itemsTotal: "භාණ්ඩ එකතුව",
    deliveryNote: "+ ඇණවුමකට එක ඩිලිවරි ගාස්තුවක් (මල්ලි ඔයාගේ නගරයට බලයි)",
    checkoutBtn: "මල්ලි එක්ක checkout",
    confirmBtn: "ඇණවුම තහවුරු කරන්න ✓",
    editBtn: "වෙනස් කරන්න",
    confirmed: "තහවුරු කළා",
    changesRequested: "වෙනස්කම් ඕනේ",
    payBtn: "Kapruka එකේ ගෙවන්න",
    priceLock: "මිල මිනිත්තු 60කට lock වෙලා.",
    orderReady: "ඇණවුම ලෑස්තියි",
    retry: "ආයෙ try කරන්න",
    errBusy: "කඩේ ටිකක් busy — ආයෙ try කරමු.",
    cartUpdated: "කාට් එක update වුණා",
  },
  ta: {
    tagline: "Mokadda hoyanne? Api hoyamu!",
    heroTitle: "Ayubowan! Mama Malli",
    heroSub: "Kapruka eke ona deyak ganna mama help karannam — Tanglish walinma katha karanna.",
    greetingMorning: "Suba dawasak! Ude ma shopping da? ☀️",
    greetingAfternoon: "Good afternoon machan! Ada mokadda hoyanne?",
    greetingEvening: "Raa wela shopping da? Mama innawa 🌙",
    occasionPrefix: "Langa enne:",
    placeholder: "Mokadda one?",
    starters: [
      "Mata headphones ekak one — Rs. 15,000ta adu 🎧",
      "✨ Saree pennanna — mata virtually andala balanna one",
      "Ammata birthday gift ekak — Rs. 5,000ta adu 🎁",
      "Machan, weekend eka weddi Kandy walata mokadda ewanna puluwan?",
      "Mage order eka track karanna VPAY827982BA 📦",
    ],
    thinking: "Malli hithanawa…",
    searching: "Malli hoyanawa…",
    gettingDetails: "Details ganna gaman…",
    checkingDelivery: "Delivery eka balanawa…",
    placingOrder: "Order eka danawa…",
    trackingOrder: "Order eka hoyanawa…",
    preparingSummary: "Summary eka hadanawa…",
    cartTitle: "Oyage cart eka",
    cartEmpty: "Cart eka empty — Malligen ideas ahanna!",
    itemsTotal: "Items total",
    deliveryNote: "+ order ekakata flat delivery fee ekak (Malli oyage city ekata balai)",
    checkoutBtn: "Malli ekka checkout",
    confirmBtn: "Order eka confirm ✓",
    editBtn: "Change karanna",
    confirmed: "Confirm una",
    changesRequested: "Changes one",
    payBtn: "Kapruka eke pay karanna",
    priceLock: "Price eka minutes 60kata lock.",
    orderReady: "Order eka ready",
    retry: "Aye try karanna",
    errBusy: "Kade tikak busy — aye try karamu.",
    cartUpdated: "Cart eka update una",
  },
};
