"use client";

import { useEffect, useState, type SubmitEvent } from "react";
import Link from "next/link";
import { createClient } from "@/utils/supabase/client";
import AddBookActions from "@/components/AddBookActions";
import { fetchEditionCounts } from "@/app/books/actions";
import { useShelf } from "@/utils/use-shelf";

type HardcoverBook = {
  id: number | string;
  title: string;
  slug?: string;
  author_names?: string[] | null;
  image?: string | null;
  release_year?: number | null;
  pages?: number | null;
  isbns?: string[] | null;
  hardcoverId?: number | null;
  source: "library" | "hardcover";
};

type SearchResponse = {
  results?: HardcoverBook[];
  error?: string;
};

async function searchLibrary(term: string): Promise<HardcoverBook[]> {
  // treat what the user typed as plain text, not as filter syntax
  const pattern = `%${term.replace(/[\\%_]/g, "\\$&")}%`;
  const value = `"${pattern.replace(/[\\"]/g, "\\$&")}"`;

  const { data, error } = await createClient()
    .from("book")
    .select("id, title, author, cover, page, hardcover_id")
    .or(`title.ilike.${value},author.ilike.${value}`)
    .limit(10);

  if (error) throw new Error(error.message);

  return data.map((b) => ({
    id: b.id,
    title: b.title,
    author_names: b.author ? [b.author] : null,
    image: b.cover,
    pages: b.page,
    hardcoverId: b.hardcover_id,
    source: "library" as const,
  }));
}

async function searchHardcover(term: string): Promise<HardcoverBook[]> {
  const response = await fetch(`/api/books/search?q=${encodeURIComponent(term)}`);
  const data = (await response.json()) as SearchResponse;
  if (!response.ok) throw new Error(data.error ?? "Failed to search for books.");
  return (data.results ?? []).map((b) => ({ ...b, source: "hardcover" as const }));
}

// used to spot the same book in both sources
function bookKey(b: HardcoverBook) {
  const clean = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  return `${clean(b.title)}|${clean(b.author_names?.[0] ?? "")}`;
}

// editions need a Hardcover id; manually added books don't have one
function hardcoverIdOf(b: HardcoverBook) {
  return b.source === "hardcover" ? Number(b.id) : b.hardcoverId ?? null;
}

