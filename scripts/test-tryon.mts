// Direct Gemini try-on diagnostic — surfaces the raw error the route masks.
// Run: npx tsx scripts/test-tryon.mts [path-to-photo.jpg]
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { GoogleGenAI } from "@google/genai";

// load .env manually (tsx doesn't)
for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) {
  const m = line.match(/^([A-Z_]+)=(.*)$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim();
}

const key = process.env.GOOGLE_API_KEY;
if (!key) throw new Error("GOOGLE_API_KEY missing");
console.log(`key: ${key.slice(0, 6)}…${key.slice(-4)} (${key.length} chars)`);

// person image: CLI arg, else generate a simple placeholder via canvas-free PNG
const photoPath = process.argv[2];
let personData: string;
let personMime = "image/jpeg";
if (photoPath && existsSync(photoPath)) {
  personData = readFileSync(photoPath).toString("base64");
  if (photoPath.endsWith(".png")) personMime = "image/png";
  console.log(`photo: ${photoPath} (${Math.round(personData.length / 1024)}KB b64)`);
} else {
  // 1x1 white PNG — enough to see whether the API call itself succeeds
  personData =
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=";
  personMime = "image/png";
  console.log("photo: (1x1 placeholder — pass a real photo path for a true test)");
}

// product image: fetch a real Kapruka saree image like the route does
const productUrl =
  "https://static2.kapruka.com/product-image/width=330,quality=93,f=auto/shops/specialGifts/productImages/1759924109207_ma333.jpg";
const res = await fetch(productUrl, { signal: AbortSignal.timeout(10_000) });
console.log(`product image fetch: HTTP ${res.status} (${res.headers.get("content-type")})`);
const productData = Buffer.from(await res.arrayBuffer()).toString("base64");

const ai = new GoogleGenAI({ apiKey: key });
try {
  const result = await ai.models.generateContent({
    model: "gemini-2.5-flash-image",
    contents: [
      {
        role: "user",
        parts: [
          { inlineData: { mimeType: personMime, data: personData } },
          { inlineData: { mimeType: "image/jpeg", data: productData } },
          {
            text: "Virtual try-on. The first image is a person; the second is a saree. Edit the first image so the person is wearing the saree. Output only the edited image.",
          },
        ],
      },
    ],
  });
  const parts = result.candidates?.[0]?.content?.parts ?? [];
  const img = parts.find((p) => p.inlineData?.data);
  const txt = parts.find((p) => p.text)?.text;
  if (img?.inlineData?.data) {
    writeFileSync("scripts/tryon-result.png", Buffer.from(img.inlineData.data, "base64"));
    console.log("SUCCESS — image written to scripts/tryon-result.png");
  } else {
    console.log("NO IMAGE returned. Text response:", txt?.slice(0, 500));
    console.log("finishReason:", result.candidates?.[0]?.finishReason);
  }
} catch (e) {
  console.error("GEMINI ERROR:");
  console.error(String(e).slice(0, 1500));
}
