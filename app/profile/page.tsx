import { redirect } from 'next/navigation'
import { requireUser } from '@/utils/supabase/require-user'

export default async function MyProfile() {
  const { supabase } = await requireUser()
  const { data: auth } = await supabase.auth.getClaims()

  const { data: profile } = await supabase
    .from('profiles')
    .select('username')
    .eq('id', auth!.claims.sub)
    .maybeSingle()

  if (!profile?.username) redirect('/')   // no username set yet
  redirect(`/profile/${encodeURIComponent(profile.username)}`)
}
