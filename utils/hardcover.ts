// utils/hardcover.ts  (server only: it reads your token)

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

async function hardcover<T>(query: string, variables: object): Promise<T> {
  const token = process.env.HARDCOVER_API_TOKEN
  if (!token) throw new Error('Missing HARDCOVER_API_TOKEN')

  const response = await fetch('https://api.hardcover.app/v1/graphql', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: token.startsWith('Bearer ') ? token : `Bearer ${token}`,
    },
    body: JSON.stringify({ query, variables }),
  })

  const json = await response.json().catch(() => null)
  if (!response.ok || !json?.data || json.errors) {
    console.error('Hardcover error:', response.status, json?.errors ?? json)
    throw new Error(`Hardcover request failed (HTTP ${response.status})`)
  }
  return json.data as T
}

// reading_format_id: 2 = audio, 4 = ebook. Paperback vs hardback is free text.
function toFormat(id: number | null, label: string): Edition['format'] {
  const text = label.toLowerCase()
  if (id === 2 || /audio/.test(text)) return 'Audiobook'
  if (id === 4 || /e-?book|kindle|digital/.test(text)) return 'Digital'
  if (/paper|soft/.test(text)) return 'Paperback'
  if (/hard|library/.test(text)) return 'Hardback'
  return 'Other'
}

type RawBook = {
  title: string
  contributions: { author: { name: string } | null }[]
  editions: {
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
  }[]
}

export async function getBookEditions(bookId: number) {
  const data = await hardcover<{ books: RawBook[] }>(
    `query BookEditions($bookId: Int!) {
      books(where: { id: { _eq: $bookId } }, limit: 1) {
        title
        contributions(where: { contributor_role: { slug: { _eq: "author" } } }) {
          author { name }
        }
        editions(order_by: { users_count: desc }, limit: 500) {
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
    }`,
    { bookId }
  )

  const book = data.books[0]
  if (!book) return null

  return {
    title: book.title,
    author: book.contributions.flatMap((c) => c.author?.name ?? []).join(', ') || null,
    editions: book.editions.map(
      (e): Edition => ({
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
      })
    ),
  }
}

export async function getEditionCounts(ids: number[]) {
  const data = await hardcover<{ books: { id: number; editions_count: number }[] }>(
    `query EditionCounts($ids: [Int!]!) {
      books(where: { id: { _in: $ids } }) { id editions_count }
    }`,
    { ids }
  )
  return Object.fromEntries(data.books.map((b) => [b.id, b.editions_count]))
}
