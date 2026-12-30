"use client";
import { createClient } from "@/utils/supabase/client";
import { useState } from "react";
import { useRouter } from "next/navigation";

const STATUSES = [
  { value: "want_to_read", label: "Want to read" },
  { value: "reading", label: "Reading" },
  { value: "finished", label: "Finished" },
  { value: "paused", label: "Paused" },
  { value: "dropped", label: "Dropped" },
];

export default function AddBookButton() {
  const supabase = createClient();
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [publisher, setPublisher] = useState("");
  const [page, setPage] = useState("");
  const [description, setDescription] = useState("");
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [ownsBook, setOwnsBook] = useState(false);
  const [purchaseDate, setPurchaseDate] = useState("");
  const [purchasePrice, setPurchasePrice] = useState("");
  const [status, setStatus] = useState("want_to_read");
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  function showToast(bookTitle: string) {
    setToast(bookTitle);
    setTimeout(() => setToast(null), 3000);
  }

  async function handleSubmit() {
    setLoading(true);

    let coverUrl = null;

    // 1. Upload image to Storage if a file was selected
    if (coverFile) {
      const fileExt = coverFile.name.split(".").pop();
      const fileName = `${Date.now()}.${fileExt}`; // unique filename

      const { error: uploadError } = await supabase.storage
        .from("covers")
        .upload(fileName, coverFile);

      if (uploadError) {
        console.error("Upload error:", uploadError.message, uploadError);
        setLoading(false);
        return;
      }

      // 2. Get the public URL
      const { data } = supabase.storage
        .from("covers")
        .getPublicUrl(fileName);

      coverUrl = data.publicUrl;
    }

    // 3. Get the logged-in user
    const { data: auth } = await supabase.auth.getClaims();
    const userId = auth?.claims.sub;

    if (!userId) {
      console.error("Not signed in");
      setLoading(false);
      return;
    }

    // 4. Insert into 'book' and get the new id back
    const { data: book, error } = await supabase
      .from("book")
      .insert({ title, author, publisher, page, description, cover: coverUrl })
      .select("id")
      .single();

    if (error) {
      console.error("Insert error:", error.message, error.code, error.details, error.hint);
      setLoading(false);
      return;
    }

    // 5. Link the book to the user
    const { error: linkError } = await supabase.from("user_books").insert({
      user_id: userId,
      book_id: book.id,
      status,
      owned: ownsBook,
      purchase_date: ownsBook && purchaseDate ? purchaseDate : null,
      purchase_price: ownsBook && purchasePrice ? Number(purchasePrice) : null,
    });
    if (linkError) {
      console.error("Link error:", linkError.message, linkError.code, linkError.details, linkError.hint);
      setLoading(false);
      return;
    }

    const addedTitle = title;
    setLoading(false);
    setTitle("");
    setAuthor("");
    setPublisher("");
    setPage("");
    setDescription("");
    setCoverFile(null);
    setOwnsBook(false);
    setPurchaseDate("");
    setPurchasePrice("");
    setStatus("want_to_read");
    const modal = document.getElementById("add_book_modal") as HTMLDialogElement;
    modal?.close();
    router.refresh();
    showToast(addedTitle);
  }

  return (
    <>
      {toast && (
        <div className="toast toast-top toast-end z-50">
          <div className="alert alert-success shadow-lg">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            <span>Book <strong>'{toast}'</strong> was added to library</span>
          </div>
        </div>
      )}

      <div className="fab">
        <button className="btn btn-lg btn-circle btn-primary"
          onClick={() => {
          const modal = document.getElementById("add_book_modal") as HTMLDialogElement;
          modal?.showModal();
        }}>
          <svg
            aria-label="New"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 16 16"
            fill="currentColor"
            className="size-6"
          >
            <path
              d="M8.75 3.75a.75.75 0 0 0-1.5 0v3.5h-3.5a.75.75 0 0 0 0 1.5h3.5v3.5a.75.75 0 0 0 1.5 0v-3.5h3.5a.75.75 0 0 0 0-1.5h-3.5v-3.5Z"
            />
          </svg>
        </button>
      </div>

      <dialog id="add_book_modal" className="modal">
        <div className="modal-box flex flex-col gap-4 rounded-lg">
          <form method="dialog">
            <button className="btn btn-sm btn-circle btn-ghost absolute right-2 top-2">✕</button>
          </form>
          <h3 className="font-bold text-lg">Add a Book</h3>

          <fieldset className="fieldset">
            <label className="label" htmlFor="title">Title</label>
            <input
              type="text"
              className="input input-bordered w-full"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </fieldset>

          <fieldset className="fieldset">
            <label className="label" htmlFor="author">Author</label>
            <input
              type="text"
              className="input input-bordered w-full"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              required
              />
          </fieldset>

          <fieldset className="fieldset">
            <label className="label" htmlFor="publisher">Publisher</label>
            <input
              type="text"
              className="input input-bordered w-full"
              value={publisher}
              onChange={(e) => setPublisher(e.target.value)}
              required
            />
          </fieldset>

          <fieldset className="fieldset">
            <label className="label" htmlFor="page">Number of Pages</label>
            <input
              type="number"
              className="input validator w-full"
              value={page}
              onChange={(e) => setPage(e.target.value)}
              required
              min="1"
              max="10000"
            />
          </fieldset>

          <fieldset className="fieldset">
            <label className="label" htmlFor="description">Description</label>
            <textarea className="textarea w-full"></textarea>
          </fieldset>

          <fieldset className="fieldset">
            <label className="label" htmlFor="cover">Cover Image</label>
            <input
              type="file"
              accept="image/*"
              className="file-input file-input-bordered w-full"
              onChange={(e) => setCoverFile(e.target.files?.[0] ?? null)}
              required
            />
          </fieldset>

          <fieldset className="fieldset">
            <label className="label" htmlFor="status">Status</label>
            <select className="select w-full" aria-label="Reading status" value={status} onChange={(e) => setStatus(e.target.value)}>
              {STATUSES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
            </fieldset>

          <label className="label">
            <input type="checkbox"
              className="checkbox checkbox-xs"
              checked={ownsBook}
              onChange={(e) => setOwnsBook(e.target.checked)}
            />
            <span className="text-xs">I own this book</span>
          </label>

          {ownsBook && (
            <>
              <fieldset className="fieldset">
                <label className="label" htmlFor="purchasedate">Purchase Date (optional)</label>
                <input type="date" className="input w-full" aria-label="Purchase date" value={purchaseDate} onChange={(e) => setPurchaseDate(e.target.value)} />
              </fieldset>
              <fieldset className="fieldset">
                <label className="label" htmlFor="purchaseprice">Purchase Price (optional)</label>
                <input type="number" className="input w-full" aria-label="Purchase price" value={purchasePrice} onChange={(e) => setPurchasePrice(e.target.value)} />
              </fieldset>
            </>
          )}

          <button
            className="btn btn-primary w-full"
            onClick={handleSubmit}
            disabled={loading || !title || !author || !publisher || !page}
            suppressHydrationWarning
          >
            {loading ? <span className="loading loading-spinner" /> : "Add to Library"}
          </button>
        </div>
        <form method="dialog" className="modal-backdrop">
          <button>close</button>
        </form>
      </dialog>
    </>
  );
}
