import { requireUser } from '@/utils/supabase/require-user'

import Navbar from '@/components/Navbar'
import AddBookButton from '@/components/AddBookButton'
import Books from '@/components/Books'
import SidePanel from '@/components/SidePanel'

export default async function Page() {
  // This also gives us a Supabase server client for the signed-in user.
  const { supabase } = await requireUser()

  const { data: auth } = await supabase.auth.getClaims()

  const { data, error } = await supabase
    .from('user_books')
    .select('status, owned, purchase_date, purchase_price, edition_title, book(*)')
    .eq('user_id', auth!.claims.sub)
    .order('created_at', { ascending: false })

  if (error) {
    console.error('Failed to fetch books:', error.message)
  }

  const book =
    data?.flatMap(({ book: info, ...mine }) =>
      [info].flat().map((b) => ({ ...b, ...mine, title: mine.edition_title ?? b.title }))
    ) ?? []

  return (
    <div className="min-h-screen bg-base-100">
      <Navbar />
      <div className="flex items-start justify-center gap-6">
        <div className="w-full min-w-0 max-w-5xl">
          <div className="flex items-center justify-between mb-8">
            <AddBookButton />
          </div>
          <Books book={book} />
        </div>
        <SidePanel />
      </div>

    </div>
  )
}
