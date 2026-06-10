"use client";

// The Virtual Try-On Studio. Upload a photo (or reuse your saved virtual
// character), Gemini fits the product onto it, and a before/after slider
// shows the result. Photos go straight to /api/tryon — never into chat
// context, never stored server-side.

import { useRef, useState } from "react";
import {
  X,
  Upload,
  Sparkles,
  ShoppingBag,
  Check,
  UserRound,
  Trash2,
} from "lucide-react";
import {
  useTryOnStore,
  getSavedAvatar,
  saveAvatar,
  deleteAvatar,
  downscaleImage,
} from "@/lib/tryon/store";
import { useCartStore, formatLKR } from "@/lib/cart/store";

function CompareSlider({ before, after }: { before: string; after: string }) {
  const [pos, setPos] = useState(50);
  return (
    <div className="relative aspect-[3/4] rounded-xl overflow-hidden select-none bg-zinc-100 dark:bg-zinc-800">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={after} alt="After" className="absolute inset-0 w-full h-full object-cover" />
      <div
        className="absolute inset-0 overflow-hidden"
        style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={before} alt="Before" className="absolute inset-0 w-full h-full object-cover" />
      </div>
      <div
        className="absolute top-0 bottom-0 w-0.5 bg-white shadow"
        style={{ left: `${pos}%` }}
      />
      <input
        type="range"
        min={0}
        max={100}
        value={pos}
        onChange={(e) => setPos(Number(e.target.value))}
        className="absolute inset-x-0 bottom-2 mx-4 accent-white"
        aria-label="Compare before and after"
      />
      <span className="absolute top-2 left-2 text-[10px] font-medium bg-black/50 text-white rounded-full px-2 py-0.5">
        Before
      </span>
      <span className="absolute top-2 right-2 text-[10px] font-medium bg-black/50 text-white rounded-full px-2 py-0.5">
        After
      </span>
    </div>
  );
}

