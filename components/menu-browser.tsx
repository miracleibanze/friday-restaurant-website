"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { FoodGridSkeleton } from "@/components/loading-skeletons";
import {
  buttonClass,
  FoodCard,
  inputClass,
  useAddFood,
} from "@/components/storefront-ui";
import type { Food } from "@/lib/menu-data";

const categories = [
  { label: "All", value: "all" },
  { label: "Chicken", value: "chicken" },
  { label: "Fish", value: "fish" },
  { label: "Burgers", value: "burgers" },
];

type MenuResponse = {
  items: Food[];
  total: number;
  page: number;
  pages: number;
};

export default function MenuBrowser({
  mode = "home",
  initialQuery = "",
}: {
  mode?: "home" | "explore";
  initialQuery?: string;
}) {
  const router = useRouter();
  const add = useAddFood();
  const [category, setCategory] = useState("all");
  const [searchInput, setSearchInput] = useState(initialQuery);
  const [search, setSearch] = useState(initialQuery);
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<MenuResponse>({
    items: [],
    total: 0,
    page: 1,
    pages: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const params = new URLSearchParams({
      page: String(page),
      pageSize: "12",
      category,
    });
    if (search) params.set("search", search);

    setLoading(true);
    setError("");
    fetch(`/api/menu?${params}`, { signal: controller.signal })
      .then(async (response) => {
        const data = await response.json();
        console.log(response);
        if (!response.ok)
          throw new Error(data.error || "Could not load the menu.");
        if (!Array.isArray(data.items)) {
          throw new Error("The menu response is invalid.");
        }
        if (active) {
          setResult({
            items: data.items,
            total: Number(data.total) || 0,
            page: Number(data.page) || 1,
            pages: Number(data.pages) || 0,
          });
        }
      })
      .catch((cause: unknown) => {
        if (
          !active ||
          (cause instanceof DOMException && cause.name === "AbortError")
        )
          return;
        console.error("Could not load filtered storefront menu.", cause);
        setError("Could not load the menu. Please try again.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [category, page, search, attempt]);

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextSearch = searchInput.trim();
    const query = nextSearch ? `?q=${encodeURIComponent(nextSearch)}` : "";
    if (mode === "explore") {
      setSearch(nextSearch);
      setPage(1);
    }
    router.push(`/explore${query}`);
  }

  return (
    <div>
      <form
        onSubmit={submitSearch}
        className="mb-6 flex w-full max-w-2xl gap-2"
        role="search"
      >
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">Search dishes</span>
          <Search
            aria-hidden="true"
            size={18}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-400"
          />
          <input
            className={`${inputClass} pl-11`}
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search for a dish..."
          />
        </label>
        <button type="submit" className={buttonClass}>
          Search
        </button>
      </form>

      {mode === "home" && (
        <nav
          aria-label="Menu categories"
          className="mb-8 flex gap-2 overflow-x-auto pb-2"
        >
          {categories.map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={category === item.value}
              onClick={() => {
                setCategory(item.value);
                setPage(1);
              }}
              className={`shrink-0 rounded-full border px-5 py-2.5 text-sm font-bold transition ${
                category === item.value
                  ? "border-charcoal bg-charcoal text-white"
                  : "border-stone-200 bg-white text-stone-600 hover:border-friday hover:text-friday"
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
      )}

      {mode === "explore" && (
        <nav aria-label="Explore menu categories" className="mb-8 flex gap-2">
          {categories.map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={category === item.value}
              onClick={() => {
                setCategory(item.value);
                setPage(1);
              }}
              className={`rounded-full border px-4 py-2 text-sm font-bold transition ${
                category === item.value
                  ? "border-charcoal bg-charcoal text-white"
                  : "border-stone-200 bg-white text-stone-600 hover:border-friday hover:text-friday"
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
      )}

      {search && (
        <p className="mb-5 text-sm text-stone-500">
          {result.total} {result.total === 1 ? "result" : "results"} for{" "}
          <strong className="text-charcoal">“{search}”</strong>
        </p>
      )}

      {loading ? (
        <FoodGridSkeleton count={6} />
      ) : error ? (
        <div className="w-full py-10 text-center">
          <p role="alert" className="text-red-700">
            {error}
          </p>
          <button
            type="button"
            onClick={() => setAttempt((current) => current + 1)}
            className={`${buttonClass} mt-5`}
          >
            Try again
          </button>
        </div>
      ) : result.items.length > 0 ? (
        <>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {result.items.map((food) => (
              <FoodCard key={food.id} food={food} add={add} />
            ))}
          </div>
          {result.pages > 1 && (
            <div className="mt-9 flex items-center justify-center gap-4">
              <button
                type="button"
                disabled={result.page <= 1}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-white px-4 py-2.5 text-sm font-bold disabled:opacity-40"
              >
                <ChevronLeft size={17} /> Previous
              </button>
              <span className="text-sm font-semibold text-stone-500">
                Page {result.page} of {result.pages}
              </span>
              <button
                type="button"
                disabled={result.page >= result.pages}
                onClick={() => setPage((current) => current + 1)}
                className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-white px-4 py-2.5 text-sm font-bold disabled:opacity-40"
              >
                Next <ChevronRight size={17} />
              </button>
            </div>
          )}
        </>
      ) : (
        <p className="w-full py-10 text-center text-stone-500">
          {search
            ? "No dishes matched your search."
            : "No menu items are currently available."}
        </p>
      )}
    </div>
  );
}
