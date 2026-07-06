export function SkeletonCard() {
  return (
    <div className="w-44 sm:w-52 lg:w-60 xl:w-64 shrink-0 rounded-2xl border border-zinc-200 dark:border-zinc-800 overflow-hidden">
      <div className="aspect-square bg-zinc-200 dark:bg-zinc-800 animate-pulse" />
      <div className="p-3 space-y-2">
        <div className="h-3 rounded bg-zinc-200 dark:bg-zinc-800 animate-pulse" />
        <div className="h-3 w-2/3 rounded bg-zinc-200 dark:bg-zinc-800 animate-pulse" />
        <div className="h-7 rounded-lg bg-zinc-200 dark:bg-zinc-800 animate-pulse" />
      </div>
    </div>
  );
}

export function SkeletonCarousel({ caption }: { caption?: string }) {
  return (
    <div className="space-y-1.5">
      {caption && (
        <p className="text-xs italic text-zinc-400">{caption}</p>
      )}
      <div className="-mx-4 px-4 lg:-mx-8 lg:px-8 flex gap-3 lg:gap-4 overflow-hidden">
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
        <div className="hidden lg:block"><SkeletonCard /></div>
        <div className="hidden xl:block"><SkeletonCard /></div>
      </div>
    </div>
  );
}

export function SkeletonLine({ caption }: { caption?: string }) {
  return (
    <div className="space-y-1.5">
      {caption && <p className="text-xs italic text-zinc-400">{caption}</p>}
      <div className="h-10 w-64 rounded-xl bg-zinc-200 dark:bg-zinc-800 animate-pulse" />
    </div>
  );
}