export function TryOnSheet() {
  const {
    open,
    product,
    status,
    source,
    result,
    error,
    close,
    setSource,
    setGenerating,
    setResult,
    setError,
  } = useTryOnStore();
  const add = useCartStore((s) => s.add);
  const fileRef = useRef<HTMLInputElement>(null);
  const [avatar, setAvatar] = useState<string | null>(null);
  const [makingAvatar, setMakingAvatar] = useState(false);
  const [justAdded, setJustAdded] = useState(false);

  // read avatar lazily on open (localStorage isn't available during SSR)
  if (open && avatar === null) {
    const saved = getSavedAvatar();
    if (saved) setAvatar(saved);
  }

  if (!open || !product) return null;

  async function generate(personImage: string) {
    if (!product) return;
    setSource(personImage);
    setGenerating();
    try {
      const res = await fetch("/api/tryon", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          mode: "tryon",
          personImage,
          productImageUrl: product.imageUrl,
          productName: product.name,
        }),
      });
      const json = await res.json();
      if (!json.ok) throw new Error(json.error);
      setResult(json.image);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Try-on failed — try again.");
    }
  }

  async function onFile(file: File | undefined) {
    if (!file) return;
    const dataUrl = await downscaleImage(file);
    await generate(dataUrl);
  }

  async function makeAvatar(file: File | undefined) {
    if (!file) return;
    setMakingAvatar(true);
    try {
      const dataUrl = await downscaleImage(file);
      const res = await fetch("/api/tryon", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ mode: "avatar", personImage: dataUrl }),
      });
      const json = await res.json();
      if (!json.ok) throw new Error(json.error);
      saveAvatar(json.image);
      setAvatar(json.image);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Avatar failed — try again.");
    } finally {
      setMakingAvatar(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-black/50" onClick={close} />
      <div className="absolute inset-x-0 bottom-0 sm:inset-0 sm:m-auto sm:max-w-md sm:h-fit sm:max-h-[90dvh] bg-white dark:bg-zinc-900 rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        <header className="flex items-center justify-between px-5 py-4 border-b border-zinc-200 dark:border-zinc-800">
          <div>
            <h2 className="font-semibold flex items-center gap-1.5">
              <Sparkles size={16} className="text-violet-500" /> Virtual Try-On
            </h2>
            <p className="text-xs text-zinc-500 truncate max-w-60">
              {product.name}
            </p>
          </div>
          <button onClick={close} aria-label="Close try-on">
            <X size={18} />
          </button>
        </header>

        <div className="p-5 overflow-y-auto space-y-4">
          {status === "idle" && (
            <>
              <div className="flex gap-3 items-center">
                <div className="w-20 h-20 rounded-xl overflow-hidden bg-zinc-100 dark:bg-zinc-800 shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={product.imageUrl} alt="" className="w-full h-full object-cover" />
                </div>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                  Upload a photo (or use your virtual character) and see this on
                  you before buying.
                </p>
              </div>

              <button
                onClick={() => fileRef.current?.click()}
                className="w-full rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 font-medium py-3 inline-flex items-center justify-center gap-2"
              >
                <Upload size={16} /> Upload a photo
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                capture="user"
                hidden
                onChange={(e) => onFile(e.target.files?.[0])}
              />

              {avatar ? (
                <div className="flex items-center gap-3 rounded-xl border border-zinc-200 dark:border-zinc-800 p-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={avatar}
                    alt="Your virtual character"
                    className="w-12 h-12 rounded-full object-cover"
                  />
                  <button
                    onClick={() => generate(avatar)}
                    className="flex-1 text-left text-sm font-medium"
                  >
                    Use my virtual character
                  </button>
                  <button
                    onClick={() => {
                      deleteAvatar();
                      setAvatar(null);
                    }}
                    aria-label="Delete virtual character"
                    className="text-zinc-400"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ) : (
                <label className="w-full rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 py-3 inline-flex items-center justify-center gap-2 text-sm text-zinc-600 dark:text-zinc-400 cursor-pointer">
                  <UserRound size={15} />
                  {makingAvatar
                    ? "Creating your character…"
                    : "Create a reusable virtual character"}
                  <input
                    type="file"
                    accept="image/*"
                    hidden
                    disabled={makingAvatar}
                    onChange={(e) => makeAvatar(e.target.files?.[0])}
                  />
                </label>
              )}

              <p className="text-[11px] text-zinc-400 text-center">
                🔒 Your photo is processed in memory for this one image and never
                stored on our servers.
              </p>
            </>
          )}

          {status === "generating" && (
            <div className="py-10 text-center space-y-3">
              <div className="mx-auto w-12 h-12 rounded-full border-4 border-violet-200 border-t-violet-500 animate-spin" />
              <p className="text-sm text-zinc-500">
                Fitting it on you… ✨ (10–20 seconds)
              </p>
            </div>
          )}

          {status === "error" && (
            <div className="py-6 text-center space-y-3">
              <p className="text-sm text-amber-600">{error}</p>
              <button
                onClick={() => useTryOnStore.setState({ status: "idle" })}
                className="rounded-xl border border-zinc-300 dark:border-zinc-700 px-4 py-2 text-sm"
              >
                Try again
              </button>
            </div>
          )}

          {status === "done" && result && source && (
            <>
              <CompareSlider before={source} after={result} />
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    add({
                      productId: product.id,
                      name: product.name,
                      price: product.price,
                      currency: "LKR",
                      imageUrl: product.imageUrl,
                    });
                    setJustAdded(true);
                    setTimeout(() => setJustAdded(false), 1500);
                  }}
                  className="flex-1 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 font-medium py-2.5 text-sm inline-flex items-center justify-center gap-1.5"
                >
                  {justAdded ? <Check size={15} /> : <ShoppingBag size={15} />}
                  {justAdded
                    ? "Added!"
                    : `Add to cart · ${formatLKR(product.price)}`}
                </button>
                <button
                  onClick={() => useTryOnStore.setState({ status: "idle" })}
                  className="rounded-xl border border-zinc-300 dark:border-zinc-700 px-4 text-sm"
                >
                  Redo
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
