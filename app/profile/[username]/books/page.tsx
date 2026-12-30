import { notFound, redirect } from 'next/navigation'
import Navbar from '@/components/Navbar'
import Books from '@/components/Books'
import { requireUser } from '@/utils/supabase/require-user'

export default async function UserBooksPage({
  params,
}: {
  params: Promise<{ username: string }>
}) {
  const { username } = await params
  const { supabase } = await requireUser()
  const { data: auth } = await supabase.auth.getClaims()

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, username')
    .eq('username', decodeURIComponent(username))
    .maybeSingle()

  if (!profile) notFound()
  if (profile.id === auth!.claims.sub) redirect('/books') // your own, editable

  const { data, error } = await supabase.rpc('user_shelf', { profile_id: profile.id })
  if (error) console.error(error.message)

  return (
    <div className="min-h-screen bg-base-100">
      <Navbar />
      <div className="mx-auto max-w-5xl py-6">
        <Books book={data ?? []} readOnly owner={profile.username} />
      </div>
    </div>
  )
}
