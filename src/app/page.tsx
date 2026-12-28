import { createClient, getCachedUser, getCachedCategories } from '@/utils/supabase/server'
import { Search } from 'lucide-react'
import { NewPromptDialog } from '@/components/new-prompt-dialog'
import { Sidebar } from '@/components/sidebar'
import { MobileSidebar } from '@/components/mobile-sidebar'
import { LandingPage } from '@/components/landing-page'
import { EmptyState } from '@/components/empty-state'
import { SearchBar } from '@/components/search-bar'
import { Toolbar } from '@/components/toolbar'
import { WorkspacePromptsGrid, type WorkspacePrompt } from '@/components/workspace-prompts-grid'
import Link from 'next/link'

const WORKSPACE_PAGE_SIZE = 24
const PROMPT_SELECT_COLUMNS =
  'id, title, prompt_text, model_used, tags, demo_image_urls, is_favorite, visibility, category_id, created_at, usage_count, last_used_at'

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{
    category?: string
    q?: string
    model?: string
    tag?: string
    favorites?: string
    view?: string
    sort?: string
  }>
}) {
  const user = await getCachedUser()

  if (!user) {
    return <LandingPage />
  }

  const supabase = await createClient()

  // Resolve search parameters for Next.js 16 App Router
  const resolvedParams = await searchParams
  const categoryId = resolvedParams?.category
  const searchQuery = resolvedParams?.q
  const modelFilter = resolvedParams?.model
  const tagFilter = resolvedParams?.tag
  const favoritesFilter = resolvedParams?.favorites !== undefined
  const viewMode = resolvedParams?.view || 'grid'
  const sortMode = resolvedParams?.sort || 'newest'

  // Setup filtered prompts query (paginated & column-projected for fast load at scale)
  let query = supabase
    .from('prompts')
    .select(PROMPT_SELECT_COLUMNS, { count: 'exact' })
    .eq('user_id', user.id)

  if (categoryId) {
    query = query.eq('category_id', categoryId)
  }

  if (modelFilter) {
    query = query.eq('model_used', modelFilter)
  }

  if (tagFilter) {
    query = query.contains('tags', [tagFilter])
  }

  if (favoritesFilter) {
    query = query.eq('is_favorite', true)
  }

  if (searchQuery) {
    query = query.or(`title.ilike.%${searchQuery}%,prompt_text.ilike.%${searchQuery}%`)
  }

  if (sortMode === 'oldest') {
    query = query.order('created_at', { ascending: true })
  } else if (sortMode === 'popular') {
    query = query.order('usage_count', { ascending: false })
  } else if (sortMode === 'az') {
    query = query.order('title', { ascending: true })
  } else {
    query = query.order('created_at', { ascending: false })
  }

  query = query.range(0, WORKSPACE_PAGE_SIZE - 1)

  // Execute queries in parallel; use fast Postgres facet RPC if available
  const [categories, facetsRes, promptsRes] = await Promise.all([
    getCachedCategories(user.id),
    supabase.rpc('get_user_prompt_facets', { p_user_id: user.id }),
    query,
  ])

  let allModels: string[] = []
  let allTags: string[] = []
  let totalUserPromptCount = promptsRes.count ?? 0

  if (!facetsRes.error && facetsRes.data) {
    const facetData = facetsRes.data as {
      models?: string[]
      tags?: string[]
      total_count?: number
    }
    allModels = Array.isArray(facetData.models) ? facetData.models : []
    allTags = Array.isArray(facetData.tags) ? facetData.tags : []
    if (typeof facetData.total_count === 'number') {
      totalUserPromptCount = facetData.total_count
    }
  } else {
    // Graceful fallback if migration 00012 hasn't been applied yet
    const { data: fallbackRows, count: fallbackCount } = await supabase
      .from('prompts')
      .select('model_used, tags', { count: 'exact' })
      .eq('user_id', user.id)
      .limit(500)

    const uniqueModels = new Set<string>()
    const uniqueTags = new Set<string>()
    fallbackRows?.forEach((p) => {
      if (p.model_used) uniqueModels.add(p.model_used)
      if (p.tags && Array.isArray(p.tags)) {
        p.tags.forEach((t: string) => {
          if (t) uniqueTags.add(t)
        })
      }
    })
    allModels = Array.from(uniqueModels).sort()
    allTags = Array.from(uniqueTags).sort()
    if (typeof fallbackCount === 'number') {
      totalUserPromptCount = fallbackCount
    }
  }

  const prompts = promptsRes.data || []
  const matchingTotalCount = promptsRes.count ?? prompts.length

  const promptsWithUrls: WorkspacePrompt[] = prompts.map((prompt) => {
    const signedUrls: string[] = []
    if (prompt.demo_image_urls && prompt.demo_image_urls.length > 0) {
      for (const url of prompt.demo_image_urls) {
        const { data } = supabase.storage.from('prompt-images').getPublicUrl(url)
        if (data?.publicUrl) signedUrls.push(data.publicUrl)
      }
    }
    return { ...prompt, signedUrls } as WorkspacePrompt
  })

  return (
    <div className="flex h-screen overflow-hidden text-zinc-900 font-sans bg-slate-100 dark:text-zinc-100 dark:bg-[#090a0f] relative">
      {/* Subtle ambient glow */}
      <div className="absolute top-0 left-0 w-[60%] h-[60%] rounded-full bg-blue-400/15 dark:bg-blue-600/10 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-0 right-[-10%] w-[40%] h-[40%] rounded-full bg-teal-400/15 dark:bg-teal-500/10 blur-[100px] pointer-events-none" />

      <div className="z-10 flex h-full w-full">
        <Sidebar activeCategoryId={categoryId} isFavoritesView={favoritesFilter} />

        {/* Main Area */}
        <div className="flex flex-1 flex-col overflow-hidden relative min-w-0">
          {/* Header Bar */}
          <header className="flex h-16 md:h-20 items-center justify-between shrink-0 bg-transparent px-3 sm:px-6 gap-2 sm:gap-4">
            <div className="flex items-center gap-2 sm:gap-4 flex-1 min-w-0">
              <MobileSidebar activeCategoryId={categoryId} isFavoritesView={favoritesFilter} />
              <SearchBar className="flex-1 min-w-0 max-w-md" />
            </div>

            <div className="flex items-center gap-2 sm:gap-4 shrink-0">
              <Link
                href="/profile"
                className="flex items-center gap-2 sm:gap-3 bg-zinc-100 dark:bg-white/5 rounded-full p-1 sm:pr-2.5 md:pr-3 border border-zinc-200 dark:border-white/10 cursor-pointer hover:bg-zinc-200 dark:hover:bg-white/10 transition-colors shrink-0"
              >
                <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-slate-200 dark:bg-zinc-800 overflow-hidden shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={
                      user.user_metadata?.avatar_url ||
                      `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.email}`
                    }
                    alt="Avatar"
                    className="w-full h-full object-cover"
                  />
                </div>
                <span className="hidden sm:inline text-xs font-medium font-sans text-zinc-700 dark:text-zinc-300 truncate max-w-[100px] sm:max-w-[120px]">
                  {user.user_metadata?.display_name ||
                    user.user_metadata?.full_name ||
                    user.email?.split('@')[0] ||
                    'User'}
                </span>
              </Link>
            </div>
          </header>

          {/* Opaque App Content Shell */}
          <div className="flex-1 bg-white dark:bg-[#0e0f11] rounded-tl-2xl sm:rounded-tl-3xl border-t border-l border-white dark:border-white/5 flex flex-col overflow-y-auto shadow-2xl shadow-slate-200 dark:shadow-2xl">
            {/* Header Section */}
            <div className="px-4 sm:px-6 py-5 sm:py-8 pb-4 shrink-0">
              <div className="flex flex-row items-center justify-between gap-3 sm:gap-4">
                <div className="min-w-0">
                  <h1 className="text-xl sm:text-3xl font-bold font-sans tracking-tight text-zinc-900 dark:text-white mb-0.5 sm:mb-1 truncate">
                    {favoritesFilter ? 'Favorites' : 'My Prompts'}
                  </h1>
                  <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 truncate">
                    {favoritesFilter ? 'Your starred prompts' : 'Prompt Management Dashboard'}
                  </p>
                </div>
                <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                  <NewPromptDialog categories={categories} />
                </div>
              </div>

              <Toolbar
                promptCount={matchingTotalCount}
                models={allModels}
                tags={allTags}
              />
            </div>

            {/* Dynamic View (Grid or List) */}
            <div className="px-4 sm:px-6 pb-8 pt-0">
              {searchQuery && (
                <div className="mb-4 flex items-center justify-between gap-2 px-3.5 py-2 bg-blue-500/10 border border-blue-500/20 rounded-xl text-xs text-blue-700 dark:text-blue-300">
                  <div className="flex items-center gap-2 truncate">
                    <Search className="w-3.5 h-3.5 shrink-0 text-blue-500" />
                    <span className="truncate">
                      Search results for: <strong>&ldquo;{searchQuery}&rdquo;</strong> ({matchingTotalCount}{' '}
                      {matchingTotalCount === 1 ? 'prompt' : 'prompts'} found)
                    </span>
                  </div>
                  <Link
                    href={categoryId ? `/?category=${categoryId}` : '/'}
                    className="shrink-0 flex items-center gap-1 font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    Clear
                  </Link>
                </div>
              )}

              {totalUserPromptCount === 0 && !searchQuery && !categoryId && !modelFilter && !tagFilter && !favoritesFilter ? (
                <EmptyState categories={categories} />
              ) : (
                <WorkspacePromptsGrid
                  initialPrompts={promptsWithUrls}
                  totalCount={matchingTotalCount}
                  categories={categories}
                  viewMode={viewMode}
                  favoritesFilter={favoritesFilter}
                  filterParams={{
                    categoryId,
                    searchQuery,
                    modelFilter,
                    tagFilter,
                    favoritesFilter,
                    sortMode,
                  }}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
