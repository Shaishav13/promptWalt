import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { cache } from 'react'

export const createClient = cache(async () => {
  const cookieStore = await cookies()

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options)
            })
          } catch {
            // The `set` method was called from a Server Component.
            // This can be ignored if you have proxy/middleware refreshing
            // user sessions.
          }
        },
      },
    }
  )
})

/**
 * Deduplicates `supabase.auth.getUser()` across all Server Components
 * rendered during a single request (Page, Sidebar, MobileSidebar, etc.).
 */
export const getCachedUser = cache(async () => {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  return user
})

/**
 * Deduplicates user categories fetching across Page, Sidebar, and MobileSidebar.
 */
export const getCachedCategories = cache(async (userId: string) => {
  const supabase = await createClient()
  const { data } = await supabase
    .from('categories')
    .select('id, name, color')
    .eq('user_id', userId)
    .order('name')
  return data || []
})
