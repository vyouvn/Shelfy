import { notFound } from 'next/navigation'
import Navbar from '@/components/Navbar'
import { requireUser } from '@/utils/supabase/require-user'
import Link from "next/link";
import { toggleFollow } from '../actions'

export default async function ProfilePage({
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

  const isMe = profile.id === auth!.claims.sub

  const [followers, following, myFollow] = await Promise.all([
    supabase.from('follows').select('*', { count: 'exact', head: true })
      .eq('following_id', profile.id),
    supabase.from('follows').select('*', { count: 'exact', head: true })
      .eq('follower_id', profile.id),
    supabase.from('follows').select('follower_id')
      .eq('follower_id', auth!.claims.sub)
      .eq('following_id', profile.id)
      .maybeSingle(),
  ])
  const isFollowing = !!myFollow.data

  const { data: count, error } = await supabase.rpc('owned_book_count', {
    profile_id: profile.id,
  })
  if (error) console.error(error.message)

  const { data: shelf, error: shelfError } = await supabase.rpc('user_shelf', {
    profile_id: profile.id,
  })
  if (shelfError) console.error(shelfError.message)

  const finished = (
    (shelf ?? []) as {
      id: string
      title: string
      cover: string | null
      status: string
      finished_at: string | null
    }[]
  )
    .filter((b) => b.status === 'finished')
    .sort((a, b) => (b.finished_at ?? '').localeCompare(a.finished_at ?? ''))

  const recentReads = finished.slice(0, 4)

  const toDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Makassar' })
  const today = toDay.format(new Date())
  const finishedDays = finished.flatMap((b) =>
    b.finished_at ? [toDay.format(new Date(b.finished_at))] : []
  )
  const readThisMonth = finishedDays.filter((d) => d.startsWith(today.slice(0, 7))).length
  const readThisYear = finishedDays.filter((d) => d.startsWith(today.slice(0, 4))).length

  return (
    <main className="min-h-screen bg-base-100">
      <Navbar />
      <div className="mx-auto max-w-2xl px-6 py-10">
        <div className="flex items-center gap-4">
          <div className="avatar avatar-placeholder">
            <div className="bg-neutral text-neutral-content w-32 rounded-full">
              <span className="text-4xl">{profile.username.charAt(0).toUpperCase()}</span>
            </div>
          </div>
          <div>
            <p className="text-xl font-bold">{profile.username}</p>
            {/*{isMe && <p className="text-sm text-base-content/50">{auth!.claims.email}</p>}*/}
            <p className="text-sm">
              {followers.count ?? 0} {followers.count === 1 ? 'follower' : 'followers'}
              {' · '}
              {following.count ?? 0} following
            </p>
            {!isMe && (
              <form action={toggleFollow.bind(null, profile.id, !isFollowing)}>
                <button className={`btn btn-sm mt-2 ${isFollowing ? 'btn-outline' : 'btn-primary'}`}>
                  {isFollowing ? 'Following' : 'Follow'}
                </button>
              </form>
            )}
          </div>
        </div>

        <div className="stats stats-vertical lg:stats-horizontal rounded-lg border-2 border-base-content/10 shadow">
          <div className="stat">
            <div className="stat-title">Books Owned</div>
            <div className="stat-value">{count ?? '—'}</div>
          </div>

          <div className="stat">
            <div className="stat-title">Read This Month</div>
            <div className="stat-value">{readThisMonth}</div>
          </div>

          <div className="stat">
            <div className="stat-title">Read This Year</div>
            <div className="stat-value">{readThisYear}</div>
          </div>
        </div>

        <Link
          href={`/profile/${encodeURIComponent(profile.username)}/books`}
          className="btn btn-primary mt-4"
        >
          View books
        </Link>
        <div className="mt-8">
          <h2 className="uppercase font-bold">Recent Read</h2>
          {recentReads.length === 0 && (
            <p className="text-sm text-base-content/50 py-4">No finished books yet</p>
          )}
          <div className="grid grid-cols-4 gap-2 py-4">
            {recentReads.map((book) => (
              <Link
                key={book.id}
                href={`/books/${book.id}`}
                title={book.title}
                className="aspect-2/3 overflow-hidden rounded-md bg-base-300 border border-base-content/10 shadow hover:shadow-md transition-shadow"
              >
                {book.cover ? (
                  <img src={book.cover} alt={book.title} className="w-full h-full object-cover" />
                ) : (
                  <span className="flex h-full items-center justify-center p-2 text-center text-sm">
                    {book.title}
                  </span>
                )}
              </Link>
            ))}
          </div>
        </div>
        <div>
          <h2 className="uppercase font-bold">Recent Updates</h2>
        </div>
      </div>
    </main>
  )
}
