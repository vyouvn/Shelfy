'use server'

import { revalidatePath } from 'next/cache'
import { requireUser } from '@/utils/supabase/require-user'

export async function toggleFollow(profileId: string, follow: boolean) {
  const { supabase } = await requireUser()
  const { data: auth } = await supabase.auth.getClaims()
  const userId = auth!.claims.sub

  const { error } = follow
    ? await supabase.from('follows').insert({ follower_id: userId, following_id: profileId })
    : await supabase.from('follows').delete()
        .eq('follower_id', userId)
        .eq('following_id', profileId)

  // 23505 = already following, e.g. from a double click
  if (error && error.code !== '23505') console.error(error.message)

  revalidatePath('/profile/[username]', 'page')
}
