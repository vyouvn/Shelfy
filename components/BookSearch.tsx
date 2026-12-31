"use client";

import { Suspense, useEffect, useRef, useState, type SubmitEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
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
};

type SearchResponse = {
  results?: HardcoverBook[];
  error?: string;
};

async function searchHardcover(term: string): Promise<HardcoverBook[]> {
  const response = await fetch(`/api/books/search?q=${encodeURIComponent(term)}`);
  const data = (await response.json()) as SearchResponse;
  if (!response.ok) throw new Error(data.error ?? "Failed to search for books.");
  return data.results ?? [];
}

// useSearchParams needs a Suspense boundary around it
export default function BookSearch() {
  return (
    <Suspense>
      <BookSearchResults />
    </Suspense>
  );
}

function BookSearchResults() {
  const [query, setQuery] = useState("");
  const [books, setBooks] = useState<HardcoverBook[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searched, setSearched] = useState(false);
  const [counts, setCounts] = useState<Record<number, number>>({});
  const { shelf, reload } = useShelf();

  const urlQuery = useSearchParams().get("q")?.trim() ?? "";
  const latest = useRef(0); // ignores replies from older searches

  // runs on first load, after "Back", and when the navbar search changes ?q=
  useEffect(() => {
    setQuery(urlQuery);
    if (urlQuery.length >= 2) {
      runSearch(urlQuery);
    } else {
      latest.current++;
      setBooks([]);
      setSearched(false);
      setLoading(false);
      setError("");
    }
  }, [urlQuery]);

  async function handleSearch(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    const searchTerm = query.trim();

    if (searchTerm.length < 2) {
      setError("Enter at least 2 characters to search.");
      return;
    }

    if (searchTerm === urlQuery) {
      await runSearch(searchTerm); // same term again, e.g. to retry
    } else {
      // updating the URL triggers the effect above
      window.history.replaceState(null, "", `?q=${encodeURIComponent(searchTerm)}`);
    }
  }

  async function runSearch(searchTerm: string) {
    const id = ++latest.current;
    setLoading(true);
    setError("");
    setBooks([]);
    setSearched(false);
    setCounts({});

    try {
      const results = await searchHardcover(searchTerm);
      if (id !== latest.current) return;
      setBooks(results);
      setSearched(true);

      if (results.length) {
        fetchEditionCounts(results.map((b) => Number(b.id)))
          .then((found) => {
            if (id === latest.current) setCounts(found);
          })
          .catch(console.error);
      }
    } catch (err) {
      if (id !== latest.current) return;
      setError(err instanceof Error ? err.message : "Failed to search for books.");
    } finally {
      if (id === latest.current) setLoading(false);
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
              const hardcoverId = Number(book.id);

              return (
              <li key={book.id} className="list-row grid grid-cols-1! grid-flow-row!">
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
                        {counts[hardcoverId] !== 0 && (
                          <Link href={`/books/editions/${hardcoverId}`} className="btn btn-xs shrink-0">
                            {counts[hardcoverId] === undefined
                              ? "View editions"
                              : `${counts[hardcoverId]} ${counts[hardcoverId] === 1 ? "edition" : "editions"} available`}
                          </Link>
                        )}
                      </div>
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
                    current={shelf.find((s) => s.hardcoverId === hardcoverId)}
                    onSaved={reload}
                    book={{
                      hardcoverId,
                      title: book.title,
                      author: book.author_names?.join(", ") ?? null,
                      cover: book.image,
                      pages: book.pages,
                    }}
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
