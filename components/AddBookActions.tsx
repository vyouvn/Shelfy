// components/AddBookActions.tsx
"use client";

import { useState } from "react";
import { saveBook, type SaveInput } from "@/app/books/actions";
import type { ShelfEntry } from "@/utils/use-shelf";

export default function AddBookActions({
  book,
  current,
  onSaved,
}: {
  book: Omit<SaveInput, "status" | "owned">;
  current?: ShelfEntry; // what the user already saved, if anything
  onSaved: () => Promise<void>;
}) {
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  async function save(change: { status?: string; owned?: boolean }) {
    setSaving(true);
    setMessage("");
    try {
      const result = await saveBook({ ...book, ...change });
      if (!result.error) await onSaved();
      setMessage(result.error ?? "Saved to your library");
    } catch {
      setMessage("Couldn't save this book.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="ml-auto flex w-48 shrink-0 flex-col gap-2">
      <select
        value={current?.status ?? ""}
        disabled={saving}
        aria-label="Reading status"
        onChange={(e) => save({ status: e.target.value })}
        className={`select font-semibold hover:cursor-pointer ${current?.status ? "bg-primary text-primary-content" : ""}`}
      >
        <option value="" disabled>Add book</option>
        <option value="want_to_read">Want to Read</option>
        <option value="reading">Reading</option>
        <option value="finished">Finished</option>
        <option value="paused">Paused</option>
        <option value="dropped">Dropped</option>
      </select>
      <button
        type="button"
        disabled={saving}
        onClick={() => save({ owned: !current?.owned })}
        aria-pressed={current?.owned ?? false}
        className={`btn border border-base-content/20 ${current?.owned ? "btn-success" : ""}`}
      >
        {current?.owned ? "✓ Owned" : "I own this book"}
      </button>
      <p className="text-xs opacity-70" role="status">{message}</p>
    </div>
  );
}
