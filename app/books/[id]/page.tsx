import { cookies } from "next/headers";
import { createClient } from "@/utils/supabase/server";
import Navbar from "@/components/Navbar";

export default async function BookDetails({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

const supabase = await createClient();
  const { data: book, error } = await supabase
    .from("book")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !book) {
    return (
      <main className="p-8">
        <h1 className="text-2xl font-bold">
          Book not found
        </h1>
      </main>
    );
  }

  return (
    <main>
      <Navbar />
      <div className="max-w-5xl mx-auto px-6 py-12">
        <div className="flex gap-8">

          {/* Cover */}
          <div className="w-36 md:w-48 shrink-0">
            {book.cover ? (
              <img
                src={book.cover}
                alt={book.title}
                className="w-full border-2 border-base-content/10 rounded-md shadow-lg"
              />
            ) : (
              <div className="aspect-[2/3] bg-base-300 rounded-md flex items-center justify-center">
                No Cover
              </div>
            )}
            <select defaultValue="Add to shelf" className="select select-primary bg-primary text-neutral-content font-semibold mt-2">
              <option disabled={true}>Add to shelf</option>
              <option>Reading</option>
              <option>Finished</option>
              <option>Paused</option>
              <option>Dropped</option>
              <option>Want to Read</option>
              <option>Remove</option>
            </select>
            <button className="w-full mt-2 rounded-sm btn btn-outline">Mark as favorite</button>
          </div>

          {/* Details */}
          <div>
            <h1 className="font-[--noto-serif] text-4xl font-bold">
              {book.title}
            </h1>
            <p className="font-[--noto-serif] text-xl text-base-content/80 mt-2">
              {book.author}
            </p>
            <div className="mt-6 text-base-content/80 space-y-2">
              <p>
                Published by{" "}<strong>{book.publisher}</strong>
              </p>
              <p>
                <strong>{book.page}</strong>{" "}pages
              </p>
              <p className="mt-6 text-justify">
                {book.description}
              </p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
