import Link from "next/link";
import { requireUser } from "@/utils/supabase/require-user";

type Book = { id: string; title: string; cover: string | null; page: number | null };

function Cover({ book, width }: { book: Book; width: string }) {
  return book.cover ? (
    <img className={`${width} aspect-2/3 object-cover rounded-sm`} src={book.cover} alt={book.title} />
  ) : (
    <div className={`${width} aspect-2/3 bg-base-300 rounded-sm`} title={book.title} />
  );
}

export default async function SidePanel() {
  const { supabase } = await requireUser();
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth!.claims.sub;

  const byStatus = (status: string, limit: number) =>
    supabase
      .from("user_books")
      .select("edition_title, book(id, title, cover, page)", { count: "exact" })
      .eq("user_id", userId)
      .eq("status", status)
      .order("created_at", { ascending: false })
      .limit(limit);

  const [reading, wanted] = await Promise.all([
    byStatus("reading", 2),
    byStatus("want_to_read", 5),
  ]);

  if (reading.error) console.error(reading.error.message);
  if (wanted.error) console.error(wanted.error.message);

  // show your edition's title, or the original one if none is saved
  const toBooks = (rows: typeof reading.data): Book[] =>
    rows?.flatMap((r) =>
      [r.book].flat().map((b) => ({ ...b, title: r.edition_title ?? b.title }))
    ) ?? [];

  const readingBooks = toBooks(reading.data);
  const wantedBooks = toBooks(wanted.data);

  return (
    <div className="hidden md:block sticky top-25 card w-72 bg-base-100 border-2 border-base-content/10 rounded-lg mt-8 p-4 gap-3 shrink-0">
      <div className="flex items-center justify-between mb-2">
        <h1 className="text-sm uppercase font-bold text-base-content">Currently Reading</h1>
        {(reading.count ?? 0) > 2 && (
          <span className="link text-xs font-semibold">View all ({reading.count})</span>
        )}
      </div>

      {readingBooks.length === 0 && (
        <p className="text-sm text-base-content/50">Nothing yet</p>
      )}
      {readingBooks.map((book) => (
        <Link key={book.id} href={`/books/${book.id}`} className="flex items-center gap-4 mb-3">
          <figure className="shrink-0">
            <Cover book={book} width="w-16" />
          </figure>
          <div className="flex flex-col gap-2">
            <h1 className="card-title font-[--noto-serif] text-sm font-bold">{book.title}</h1>
            <div className="flex">
              <div>{book.page && <p className="text-xs text-base-content/50">0/{book.page} pages</p>}</div>
              <svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24" className="m-1">
                <path fill="currentColor" d="M3.995 17.207V19.5a.5.5 0 0 0 .5.5h2.298a.5.5 0 0 0 .353-.146l9.448-9.448l-3-3l-9.452 9.448a.5.5 0 0 0-.147.353m10.837-11.04l3 3l1.46-1.46a1 1 0 0 0 0-1.414l-1.585-1.586a1 1 0 0 0-1.414 0z"></path>
              </svg>
            </div>
          </div>
        </Link>
      ))}

      <div className="divider"></div>

      <div className="flex items-center justify-between my-2">
        <h1 className="text-sm uppercase font-bold text-base-content">Want to Read</h1>
        {(wanted.count ?? 0) > 5 && (
          <span className="link text-xs font-semibold">View all ({wanted.count})</span>
        )}
      </div>

      {wantedBooks.length === 0 && (
        <p className="text-sm text-base-content/50">Nothing yet</p>
      )}
      <div className="grid grid-cols-5 gap-1">
        {wantedBooks.map((book) => (
          <Link key={book.id} href={`/books/${book.id}`}>
            <Cover book={book} width="w-full" />
          </Link>
        ))}
      </div>
    </div>
  );
}
