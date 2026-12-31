// components/Notifications.tsx  (server component)
import Link from 'next/link'
import { createClient } from '@/utils/supabase/server'

const NEW_FOR_DAYS = 7 // how long a follow counts towards the badge

const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })

function timeAgo(date: string) {
  const seconds = (new Date(date).getTime() - Date.now()) / 1000
  if (seconds > -60) return 'just now'
  if (seconds > -3600) return relative.format(Math.ceil(seconds / 60), 'minute')
  if (seconds > -86400) return relative.format(Math.ceil(seconds / 3600), 'hour')
  return relative.format(Math.ceil(seconds / 86400), 'day')
}

export default async function Notifications() {
  const supabase = await createClient()
  const { data: auth } = await supabase.auth.getClaims()
  if (!auth) return null // nothing to show when logged out

  const me = auth.claims.sub
  const since = new Date(Date.now() - NEW_FOR_DAYS * 86400000).toISOString()

  const [latest, recent] = await Promise.all([
    supabase
      .from('follows')
      .select('follower_id, created_at')
      .eq('following_id', me)
      .order('created_at', { ascending: false })
      .limit(10),
    supabase
      .from('follows')
      .select('follower_id', { count: 'exact', head: true })
      .eq('following_id', me)
      .gte('created_at', since),
  ])

  const follows = latest.data ?? []
  const newCount = recent.count ?? 0

  // usernames of the people who followed you
  const people = follows.length
    ? await supabase
        .from('profiles')
        .select('id, username')
        .in('id', follows.map((f) => f.follower_id))
    : null

  const failed = latest.error ?? recent.error ?? people?.error
  if (failed) console.error('Notifications error:', failed.message)

  const names = new Map(people?.data?.map((p) => [p.id, p.username as string | null]))

  return (
    <details className="dropdown dropdown-end">
      <summary className="btn btn-ghost btn-circle list-none" aria-label="Notifications">
        <div className="indicator">
          {newCount > 0 && (
            <span className="indicator-item badge badge-primary badge-xs rounded-full">
              {newCount > 99 ? '99+' : newCount}
            </span>
          )}
          <svg xmlns="http://www.w3.org/2000/svg" width="2em" height="2em" viewBox="0 0 24 24">
            <path
              fill="currentColor"
              d="M19 12.59V10c0-3.22-2.18-5.93-5.14-6.74C13.57 2.52 12.85 2 12 2s-1.56.52-1.86 1.26C7.18 4.08 5 6.79 5 10v2.59L3.29 14.3a1 1 0 0 0-.29.71v2c0 .55.45 1 1 1h16c.55 0 1-.45 1-1v-2c0-.27-.11-.52-.29-.71zM19 16H5v-.59l1.71-1.71a1 1 0 0 0 .29-.71v-3c0-2.76 2.24-5 5-5s5 2.24 5 5v3c0 .27.11.52.29.71L19 15.41zm-4.18 4H9.18c.41 1.17 1.51 2 2.82 2s2.41-.83 2.82-2"
            />
          </svg>
        </div>
      </summary>

      <ul className="menu flex-nowrap dropdown-content bg-base-100 border-2 border-base-content/10 rounded-lg z-50 w-64 max-h-96 overflow-y-auto p-2 shadow-lg gap-2">
        <li className="uppercase font-bold p-4">Notifications</li>

        {follows.length === 0 && (
          <li className="px-3 py-1 text-xs opacity-50">No notifications yet</li>
        )}

        {follows.map((f) => {
          const name = names.get(f.follower_id)
          return (
            <li key={f.follower_id}>
              <Link href={name ? `/profile/${encodeURIComponent(name)}` : '/community'} className="flex">
                <div className="avatar avatar-placeholder">
                  <div className="bg-neutral text-neutral-content w-8 rounded-full">
                    <span>{(name ?? '?').charAt(0).toUpperCase()}</span>
                  </div>
                </div>
                <div className="text-xs">
                  <p>
                    <span className="font-semibold">{name ?? 'Someone'}</span> followed you
                  </p>
                  <p className="opacity-50">{timeAgo(f.created_at)}</p>
                </div>
              </Link>
            </li>
          )
        })}
        <span className='text-xs p-4'>View all</span>
      </ul>
    </details>
  )
}
