"use client";

import { create } from "zustand";

export interface TryOnProduct {
  id: string;
  name: string;
  price: number | null;
  imageUrl: string;
}

interface TryOnState {
  open: boolean;
  product: TryOnProduct | null;
  status: "idle" | "generating" | "done" | "error";
  /** data URL of the source the user chose (photo or avatar) */
  source: string | null;
  result: string | null;
  error: string | null;
  openFor: (product: TryOnProduct) => void;
  close: () => void;
  setSource: (dataUrl: string | null) => void;
  setGenerating: () => void;
  setResult: (dataUrl: string) => void;
  setError: (message: string) => void;
}

export const useTryOnStore = create<TryOnState>((set) => ({
  open: false,
  product: null,
  status: "idle",
  source: null,
  result: null,
  error: null,
  openFor: (product) =>
    set({ open: true, product, status: "idle", result: null, error: null }),
  close: () => set({ open: false }),
  setSource: (source) => set({ source }),
  setGenerating: () => set({ status: "generating", error: null }),
  setResult: (result) => set({ status: "done", result }),
  setError: (error) => set({ status: "error", error }),
}));

const AVATAR_KEY = "malli-avatar";

export function getSavedAvatar(): string | null {
  try {
    return localStorage.getItem(AVATAR_KEY);
  } catch {
    return null;
  }
}

export function saveAvatar(dataUrl: string): void {
  try {
    localStorage.setItem(AVATAR_KEY, dataUrl);
  } catch {
    // storage full — avatar just won't persist
  }
}

export function deleteAvatar(): void {
  try {
    localStorage.removeItem(AVATAR_KEY);
  } catch {}
}

/** Downscale a user photo to ≤1024px JPEG before upload. */
export async function downscaleImage(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1024 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.88);
}
