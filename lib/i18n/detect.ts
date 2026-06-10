// Language detection shared by client (UI chrome) and server (model routing).
// Cheap and deterministic — the model itself handles the nuances of replying.

export type Locale = "en" | "si" | "ta"; // ta = Tanglish (romanized Sinhala mix)

const SINHALA_SCRIPT = /[඀-෿]/;

// Distinctive romanized-Sinhala tokens. Deliberately excludes words that are
// also common English ("one", "eka" stays — not English) to avoid false hits.
const TANGLISH_TOKENS =
  /\b(mokadda|mokada|monawada|puluwanda|puluwan|machan|machang|kohomada|thiyenawa|thiyenwa|thiyenne|tiyenne|ewanna|ewannam|hoyanna|hoyanne|hoyala|balanna|ganna|denna|karanna|gedara|kade|tikak|hodai|hondai|lassanai|salli|gaana|ekak|ekata|walata|wage|kiyada|amma|ammata|thaththa|aiya|nangi|akka|malli|oyata|mata|api|aurudu|avurudu|poya|wesak|vesak|tagi|thagi|thagga)\b/i;

export function detectLocale(text: string): Locale {
  if (SINHALA_SCRIPT.test(text)) return "si";
  if (TANGLISH_TOKENS.test(text)) return "ta";
  return "en";
}
