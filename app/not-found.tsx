import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex flex-col flex-1 items-center justify-center gap-4 text-center px-6">
      <p className="text-5xl">🛍️</p>
      <h1 className="text-2xl font-semibold">Aiyo, page eka nemei!</h1>
      <p className="text-zinc-500 max-w-sm">
        This shelf is empty — but Malli knows where everything else is.
      </p>
      <Link
        href="/"
        className="rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 font-medium px-5 py-2.5"
      >
        Chat with Malli
      </Link>
    </div>
  );
}
