import { createClient } from '@/utils/supabase/server'

export default async function Username({
  initialOnly = false,
}: {
  initialOnly?: boolean
}) {
  const supabase = await createClient()

  const { data: auth } = await supabase.auth.getClaims()
  const userId = auth?.claims.sub
  if (!userId) return null // not logged in

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('username')
    .eq('id', userId)
    .maybeSingle()

  if (error) console.error(error.message)

  const username = profile?.username

  if (initialOnly) {
    return <>{username?.charAt(0).toUpperCase() || '?'}</>
  }

  return <span>{username}</span>
}