export default function BookSearch() {
  const [query, setQuery] = useState("");
  const [books, setBooks] = useState<HardcoverBook[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searched, setSearched] = useState(false);
  const [counts, setCounts] = useState<Record<number, number>>({});
  const { shelf, reload } = useShelf();

  // the search is kept in the URL, so "Back" restores your results
  useEffect(() => {
    const saved = new URLSearchParams(window.location.search).get("q");
    if (saved) {
      setQuery(saved);
      runSearch(saved);
    }
  }, []);

  async function handleSearch(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    const searchTerm = query.trim();

    if (searchTerm.length < 2) {
      setError("Enter at least 2 characters to search.");
      return;
    }

    window.history.replaceState(null, "", `?q=${encodeURIComponent(searchTerm)}`);
    await runSearch(searchTerm);
  }

  async function runSearch(searchTerm: string) {
    setLoading(true);
    setError("");
    setBooks([]);
    setSearched(false);
    setCounts({});

    const [mine, hardcover] = await Promise.allSettled([
      searchLibrary(searchTerm),
      searchHardcover(searchTerm),
    ]);

    const local = mine.status === "fulfilled" ? mine.value : [];
    const seen = new Set(local.map(bookKey));
    const remote =
      hardcover.status === "fulfilled"
        ? hardcover.value.filter((b) => !seen.has(bookKey(b)))
        : [];

    if (mine.status === "rejected" || hardcover.status === "rejected") {
      setError("Some results couldn't be loaded.");
    }

    const results = [...local, ...remote];
    setBooks(results);
    setSearched(true);
    setLoading(false);

    const ids = results.flatMap((b) => hardcoverIdOf(b) ?? []);
    if (ids.length) {
      fetchEditionCounts(ids).then(setCounts).catch(console.error);
    }
  }

  return (
    <section className="w-full">
      <form
        onSubmit={handleSearch}
        className="flex flex-row mb-8"
      >
        <input
          type="search"
          placeholder="Search by title, author, or ISBN..."
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="input input-bordered rounded-none rounded-l-sm w-full"
          aria-label="Search books"
          required
        />

        <button
          type="submit"
          className="btn btn-primary rounded-none rounded-r-sm"
          disabled={loading || query.trim().length < 2}
        >
          {loading ? "Searching..." : "Search"}
        </button>
      </form>

      {error && (
        <p className="mt-4 text-error" role="alert">
          {error}
        </p>
      )}

      {loading && (
        <div className="mt-8 flex justify-center">
          <span className="loading loading-spinner loading-lg" />
        </div>
      )}

      {searched && !loading && books.length === 0 && !error && (
        <div className="mt-8 text-center">
          <p className="font-medium">No books found.</p>
          <p className="mt-1 text-sm opacity-70">
            Try another title, author, or ISBN, or add the book manually.
          </p>
        </div>
      )}

      {!loading && books.length > 0 && (
        <>
          <ul className="list w-full bg-base-100 rounded-sm border-2 border-base-content/10">
            <li className="p-4 pb-2 text-xs opacity-60 tracking-wide">Found {books.length} results</li>
            {books.map((book) => {
              const key = `${book.source}-${book.id}`;
              const hardcoverId = hardcoverIdOf(book);

              return (
              <li key={key} className="list-row grid grid-cols-1! grid-flow-row!">
                <div className="flex w-full gap-4">
                    <div>
                      {book.image ? (
                        <img
                          src={book.image}
                          alt={`Cover of ${book.title}`}
                          loading="lazy"
                          className="aspect-2/3 w-28 bg-base-200 rounded-sm shadow-lg object-contain"
                        />
                      ) : (
                        <div className="flex aspect-2/3 w-28 items-center justify-center bg-base-200 p-4 text-center text-sm opacity-60">
                          Cover not available
                        </div>
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 w-50 lg:w-150">
                        <div className="min-w-0 truncate font-bold text-2xl font-[--noto-serif]">{book.title}</div>
                        {hardcoverId && counts[hardcoverId] !== 0 && (
                          <Link href={`/books/editions/${hardcoverId}`} className="btn btn-xs shrink-0">
                            {counts[hardcoverId] === undefined
                              ? "View editions"
                              : `${counts[hardcoverId]} ${counts[hardcoverId] === 1 ? "edition" : "editions"} available`}
                          </Link>
                        )}
                      </div>
                      {book.source === "library" && (
                        <span className="badge badge-primary badge-sm">In our library</span>
                      )}
                      <div className="text-sm font-semibold truncate w-50 lg:w-150 opacity-80">
                        {book.author_names?.length
                        ? book.author_names.join(", ")
                        : "Unknown author"}
                      </div>
                      <div className="mt-auto text-sm opacity-80">
                        {book.release_year && (
                          <span>{book.release_year}</span>
                        )}
                        {book.release_year && book.pages && (
                          <span> · </span>
                        )}
                        {book.pages && (
                          <span>{book.pages} pages</span>
                        )}
                      </div>
                    </div>
                  <AddBookActions
                    current={shelf.find((s) =>
                      book.source === "library"
                        ? s.bookId === book.id
                        : s.hardcoverId === hardcoverId
                    )}
                    onSaved={reload}
                    book={
                      book.source === "library"
                        ? { bookId: String(book.id), title: book.title, author: book.author_names?.join(", ") ?? null }
                        : {
                            hardcoverId: Number(book.id),
                            title: book.title,
                            author: book.author_names?.join(", ") ?? null,
                            cover: book.image,
                            pages: book.pages,
                          }
                    }
                  />
                </div>
              </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}
