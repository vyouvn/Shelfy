'use client'

import { useState, useEffect, useRef, useTransition } from 'react'
import { createClient } from '@/utils/supabase/client'
import { useRouter } from 'next/navigation'
import Link from "next/link";

type Book = {
  id: string | number
  title: string
  edition_title?: string | null
  author?: string
  publisher?: string
  cover?: string
  page?: number | null
  status: string
  owned: boolean
  purchase_date?: string | null
  purchase_price?: number | null
}

const STATUSES = [
  { value: 'want_to_read', label: 'Want to read' },
  { value: 'reading', label: 'Reading' },
  { value: 'finished', label: 'Finished' },
  { value: 'paused', label: 'Paused' },
  { value: 'dropped', label: 'Dropped' },
]

const STATUS_TITLES: Record<string, string> = {
  all: 'My Shelf',
  reading: 'Currently Reading',
  finished: 'Finished',
  paused: 'Paused',
  dropped: 'Dropped',
  want_to_read: 'Want to Read',
}

export default function LibraryView({
  book,
  readOnly = false,
  owner,
}: {
  book: Book[]
  readOnly?: boolean
  owner?: string
}) {
  const supabase = createClient()
  const router = useRouter()

  const [view, setView] = useState<'grid' | 'list'>('grid')
  const [selectedBook, setSelectedBook] = useState<Book | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [editAuthor, setEditAuthor] = useState('')
  const [editPublisher, setEditPublisher] = useState('')
  const [editPage, setEditPage] = useState('')
  const [editStatus, setEditStatus] = useState('want_to_read')
  const [editOwned, setEditOwned] = useState(false)
  const [editPurchaseDate, setEditPurchaseDate] = useState('')
  const [editPurchasePrice, setEditPurchasePrice] = useState('')
  const coverInputRef = useRef<HTMLInputElement>(null)
  const [editCoverFile, setEditCoverFile] = useState<File | null>(null)
  const [coverPreview, setCoverPreview] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [, startTransition] = useTransition()
  const [localBooks, setLocalBooks] = useState(book)
  const [sortBy, setSortBy] = useState<'alpha' | 'date'>('alpha')
  const [statusFilter, setStatusFilter] = useState('all')

  // Sort function
  const sorted = localBooks
  ?.filter((b) => statusFilter === 'all' || b.status === statusFilter)
  .sort((a, b) =>
    sortBy === 'alpha'
      ? a.title.localeCompare(b.title)
      : 0
  )

  useEffect(() => {
  setLocalBooks(book)
  }, [book])

  function showToast(bookTitle: string) {
  setToast(bookTitle)
  setTimeout(() => setToast(null), 3000)
  }

  // Fill the form each time the modal opens
  function openEditModal(b: Book) {
    setSelectedBook(b)
    setEditTitle(b.title)
    setEditAuthor(b.author ?? '')
    setEditPublisher(b.publisher ?? '')
    setEditPage(b.page?.toString() ?? '')
    setEditStatus(b.status)
    setEditOwned(b.owned)
    setEditPurchaseDate(b.purchase_date ?? '')
    setEditPurchasePrice(b.purchase_price?.toString() ?? '')
    setEditCoverFile(null)
    setCoverPreview(b.cover ?? null)
    if (coverInputRef.current) coverInputRef.current.value = ''
    const modal = document.getElementById('edit_book_modal') as HTMLDialogElement
    modal?.showModal()
  }

  function handleCoverChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null
    setEditCoverFile(file)
    if (file) {
      setCoverPreview(URL.createObjectURL(file)) // live preview of new file
    }
  }

  async function handleUpdate() {
    if (!selectedBook) return
    setLoading(true)

    let coverUrl = selectedBook.cover ?? null

    // Upload new cover if a file was picked
    if (editCoverFile) {
      const fileExt = editCoverFile.name.split('.').pop()
      const fileName = `${Date.now()}.${fileExt}`

      const { error: uploadError } = await supabase.storage
        .from('covers')
        .upload(fileName, editCoverFile)

      if (uploadError) {
        console.error('Upload error:', uploadError.message)
        setLoading(false)
        return
      }

      const { data } = supabase.storage.from('covers').getPublicUrl(fileName)
      coverUrl = data.publicUrl
    }

    const { data: updated, error } = await supabase
      .from('book')
      .update({
        ...(selectedBook.edition_title ? {} : { title: editTitle }),
        author: editAuthor,
        publisher: editPublisher,
        page: Number(editPage),
        cover: coverUrl,
      })
      .eq('id', selectedBook.id)
      .select('id')

    if (error || !updated?.length) {
      console.error('Update error:', error?.message ?? 'No row updated, check RLS')
      setLoading(false)
      return
    }

    // Your own details live in 'user_books' (RLS limits this to your row)
    const { data: mine, error: mineError } = await supabase
      .from('user_books')
      .update({
        ...(selectedBook.edition_title && { edition_title: editTitle }),
        status: editStatus,
        owned: editOwned,
        purchase_date: editOwned && editPurchaseDate ? editPurchaseDate : null,
        purchase_price: editOwned && editPurchasePrice ? Number(editPurchasePrice) : null,
      })
      .eq('book_id', selectedBook.id)
      .select('book_id')

    if (mineError || !mine?.length) {
      console.error('Update error:', mineError?.message ?? 'No row updated, check RLS')
      setLoading(false)
      return
    }

    const updatedTitle = editTitle

    setLoading(false)
    setSelectedBook(null)
    const modal = document.getElementById('edit_book_modal') as HTMLDialogElement
    modal?.close()
    startTransition(() => router.refresh())
    showToast(`'${updatedTitle}' successfully updated`)
  }

