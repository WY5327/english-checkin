import { createClient } from '@supabase/supabase-js'
import type { Attempt } from './quiz'
const { VITE_SUPABASE_URL: url, VITE_SUPABASE_KEY: key } = import.meta.env
export const db =
  url && key
    ? createClient(url, key, {
        auth: {
          storage: sessionStorage,
          storageKey: 'wordmark-auth',
          detectSessionInUrl: false,
        },
      })
    : null
export async function check<T>(res: { error: unknown; data: T }) {
  if (res.error) throw res.error
  return res.data
}
export async function readCloud() {
  const kind = (await check(await db!.from('members').select('kind').single()))!
    .kind as string
  const [entries, positions, replies, likes] = await Promise.all([
    db!
      .from('checkins')
      .select('*')
      .order('created_at', { ascending: false })
      .then(check),
    db!.from('progress').select('*').then(check),
    db!.from('replies').select('*').order('created_at').then(check),
    db!.from('likes').select('*').then(check),
  ])
  return {
    kind,
    records: entries as Attempt[],
    positions: positions!,
    replies: replies!,
    likes: likes!.map((x) => x.entry),
  }
}
export async function submit(q: Attempt) {
  const { error } = await db!.from('checkins').insert(q)
  if (error && error.code !== '23505') throw error
  // A previous response may have been lost. Only acknowledge after reading the row.
  return (await check(
    await db!.from('checkins').select('*').eq('id', q.id).single(),
  )) as Attempt
}
