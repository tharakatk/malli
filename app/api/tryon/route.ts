// Virtual try-on: person photo (+ product image) → Gemini 2.5 Flash Image →
// composited result. Photos are processed in memory only — never stored.
// This path deliberately bypasses the chat model: Claude never sees the image.

import { GoogleGenAI } from "@google/genai";
import { rateLimit, clientIp } from "@/lib/ratelimit";

export const maxDuration = 60;

const TRYON_LIMIT = 10; // per IP per hour — cost control
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

interface TryOnRequest {
  mode: "tryon" | "avatar";
  /** data URL (image/jpeg|png|webp), client-downscaled to ≤1024px */
  personImage: string;
  /** required for mode=tryon */
  productImageUrl?: string;
  productName?: string;
}

function dataUrlToInline(dataUrl: string) {
  const match = dataUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/);
  if (!match) return null;
  const [, mimeType, data] = match;
  if (Buffer.byteLength(data, "base64") > MAX_IMAGE_BYTES) return null;
  return { mimeType, data };
}

async function fetchProductImage(url: string) {
  const allowed =
    /^https:\/\/([\w-]+\.)*(kapruka\.com|shopify\.com|cdn\.shopify\.com)\//.test(
      url
    );
  if (!allowed) throw new Error("product image host not allowed");
  const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`product image fetch failed (${res.status})`);
  const mimeType = res.headers.get("content-type") ?? "image/jpeg";
  const data = Buffer.from(await res.arrayBuffer()).toString("base64");
  return { mimeType: mimeType.split(";")[0], data };
}

const TRYON_PROMPT = (productName: string) =>
  `Virtual try-on. The first image is a person; the second image is a product: ${productName}. ` +
  `Edit the first image so the person is realistically wearing/using the product — correct fit, drape, ` +
  `lighting and shadows. Keep the person's face, body, pose, and the background EXACTLY as in the original. ` +
  `Photorealistic. Output only the edited image.`;

const AVATAR_PROMPT =
  `Create a friendly, stylized 3D-animation-style avatar of the person in this photo: full body, ` +
  `front-facing, standing, on a clean soft-gradient studio background. Keep their recognizable features — ` +
  `face shape, hairstyle, skin tone, build — but in a polished cartoon style. Output only the image.`;

export async function POST(req: Request) {
  if (!process.env.GOOGLE_API_KEY) {
    return Response.json(
      { ok: false, error: "Try-on isn't configured yet (missing GOOGLE_API_KEY)." },
      { status: 503 }
    );
  }

  const ip = clientIp(req);
  const { allowed, remaining } = rateLimit(ip, "tryon", TRYON_LIMIT, 3_600_000);
  if (!allowed) {
    return Response.json(
      { ok: false, error: "Try-on limit reached for now — try again in a bit!" },
      { status: 429 }
    );
  }

  let body: TryOnRequest;
  try {
    body = await req.json();
  } catch {
    return Response.json({ ok: false, error: "bad request" }, { status: 400 });
  }

  const person = body.personImage ? dataUrlToInline(body.personImage) : null;
  if (!person) {
    return Response.json(
      { ok: false, error: "Photo missing or too large (max 4MB)." },
      { status: 400 }
    );
  }

  try {
    const parts: Array<
      { inlineData: { mimeType: string; data: string } } | { text: string }
    > = [{ inlineData: person }];

    if (body.mode === "tryon") {
      if (!body.productImageUrl) {
        return Response.json(
          { ok: false, error: "productImageUrl required" },
          { status: 400 }
        );
      }
      parts.push({ inlineData: await fetchProductImage(body.productImageUrl) });
      parts.push({ text: TRYON_PROMPT(body.productName ?? "the product") });
    } else {
      parts.push({ text: AVATAR_PROMPT });
    }

    const ai = new GoogleGenAI({ apiKey: process.env.GOOGLE_API_KEY });
    const result = await ai.models.generateContent({
      model: "gemini-2.5-flash-image",
      contents: [{ role: "user", parts }],
    });

    const imagePart = result.candidates?.[0]?.content?.parts?.find(
      (p) => p.inlineData?.data
    );
    if (!imagePart?.inlineData) {
      const refusal = result.candidates?.[0]?.content?.parts?.find(
        (p) => p.text
      )?.text;
      console.error(
        JSON.stringify({ at: "tryon", noImage: true, refusal: refusal?.slice(0, 200) })
      );
      return Response.json(
        { ok: false, error: "Couldn't generate that one — try a different photo." },
        { status: 502 }
      );
    }

    return Response.json({
      ok: true,
      image: `data:${imagePart.inlineData.mimeType ?? "image/png"};base64,${imagePart.inlineData.data}`,
      remaining,
    });
  } catch (e) {
    const msg = String(e);
    console.error(JSON.stringify({ at: "tryon", error: msg.slice(0, 300) }));
    if (/RESOURCE_EXHAUSTED|"code":429/.test(msg)) {
      return Response.json(
        {
          ok: false,
          error:
            "Image quota exhausted on the Google API key — the free tier has no image-generation allowance. Enable billing at aistudio.google.com or retry later.",
        },
        { status: 429 }
      );
    }
    if (/API key not valid|PERMISSION_DENIED|"code":403/.test(msg)) {
      return Response.json(
        { ok: false, error: "The Google API key was rejected — check GOOGLE_API_KEY." },
        { status: 502 }
      );
    }
    return Response.json(
      { ok: false, error: "Try-on hit a snag — please try again." },
      { status: 502 }
    );
  }
}
