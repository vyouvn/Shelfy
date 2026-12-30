import Form from 'next/form'
import Navbar from '@/components/Navbar'
import { requireUser } from '@/utils/supabase/require-user'
import SidePanel from '@/components/SidePanel'
import Link from "next/link";

export default async function CommunityPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>
}) {
  const { q = '' } = await searchParams
  const { supabase } = await requireUser()
  const { data: auth } = await supabase.auth.getClaims()

  let query = supabase
    .from('profiles')
    .select('id, username')
    .neq('id', auth!.claims.sub)       // hide yourself
    .not('username', 'is', null)
    .order('username')
    .limit(24)

  // escape characters that act as wildcards in a search
  const search = q.trim().replace(/[\\%_]/g, '\\$&')
  if (search) query = query.ilike('username', `%${search}%`)

  const { data: users, error } = await query
  if (error) console.error(error.message)

  return (
    <main className="min-h-screen bg-base-100">
      <Navbar />
      <div className="flex items-start justify-center gap-6">
        <div className="w-full min-w-0 max-w-5xl my-6">
        <h1 className="font-[--noto-serif] text-4xl font-bold mb-8">Community</h1>

        <Form action="/community" className="join w-full mb-8">
          <input
            key={q}
            name="q"
            defaultValue={q}
            placeholder="Search by username..."
            aria-label="Search by username"
            className="input join-item w-full"
          />
          <button className="btn btn-primary join-item">Search</button>
        </Form>

        {users?.length === 0 && (
          <p className="text-base-content/50">No users found.</p>
        )}

        <ul className="grid gap-3 sm:grid-cols-2">
          {users?.map((user) => (
            <li key={user.id}>
              <Link
                href={`/profile/${encodeURIComponent(user.username)}`}
                className="flex items-center gap-3 border-2 border-base-content/10 rounded-lg p-4 hover:bg-base-200"
              >
                <div className="avatar avatar-placeholder">
                  <div className="bg-neutral text-neutral-content w-10 rounded-full">
                    <span>{user.username.charAt(0).toUpperCase()}</span>
                  </div>
                </div>
                <span className="font-bold">{user.username}</span>
              </Link>
            </li>
          ))}
        </ul>
        </div>
        <SidePanel/>
      </div>
    </main>
  )
}
