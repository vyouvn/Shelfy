// utils/use-shelf.ts
import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/utils/supabase/client";

export type ShelfEntry = {
  bookId: string;
  hardcoverId: number | null;
  editionId: number | null; // Hardcover's edition id
  status: string;
  owned: boolean;
};

// the logged-in user's saved books, used to fill in the buttons
export function useShelf() {
  const [shelf, setShelf] = useState<ShelfEntry[]>([]);

  const reload = useCallback(async () => {
    const supabase = createClient();
    const { data: auth } = await supabase.auth.getClaims();
    if (!auth) return;

    const { data, error } = await supabase
      .from("user_books")
      .select("book_id, status, owned, book(hardcover_id), editions(hardcover_edition_id)")
      .eq("user_id", auth.claims.sub);

    if (error) {
      console.error("Shelf error:", error.message);
      return;
    }

    setShelf(
      data.map((row) => ({
        bookId: row.book_id,
        hardcoverId: [row.book].flat()[0]?.hardcover_id ?? null,
        editionId: [row.editions].flat()[0]?.hardcover_edition_id ?? null,
        status: row.status,
        owned: row.owned,
      }))
    );
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  return { shelf, reload };
}
