import type { Metadata } from "next";
import Link from "next/link";
import MenuBrowser from "@/components/menu-browser";

export const metadata: Metadata = {
  title: "Explore the Menu",
  description: "Search and explore the Friday Restaurant menu.",
};

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q = "" } = await searchParams;
  const query = q.trim().slice(0, 100);

  return (
    <main className="min-h-[65vh] bg-[#fcfcfc] py-12 md:py-16">
      <div className="shell">
        <Link
          href="/"
          className="mb-6 inline-flex text-sm font-bold text-stone-500 transition hover:text-friday"
        >
          ← Back to home
        </Link>
        <div className="mb-8">
          <p className="mb-3 text-xs font-bold uppercase tracking-[.3em] text-friday">
            Find your next favorite
          </p>
          <h1 className="font-display text-4xl leading-tight md:text-5xl">
            Explore the menu
          </h1>
          <p className="mt-3 text-stone-600">
            Search dishes or browse by category.
          </p>
        </div>
        <MenuBrowser key={query} mode="explore" initialQuery={query} />
      </div>
    </main>
  );
}
