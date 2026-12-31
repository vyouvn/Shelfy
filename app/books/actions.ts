'use server'

import { revalidatePath } from 'next/cache'
import { requireUser } from '@/utils/supabase/require-user'
import { getEditionCounts, type Edition } from '@/utils/hardcover'

export async function fetchEditionCounts(ids: number[]): Promise<Record<number, number>> {
  await requireUser()
  return getEditionCounts(ids.slice(0, 50))
}

export type SaveInput = {
  bookId?: string // already in your 'book' table
  hardcoverId?: number
  title: string
  author: string | null
  cover?: string | null
  pages?: number | null
  edition?: Edition
  status?: string
  owned?: boolean
}

export async function saveBook({
  bookId,
  hardcoverId,
  title,
  author,
  cover,
  pages,
  edition,
  status,
  owned,
}: SaveInput): Promise<{ error?: string }> {
  const { supabase } = await requireUser()
  const { data: auth } = await supabase.auth.getClaims()
  const userId = auth!.claims.sub

  const fail = (message?: string) => {
    console.error('Save error:', message)
    return { error: "Couldn't save this book." }
  }

  // 1. the book (added only if it isn't there yet)
  let id = bookId
  if (!id) {
    if (!hardcoverId) return fail('No book id')

    const added = await supabase.from('book').upsert(
      {
        hardcover_id: hardcoverId,
        title,
        author,
        publisher: edition?.publisher ?? null,
        page: edition?.pages ?? pages ?? null,
        cover: edition?.image ?? cover ?? null,
      },
      { onConflict: 'hardcover_id', ignoreDuplicates: true }
    )
    if (added.error) return fail(added.error.message)

    const found = await supabase.from('book').select('id').eq('hardcover_id', hardcoverId).single()
    if (found.error) return fail(found.error.message)
    id = found.data.id as string
  }

  // 2. the edition, if one was picked
  let editionId: string | undefined
  if (edition) {
    const added = await supabase.from('editions').upsert(
      {
        book_id: id,
        hardcover_edition_id: edition.id,
        format: edition.format,
        pages: edition.pages,
        isbn: edition.isbn,
        publisher: edition.publisher,
        cover: edition.image,
      },
      { onConflict: 'hardcover_edition_id', ignoreDuplicates: true }
    )
    if (added.error) return fail(added.error.message)

    const found = await supabase
      .from('editions')
      .select('id')
      .eq('hardcover_edition_id', edition.id)
      .single()
    if (found.error) return fail(found.error.message)
    editionId = found.data.id as string
  }

  // 3. link it to the user; only change what they picked
  const choice = {
    ...(editionId && { edition_id: editionId }),
    ...(edition && { edition_title: edition.title }),
    ...(status && { status }),
    ...(owned !== undefined && { owned }),
  }

  let { error } = await supabase
    .from('user_books')
    .insert({ user_id: userId, book_id: id, ...choice })

  if (error?.code === '23505') {
    // already in their library, so update it
    ;({ error } = await supabase
      .from('user_books')
      .update(choice)
      .eq('user_id', userId)
      .eq('book_id', id))
  }
  if (error) return fail(error.message)

  revalidatePath(`/books/${id}`)
  revalidatePath('/books')
  revalidatePath('/')
  return {}
}

export async function removeBook(bookId: string): Promise<{ error?: string }> {
  const { supabase } = await requireUser()
  const { data: auth } = await supabase.auth.getClaims()

  const { error } = await supabase
    .from('user_books')
    .delete()
    .eq('user_id', auth!.claims.sub)
    .eq('book_id', bookId)

  if (error) {
    console.error('Remove error:', error.message)
    return { error: "Couldn't remove this book." }
  }

  revalidatePath(`/books/${bookId}`)
  revalidatePath('/books')
  revalidatePath('/')
  return {}
}
