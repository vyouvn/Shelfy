// components/EditionList.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import AddBookActions from "@/components/AddBookActions";
import type { Edition } from "@/utils/hardcover";
import { useShelf } from "@/utils/use-shelf";

const FORMATS = ["All", "Paperback", "Hardback", "Audiobook", "Digital", "Other"];

function length(e: Edition) {
  if (e.format === "Audiobook" && e.audioSeconds) {
    const minutes = Math.round(e.audioSeconds / 60);
    return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
  }
  return e.pages ? `${e.pages} pages` : null;
}

export default function EditionList({
  hardcoverId,
  title,
  author,
  editions,
}: {
  hardcoverId: number;
  title: string;
  author: string | null;
  editions: Edition[];
}) {
  const router = useRouter();
  const { shelf, reload } = useShelf();
  const [format, setFormat] = useState("All");
  const shown = editions.filter((e) => format === "All" || e.format === format);

  return (
    <section className="w-full">
      <div className="flex justify-between gap-2 mb-8">
        <button type="button" className="btn" onClick={() => router.back()}>
          ← Back
        </button>
        <select
          className="select w-48"
          aria-label="Filter editions by format"
          value={format}
          onChange={(e) => setFormat(e.target.value)}
        >
          {FORMATS.map((f) => (
            <option key={f}>{f}</option>
          ))}
        </select>
      </div>

      <ul className="list w-full bg-base-100 rounded-sm border-2 border-base-content/10">
        <li className="p-4 pb-2 text-xs opacity-60 tracking-wide">
          {shown.length} {shown.length === 1 ? "edition" : "editions"}
        </li>
        {shown.map((e) => (
          <li key={e.id} className="list-row grid grid-cols-1! grid-flow-row!">
            <div className="flex w-full gap-4">
              <div>
                {e.image ? (
                  <img
                    src={e.image}
                    alt={`Cover of ${e.title ?? title}`}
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
                <div className="font-bold text-2xl truncate w-50 lg:w-150 font-[--noto-serif]">
                  {e.title ?? title}
                </div>
                <div className="text-sm font-semibold truncate w-50 lg:w-150 opacity-80">
                  {author ?? "Unknown author"}
                </div>
                <span className="badge badge-primary badge-sm">{e.format}</span>
                <div className="text-sm opacity-80">
                  {[e.publisher, e.year, e.language, length(e)].filter(Boolean).join(" · ")}
                </div>
                {e.isbn && <div className="text-sm opacity-60">ISBN {e.isbn}</div>}
              </div>
              <AddBookActions
                book={{ hardcoverId, title, author, edition: e }}
                current={shelf.find((s) => s.editionId === e.id)}
                onSaved={reload}
              />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
