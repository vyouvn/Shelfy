// app/api/books/[id]/editions/route.ts
import { NextResponse } from 'next/server'

const QUERY = `
  query BookEditions($bookId: Int!) {
    editions(
      where: { book_id: { _eq: $bookId } }
      order_by: { users_count: desc }
      limit: 50
    ) {
      id
      title
      edition_format
      physical_format
      reading_format_id
      pages
      audio_seconds
      release_date
      isbn_13
      publisher { name }
      language { language }
      image { url }
    }
  }
`

type RawEdition = {
  id: number
  title: string | null
  edition_format: string | null
  physical_format: string | null
  reading_format_id: number | null
  pages: number | null
  audio_seconds: number | null
  release_date: string | null
  isbn_13: string | null
  publisher: { name: string } | null
  language: { language: string } | null
  image: { url: string } | null
}

// reading_format_id: 2 = audio, 4 = ebook. Paperback vs hardback is free text.
function toFormat(id: number | null, label: string | null) {
  const text = label?.toLowerCase() ?? ''
  if (id === 2 || /audio/.test(text)) return 'Audiobook'
  if (id === 4 || /e-?book|kindle|digital/.test(text)) return 'Digital'
  if (/paper|soft/.test(text)) return 'Paperback'
  if (/hard|library/.test(text)) return 'Hardback'
  return 'Other'
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const bookId = Number((await params).id)
  if (!Number.isInteger(bookId) || bookId <= 0) {
    return NextResponse.json({ error: 'Invalid book id.' }, { status: 400 })
  }

  // use the same env variable as your search route
  const token = process.env.HARDCOVER_API_TOKEN
  if (!token) {
    return NextResponse.json({ error: 'Missing Hardcover token.' }, { status: 500 })
  }

  const response = await fetch('https://api.hardcover.app/v1/graphql', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: token.startsWith('Bearer ') ? token : `Bearer ${token}`,
    },
    body: JSON.stringify({ query: QUERY, variables: { bookId } }),
  })

  const json = await response.json().catch(() => null)
  if (!response.ok || !json?.data || json.errors) {
    console.error('Hardcover error:', response.status, json?.errors ?? json)
    return NextResponse.json({ error: 'Failed to load editions.' }, { status: 502 })
  }

  const results = (json.data.editions as RawEdition[]).map((e) => ({
    id: e.id,
    title: e.title,
    format: toFormat(e.reading_format_id, `${e.edition_format ?? ''} ${e.physical_format ?? ''}`),
    pages: e.pages,
    audioSeconds: e.audio_seconds,
    year: e.release_date?.slice(0, 4) ?? null,
    isbn: e.isbn_13,
    publisher: e.publisher?.name ?? null,
    language: e.language?.language ?? null,
    image: e.image?.url ?? null,
  }))

  return NextResponse.json({ results })
}
