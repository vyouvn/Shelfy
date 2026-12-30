// app/books/editions/[bookId]/page.tsx
import { notFound } from 'next/navigation'
import Navbar from '@/components/Navbar'
import SidePanel from '@/components/SidePanel'
import EditionList from '@/components/EditionList'
import { requireUser } from '@/utils/supabase/require-user'
import { getBookEditions } from '@/utils/hardcover'

export default async function EditionsPage({
  params,
}: {
  params: Promise<{ bookId: string }>
}) {
  await requireUser()

  const bookId = Number((await params).bookId)
  if (!Number.isInteger(bookId) || bookId <= 0) notFound()

  const book = await getBookEditions(bookId)
  if (!book) notFound()

  return (
    <main className="min-h-screen bg-base-100">
      <Navbar />
      <div className="flex items-start justify-center mb-8">
        <div className="mx-auto max-w-5xl px-6 py-10">
          <h1 className="font-[--noto-serif] text-4xl font-bold">Choose an Edition</h1>
          <p className="mt-2 mb-8 opacity-70">{book.title}</p>
          <EditionList
            hardcoverId={bookId}
            title={book.title}
            author={book.author}
            editions={book.editions}
          />
        </div>
        <SidePanel />
      </div>
    </main>
  )
}
