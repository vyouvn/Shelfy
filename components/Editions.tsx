// components/Editions.tsx
'use client'

import { useState } from 'react'

export type Edition = {
  id: number
  title: string | null
  format: 'Paperback' | 'Hardback' | 'Audiobook' | 'Digital' | 'Other'
  pages: number | null
  audioSeconds: number | null
  year: string | null
  isbn: string | null
  publisher: string | null
  language: string | null
  image: string | null
}

const FORMATS = ['All', 'Paperback', 'Hardback', 'Audiobook', 'Digital', 'Other']

function length(e: Edition) {
  if (e.format === 'Audiobook' && e.audioSeconds) {
    const minutes = Math.round(e.audioSeconds / 60)
    return `${Math.floor(minutes / 60)}h ${minutes % 60}m`
  }
  return e.pages ? `${e.pages} pages` : null
}

export default function Editions({
  bookId,
  selectedId,
  onSelect,
}: {
  bookId: number
  selectedId?: number
  onSelect: (edition: Edition) => void
}) {
  const [open, setOpen] = useState(false)
  const [editions, setEditions] = useState<Edition[] | null>(null)
  const [format, setFormat] = useState('All')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function toggle() {
    setOpen(!open)
    if (open || editions || loading) return

    setLoading(true)
    setError('')
    try {
      const response = await fetch(`/api/books/${bookId}/editions`)
      // an error page isn't JSON, so don't let parsing hide the status code
      const data = await response.json().catch(() => null)
      if (!response.ok || !data) {
        throw new Error(data?.error ?? `Failed to load editions (HTTP ${response.status}).`)
      }
      setEditions(data.results)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setLoading(false)
    }
  }

  const shown = editions?.filter((e) => format === 'All' || e.format === format)

  return (
    <div className="w-full">
      <button type="button" className="btn btn-ghost btn-sm" onClick={toggle} aria-expanded={open}>
        {open ? 'Hide editions' : 'Show editions'}
      </button>

      {open && (
        <div className="mt-2">
          {loading && <span className="loading loading-spinner" />}
          {error && <p className="text-error text-sm" role="alert">{error}</p>}

          {shown && (
            <>
              <select
                className="select select-sm w-40"
                aria-label="Filter editions by format"
                value={format}
                onChange={(e) => setFormat(e.target.value)}
              >
                {FORMATS.map((f) => (
                  <option key={f}>{f}</option>
                ))}
              </select>

              {shown.length === 0 && <p className="py-3 text-sm opacity-60">No editions found.</p>}

              <ul className="mt-2 max-h-80 overflow-y-auto divide-y divide-base-content/10">
                {shown.map((e) => (
                  <li key={e.id} className="flex items-center gap-3 py-2">
                    {e.image ? (
                      <img src={e.image} alt="" loading="lazy" className="w-10 aspect-2/3 object-cover rounded-sm" />
                    ) : (
                      <div className="w-10 aspect-2/3 bg-base-200 rounded-sm shrink-0" />
                    )}
                    <div className="min-w-0 flex-1 text-sm">
                      <div className="font-semibold truncate">
                        <span className="badge badge-sm mr-2">{e.format}</span>
                        {e.title}
                      </div>
                      <div className="opacity-70">
                        {[e.publisher, e.year, e.language, length(e), e.isbn && `ISBN ${e.isbn}`]
                          .filter(Boolean)
                          .join(' · ')}
                      </div>
                    </div>
                    <button
                      type="button"
                      className={`btn btn-xs shrink-0 ${selectedId === e.id ? 'btn-primary' : ''}`}
                      aria-pressed={selectedId === e.id}
                      onClick={() => onSelect(e)}
                    >
                      {selectedId === e.id ? 'Selected' : 'Choose'}
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  )
}
