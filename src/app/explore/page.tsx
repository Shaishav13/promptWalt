import { createClient, getCachedUser, getCachedCategories } from '@/utils/supabase/server'
import { Sidebar } from '@/components/sidebar'
import { MobileSidebar } from '@/components/mobile-sidebar'
import { SearchBar } from '@/components/search-bar'
import { Toolbar } from '@/components/toolbar'
import { ThemeToggle } from '@/components/theme-toggle'
import { NewPromptDialog } from '@/components/new-prompt-dialog'
import { ExplorePromptsGrid, type ExplorePrompt } from '@/components/explore-prompts-grid'
import { Button } from '@/components/ui/button'
import { Compass, Sparkles, Globe, LogIn, Search } from 'lucide-react'
import Link from 'next/link'
import Image from 'next/image'

export const dynamic = 'force-dynamic'

const EXPLORE_PAGE_SIZE = 24
const EXPLORE_SELECT_COLUMNS =
  'id, title, prompt_text, model_used, tags, demo_image_urls, visibility, created_at, usage_count, author_name, author_avatar'

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; model?: string; tag?: string; view?: string; sort?: string }>
}) {
  const [supabase, user] = await Promise.all([createClient(), getCachedUser()])

  const resolvedParams = await searchParams
  const searchQuery = resolvedParams?.q
  const modelFilter = resolvedParams?.model
  const tagFilter = resolvedParams?.tag
  const viewMode = resolvedParams?.view || 'grid'
  const sortMode = resolvedParams?.sort || 'newest'

  let query = supabase
    .from('prompts')
    .select(EXPLORE_SELECT_COLUMNS, { count: 'exact' })
    .eq('visibility', 'public')

  if (modelFilter && modelFilter !== 'all') {
    query = query.eq('model_used', modelFilter)
  }

  if (tagFilter && tagFilter !== 'all') {
    query = query.contains('tags', [tagFilter])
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

  query = query.range(0, EXPLORE_PAGE_SIZE - 1)

  const [promptsRes, allPublicPromptsRes, categories] = await Promise.all([
    query,
    supabase.from('prompts').select('model_used, tags').eq('visibility', 'public').limit(500),
    user ? getCachedCategories(user.id) : Promise.resolve([]),
  ])

  const prompts = promptsRes.data || []
  const matchingTotalCount = promptsRes.count ?? prompts.length
  const allPublicPrompts = allPublicPromptsRes.data || []

  const uniqueModels = new Set<string>()
  const uniqueTags = new Set<string>()

  allPublicPrompts.forEach((p) => {
    if (p.model_used) uniqueModels.add(p.model_used)
    if (p.tags && Array.isArray(p.tags)) {
      p.tags.forEach((t: string) => {
        if (t) uniqueTags.add(t)
      })
    }
  })

  const allModels = Array.from(uniqueModels).sort()
  const allTags = Array.from(uniqueTags).sort()

  const promptsWithUrls: ExplorePrompt[] = prompts.map((prompt) => {
    const signedUrls: string[] = []
    if (prompt.demo_image_urls && prompt.demo_image_urls.length > 0) {
      for (const url of prompt.demo_image_urls) {
        const { data } = supabase.storage.from('prompt-images').getPublicUrl(url)
        if (data?.publicUrl) signedUrls.push(data.publicUrl)
      }
    }
    return { ...prompt, signedUrls } as ExplorePrompt
  })

  return (
    <div className="flex h-screen overflow-hidden text-zinc-900 font-sans bg-slate-100 dark:text-zinc-100 dark:bg-[#090a0f] relative">
      {/* Decorative ambient glow */}
      <div className="absolute top-0 left-0 w-[60%] h-[60%] rounded-full bg-blue-500/15 dark:bg-blue-600/10 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-0 right-[-10%] w-[40%] h-[40%] rounded-full bg-teal-400/15 dark:bg-teal-500/10 blur-[100px] pointer-events-none" />

      <div className="z-10 flex h-full w-full">
        {user ? (
          <Sidebar activePath="/explore" />
        ) : (
          <aside className="hidden w-[240px] lg:w-[260px] flex-col bg-transparent text-zinc-600 dark:text-zinc-400 md:flex flex-shrink-0 z-10">
            <div className="flex h-16 items-center gap-3 px-6 shrink-0 pt-2">
              <Image src="/logo.png" alt="PromptWalt" width={28} height={28} className="rounded-md" />
              <span className="text-lg font-bold font-sans text-zinc-900 dark:text-white tracking-tight">PromptWalt</span>
            </div>
            <div className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
              <Link href="/">
                <Button variant="ghost" className="w-full justify-start h-10 px-3 rounded-lg text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white">
                  <span>Home</span>
                </Button>
              </Link>
              <Link href="/explore">
                <Button variant="ghost" className="w-full justify-start h-10 px-3 rounded-lg bg-white shadow-sm text-zinc-900 dark:bg-[#1a1b23] dark:text-zinc-50 dark:shadow-none font-semibold">
                  <Compass className="mr-3 h-[18px] w-[18px] text-blue-600 dark:text-blue-400" />
                  <span>Explore</span>
                </Button>
              </Link>
              <div className="pt-6 px-3">
                <div className="p-4 rounded-2xl bg-white/70 dark:bg-white/5 border border-zinc-200/60 dark:border-white/10 text-center">
                  <Sparkles className="w-6 h-6 mx-auto mb-2 text-primary" />
                  <p className="text-xs font-semibold text-zinc-900 dark:text-white mb-1">Create Your Vault</p>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mb-3">Save prompts and organize with custom categories.</p>
                  <Link href="/login?mode=signup">
                    <Button size="sm" className="w-full text-xs rounded-full h-8">
                      Sign Up Free
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
            <div className="p-4 shrink-0 mt-auto flex items-center justify-between border-t border-zinc-200/50 dark:border-white/5">
              <Link href="/login" className="flex items-center gap-2 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white">
                <LogIn className="w-4 h-4" /> Log In
              </Link>
              <ThemeToggle />
            </div>
          </aside>
        )}

        {/* Main Content Area */}
        <div className="flex flex-1 flex-col overflow-hidden relative min-w-0">
          {/* Header Bar */}
          <header className="flex h-16 md:h-20 items-center justify-between shrink-0 bg-transparent px-3 sm:px-6 gap-2 sm:gap-4 border-b border-zinc-200/50 dark:border-white/5">
            <div className="flex items-center gap-2 sm:gap-4 flex-1 min-w-0">
              {user ? (
                <MobileSidebar activePath="/explore" />
              ) : (
                <Link href="/" className="flex items-center gap-2 md:hidden shrink-0">
                  <Image src="/logo.png" alt="PromptWalt" width={24} height={24} className="rounded-md" />
                  <span className="font-bold text-sm hidden sm:inline">PromptWalt</span>
                </Link>
              )}

              <SearchBar basePath="/explore" placeholder="Search community prompts..." className="flex-1 min-w-0 max-w-md" />
            </div>

            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              {user ? (
                <Link href="/profile" className="flex items-center gap-2 sm:gap-3 bg-zinc-100 dark:bg-white/5 rounded-full p-1 sm:pr-2.5 md:pr-3 border border-zinc-200 dark:border-white/10 cursor-pointer hover:bg-zinc-200 dark:hover:bg-white/10 transition-colors shrink-0">
                  <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-slate-200 dark:bg-zinc-800 overflow-hidden shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={user.user_metadata?.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.email}`} alt="Avatar" className="w-full h-full object-cover" />
                  </div>
                  <span className="hidden sm:inline text-xs font-medium font-sans text-zinc-700 dark:text-zinc-300 truncate max-w-[90px] sm:max-w-[120px]">
                    {user.user_metadata?.display_name || user.user_metadata?.full_name || user.email?.split('@')[0] || 'User'}
                  </span>
                </Link>
              ) : (
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <ThemeToggle />
                  <Link href="/login">
                    <Button variant="outline" size="sm" className="rounded-full text-xs h-8 sm:h-9 px-2.5 sm:px-3">
                      Log In
                    </Button>
                  </Link>
                  <Link href="/login?mode=signup">
                    <Button size="sm" className="rounded-full text-xs h-8 sm:h-9 px-2.5 sm:px-3 shadow-md shadow-primary/20">
                      Sign Up
                    </Button>
                  </Link>
                </div>
              )}
            </div>
          </header>

          {/* Opaque App Content Shell */}
          <div className="flex-1 bg-white dark:bg-[#0e0f11] rounded-tl-2xl sm:rounded-tl-3xl border-t border-l border-white dark:border-white/5 flex flex-col overflow-y-auto shadow-2xl shadow-slate-200 dark:shadow-2xl">
            {/* Header Section */}
            <div className="px-4 sm:px-6 py-5 sm:py-8 pb-4 shrink-0">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 text-[11px] font-semibold uppercase tracking-wider mb-2 border border-blue-500/20">
                    <Globe className="w-3.5 h-3.5" /> Public Community Feed
                  </div>
                  <h1 className="text-xl sm:text-3xl font-bold font-sans tracking-tight text-zinc-900 dark:text-white mb-1">
                    Explore Prompts
                  </h1>
                  <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400">
                    Discover and fork prompts made public by creators across ChatGPT, Claude, Midjourney and more.
                  </p>
                </div>

                {user && (
                  <div className="flex items-center gap-3 shrink-0">
                    <NewPromptDialog
                      categories={categories}
                      triggerText="Post a Prompt"
                      triggerClassName="inline-flex items-center justify-center rounded-full text-xs sm:text-sm font-medium transition-colors bg-primary text-primary-foreground shadow hover:bg-primary/90 h-9 px-4 gap-2"
                    />
                  </div>
                )}
              </div>

              <Toolbar
                basePath="/explore"
                promptCount={matchingTotalCount}
                models={allModels}
                tags={allTags}
                label="Public Prompts"
              />
            </div>

            {/* Prompts Feed */}
            <div className="px-4 sm:px-6 pb-12 pt-2">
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
                    href="/explore"
                    className="shrink-0 flex items-center gap-1 font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    Clear
                  </Link>
                </div>
              )}

              <ExplorePromptsGrid
                initialPrompts={promptsWithUrls}
                totalCount={matchingTotalCount}
                isLoggedIn={!!user}
                categories={categories}
                viewMode={viewMode}
                hasActiveFilters={Boolean(searchQuery || modelFilter || tagFilter)}
                filterParams={{
                  searchQuery,
                  modelFilter,
                  tagFilter,
                  sortMode,
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
