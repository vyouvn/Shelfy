// components/BookShelfButtons.tsx
"use client";

import { useState, useTransition } from "react";
import { removeBook, saveBook } from "@/app/books/actions";

export default function BookShelfButtons({
  bookId,
  title,
  author,
  status,
  owned,
}: {
  bookId: string;
  title: string;
  author: string | null;
  status: string | null; // null = not on the user's shelf
  owned: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");

  function run(action: () => Promise<{ error?: string }>) {
    setError("");
    startTransition(async () => {
      try {
        const result = await action();
        if (result.error) setError(result.error);
      } catch {
        setError("Something went wrong. Please try again.");
      }
    });
  }

  function handleStatus(value: string) {
    if (value !== "remove") {
      run(() => saveBook({ bookId, title, author, status: value }));
    } else if (confirm("Remove this book from your shelf? Its owned mark and purchase details will be deleted.")) {
      run(() => removeBook(bookId));
    }
  }

  return (
    <>
      <select
        value={status ?? ""}
        disabled={pending}
        aria-label="Reading status"
        onChange={(e) => handleStatus(e.target.value)}
        className={`select font-semibold mt-2 ${status ? "select-primary bg-primary text-neutral-content" : ""}`}
      >
        <option value="" disabled>Add to shelf</option>
        <option value="reading">Reading</option>
        <option value="finished">Finished</option>
        <option value="paused">Paused</option>
        <option value="dropped">Dropped</option>
        <option value="want_to_read">Want to Read</option>
        {status && <option value="remove">Remove</option>}
      </select>
      <button
        type="button"
        disabled={pending}
        aria-pressed={owned}
        onClick={() => run(() => saveBook({ bookId, title, author, owned: !owned }))}
        className={`w-full mt-2 rounded-sm btn ${owned ? "btn-success" : "btn-outline"}`}
      >
        {owned ? "✓ Owned" : "Mark as owned"}
      </button>
      {error && <p className="mt-2 text-xs text-error" role="alert">{error}</p>}
    </>
  );
}