async function handleDelete() {
  if (!selectedBook) return
  setLoading(true)

  const { error } = await supabase
    .from('user_books')
    .delete()
    .eq('book_id', selectedBook.id)

  if (error) {
    console.error('Delete error:', error.message, error.code)
    setLoading(false)
    return
  }

  // Remove from local state instantly
  setLocalBooks(prev => prev.filter(b => b.id !== selectedBook.id))

  setLoading(false)
  setSelectedBook(null)
  const modal = document.getElementById('edit_book_modal') as HTMLDialogElement
  modal?.close()
  startTransition(() => router.refresh())
  showToast(`'${editTitle}' removed from library`)
}

  return (
    <>
      {/* Toast notification */}
      {toast && (
      <div className="toast toast-top toast-end z-50">
          <div className="alert alert-success shadow-lg">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
          <span>{toast}</span>
          </div>
      </div>
      )}
      <div className="flex p-4 lg:p-0 items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-serif font-bold text-base-content"> {owner && statusFilter === 'all' ? `${owner}'s Shelf` : STATUS_TITLES[statusFilter]}</h1>
          <p className="text-base-content/50 mt-1 text-sm">
            {sorted?.length ?? 0} {sorted?.length === 1 ? 'book' : 'books'}
            {statusFilter === 'all' ? ' in collection' : ' in this list'}
          </p>
        </div>
        <div className="flex items-center gap-2">

          <select
            className="select select-sm font-semibold"
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All</option>
            <option value="reading">Reading</option>
            <option value="finished">Finished</option>
            <option value="paused">Paused</option>
            <option value="dropped">Dropped</option>
            <option value="want_to_read">Want to Read</option>
          </select>

          {/* Sort toggle */}
          <select
            className="select select-bordered select-sm rounded-sm font-semibold appearance-none"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'alpha' | 'date')}
          >
            <option value="alpha">Alphabet</option>
            <option value="date">Date</option>
          </select>
          {/* View toggle */}
          <div className="text-sm leading-none border-1 border-base-content/20 inline-flex rounded-sm my-2">
            <button
              onClick={() => setView('grid')}
              className={`inline-flex items-center transition-colors duration-300 ease-in focus:outline-none hover:cursor-pointer hover:text-base-content focus::text-base-content focus:bg-accent rounded-l-md px-3 py-2 ${
                view === 'grid' ? 'active text-base-content' : ''
              }`}
              id="grid"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="fill-current w-4 h-4"><rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="14" y="14" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect></svg>
            </button>
            <button
              onClick={() => setView('list')}
              className={`inline-flex items-center transition-colors duration-300 ease-in focus:outline-none hover:cursor-pointer hover:text-base-content focus:text-base-content focus:bg-accent rounded-r-md px-3 py-2 ${
                view === 'list' ? 'active text-base-content' : ''
              }`}
              id="list"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="fill-current w-4 h-4"><line x1="8" y1="6" x2="21" y2="6"></line><line x1="8" y1="12" x2="21" y2="12"></line><line x1="8" y1="18" x2="21" y2="18"></line><line x1="3" y1="6" x2="3.01" y2="6"></line><line x1="3" y1="12" x2="3.01" y2="12"></line><line x1="3" y1="18" x2="3.01" y2="18"></line></svg>
            </button>
          </div>
        </div>
      </div>
      {/* Grid view */}
      {view === 'grid' ? (
        <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-7 gap-2 p-4 lg:p-0">
          {sorted
            .map((b) => (
              <div key={b.id} className="tooltip tooltip-right tooltip-start" data-tip={b.title}>
                <div className="card bg-base-100 border border-base-content/10 shadow hover:shadow-md rounded-md transition-shadow">
                  <Link
                    href={`/books/${b.id}`}
                    className="block"
                  >
                    <figure className="bg-base-300 aspect-2/3  w-full rounded-sm shadow-md hover:scale-105 hover:duration-200 hover:cursor-pointer relative group">
                      {b.cover ? (
                        <img
                          src={b.cover}
                          alt={b.title}
                          className="w-full h-full object-cover rounded-md"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-base-content/25">
                          {b.title}
                        </div>
                      )}
                    </figure>
                  </Link>
                </div>
              </div>
          ))}
        </div>
      ) : (
        // List view
        <div className="overflow-x-auto rounded-sm border-2 border-base-content/10 bg-base-100 mt-8">
          <table className="table">
            <thead>
              <tr>
                <th>No.</th>
                <th>Cover</th>
                <th>Title</th>
                <th>Author</th>
                <th>Publisher</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {sorted?.map((b, index) => (
                <tr key={b.id}>
                  <th>{index + 1}</th>
                  <th>
                    <figure className="bg-base-300 h-12 w-8 rounded-sm">
                      {b.cover ? (
                        <img src={b.cover} alt={b.title} className="w-full h-full object-cover rounded-sm" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-base-content/25 text-xs">
                          {b.title}
                        </div>
                      )}
                    </figure>
                  </th>
                  <td>{b.title}</td>
                  <td>{b.author}</td>
                  <td>{b.publisher}</td>
                  <td>
                    {!readOnly && (
                      <button onClick={() => openEditModal(b)} className="btn btn-ghost btn-xs">
                        Edit
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Edit modal — single instance outside the map */}
      {!readOnly && (
        <dialog id="edit_book_modal" className="modal">
          <div className="modal-box flex flex-col gap-4 rounded-lg">
            <form method="dialog">
              <button className="btn btn-sm btn-circle btn-ghost absolute right-2 top-2">✕</button>
            </form>

            <h3 className="font-bold text-lg">Edit Book</h3>

            <fieldset className="fieldset">
              <label className="label" htmlFor="edit-title">Title</label>
              <input
                id="edit-title"
                type="text"
                className="input input-bordered w-full"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                required
              />
            </fieldset>

            <fieldset className="fieldset">
              <label className="label" htmlFor="edit-author">Author</label>
              <input
                id="edit-author"
                type="text"
                className="input input-bordered w-full"
                value={editAuthor}
                onChange={(e) => setEditAuthor(e.target.value)}
                required
              />
            </fieldset>

            <fieldset className="fieldset">
              <label className="label" htmlFor="edit-publisher">Publisher</label>
              <input
                id="edit-publisher"
                type="text"
                className="input input-bordered w-full"
                value={editPublisher}
                onChange={(e) => setEditPublisher(e.target.value)}
                required
              />
            </fieldset>

            <fieldset className="fieldset">
              <label className="label" htmlFor="edit-page">Number of Pages</label>
              <input
                id="edit-page"
                type="number"
                className="input validator w-full"
                value={editPage}
                onChange={(e) => setEditPage(e.target.value)}
                required
                min="1"
                max="10000"
              />
            </fieldset>

            <fieldset className="fieldset">
              <label className="label" htmlFor="edit-cover">Cover Image</label>
              <div className="flex items-center gap-4">
                {coverPreview && (
                  <img src={coverPreview} alt="Cover preview" className="h-24 w-16 shrink-0 rounded-md object-cover" />
                )}
                <input
                  id="edit-cover"
                  ref={coverInputRef}
                  type="file"
                  accept="image/*"
                  className="file-input file-input-bordered w-full"
                  onChange={handleCoverChange}
                />
              </div>
            </fieldset>

            <fieldset className="fieldset">
              <label className="label" htmlFor="edit-status">Status</label>
              <select
                id="edit-status"
                className="select w-full"
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value)}
              >
                {STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </fieldset>

            <label className="label">
              <input
                type="checkbox"
                className="checkbox checkbox-xs"
                checked={editOwned}
                onChange={(e) => setEditOwned(e.target.checked)}
              />
              <span className="text-xs">I own this book</span>
            </label>

            {editOwned && (
              <>
                <fieldset className="fieldset">
                  <label className="label" htmlFor="edit-purchase-date">Purchase Date (optional)</label>
                  <input
                    id="edit-purchase-date"
                    type="date"
                    className="input w-full"
                    value={editPurchaseDate}
                    onChange={(e) => setEditPurchaseDate(e.target.value)}
                  />
                </fieldset>
                <fieldset className="fieldset">
                  <label className="label" htmlFor="edit-purchase-price">Purchase Price (optional)</label>
                  <input
                    id="edit-purchase-price"
                    type="number"
                    className="input w-full"
                    value={editPurchasePrice}
                    onChange={(e) => setEditPurchasePrice(e.target.value)}
                  />
                </fieldset>
              </>
            )}

            <div className="flex gap-2">
              <button className="btn btn-error flex-1" onClick={handleDelete} disabled={loading}>
                {loading ? <span className="loading loading-spinner" /> : 'Delete'}
              </button>
              <button
                className="btn btn-primary flex-1"
                onClick={handleUpdate}
                disabled={loading || !editTitle || !editAuthor || !editPublisher || !editPage}
                suppressHydrationWarning
              >
                {loading ? <span className="loading loading-spinner" /> : 'Save Changes'}
              </button>
            </div>
          </div>
          <form method="dialog" className="modal-backdrop">
            <button>close</button>
          </form>
        </dialog>
      )}

      <div className="join">
        <button className="join-item btn">1</button>
        <button className="join-item btn btn-active">2</button>
        <button className="join-item btn">3</button>
        <button className="join-item btn">4</button>
      </div>
    </>
  )
}
