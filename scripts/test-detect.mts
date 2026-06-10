// Unit test for the language detector.
// Run: npx tsx scripts/test-detect.mts
import { detectLocale } from "../lib/i18n/detect";

const cases: Array<[string, string]> = [
  ["Find me a birthday gift under 5000", "en"],
  ["I want one of those chocolates", "en"], // "one" must NOT trigger tanglish
  ["Track my order please", "en"],
  ["අම්මට උපන්දින තෑග්ගක් ඕනේ", "si"],
  ["ස්තුතියි මල්ලි!", "si"],
  ["ammata birthday gift ekak hoyanna one", "ta"],
  ["machan meka kandy walata ewanna puluwanda?", "ta"],
  ["mokadda thiyenne chocolates walin?", "ta"],
  ["price eka kiyada?", "ta"],
  ["Avurudu gift ideas?", "ta"],
];

let failures = 0;
for (const [text, expected] of cases) {
  const got = detectLocale(text);
  const pass = got === expected;
  if (!pass) failures++;
  console.log(`${pass ? "PASS" : "FAIL"}  [${expected}→${got}] ${text}`);
}
console.log(failures === 0 ? "\nALL PASS" : `\n${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
