'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Compass, ArrowRight, Loader2, ChevronDown } from 'lucide-react'
import { ExploreDetailDialog } from '@/components/explore-detail-dialog'
import { ExploreCardActions } from '@/components/explore-card-actions'
import { NewPromptDialog } from '@/components/new-prompt-dialog'
import { Button } from '@/components/ui/button'
import { fetchExplorePrompts } from '@/app/actions'
import { toast } from 'sonner'

export interface ExplorePrompt {
  id: string
  title?: string | null
  prompt_text: string
  model_used?: string | null
  tags?: string[] | null
  demo_image_urls?: string[] | null
  signedUrls?: string[]
  created_at: string
  usage_count?: number
  author_name?: string | null
  author_avatar?: string | null
}

interface ExplorePromptsGridProps {
  initialPrompts: ExplorePrompt[]
  totalCount: number
  isLoggedIn: boolean
  categories: { id: string; name: string }[]
  viewMode: string
  hasActiveFilters: boolean
  filterParams: {
    searchQuery?: string
    modelFilter?: string
    tagFilter?: string
    sortMode?: string
  }
}

export function ExplorePromptsGrid({
  initialPrompts,
  totalCount,
  isLoggedIn,
  categories,
  viewMode,
  hasActiveFilters,
  filterParams,
}: ExplorePromptsGridProps) {
  const [prompts, setPrompts] = useState<ExplorePrompt[]>(initialPrompts)
  const [prevInitial, setPrevInitial] = useState(initialPrompts)
  const [isLoadingMore, setIsLoadingMore] = useState(false)

  if (initialPrompts !== prevInitial) {
    setPrevInitial(initialPrompts)
    setPrompts(initialPrompts)
  }

  const hasMore = prompts.length < totalCount

  const handleLoadMore = async () => {
    if (isLoadingMore) return
    setIsLoadingMore(true)
    try {
      const res = await fetchExplorePrompts({
        offset: prompts.length,
        limit: 24,
        ...filterParams,
      })
      if (res.error) {
        toast.error(res.error)
      } else if (res.prompts && res.prompts.length > 0) {
        setPrompts((prev) => {
          const existingIds = new Set(prev.map((p) => p.id))
          const next = (res.prompts as ExplorePrompt[]).filter((p) => !existingIds.has(p.id))
          return [...prev, ...next]
        })
      }
    } catch {
      toast.error('Failed to load more prompts')
    } finally {
      setIsLoadingMore(false)
    }
  }

  if (prompts.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-6 sm:p-16 my-6 sm:my-8 rounded-2xl border border-dashed border-zinc-200 dark:border-white/10 bg-zinc-50/50 dark:bg-white/5 text-center max-w-xl mx-auto">
        <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center mb-4 border border-blue-500/20">
          <Compass className="w-6 h-6 sm:w-7 sm:h-7" />
        </div>
        <h3 className="text-base sm:text-lg font-bold text-zinc-900 dark:text-white mb-2">
          {hasActiveFilters ? 'No matching community prompts' : 'No public prompts yet'}
        </h3>
        <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mb-6 leading-relaxed">
          {hasActiveFilters
            ? 'Try clearing your search query or filters to discover more prompts.'
            : 'Be the first creator to share a prompt with the community! By default, prompts stay private in your vault until you choose to publish them.'}
        </p>

        {isLoggedIn ? (
          <NewPromptDialog
            categories={categories}
            triggerText="Publish First Prompt"
            triggerClassName="inline-flex items-center justify-center rounded-full text-sm font-medium transition-colors bg-primary text-primary-foreground shadow-md shadow-primary/20 hover:bg-primary/90 h-10 px-6 gap-2"
          />
        ) : (
          <Link href="/login?mode=signup">
            <Button className="rounded-full text-sm h-10 px-6 gap-2">
              Join to Share Prompts <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className={viewMode === 'list' ? 'flex flex-col gap-3 sm:gap-4' : 'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'}>
        {prompts.map((prompt) => {
          const authorName = prompt.author_name || 'Community Creator'
          const authorAvatar = prompt.author_avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${authorName}`

          return (
            <ExploreDetailDialog key={prompt.id} prompt={prompt} isLoggedIn={isLoggedIn}>
              <div className={`bg-white border border-zinc-200 dark:bg-[#1a1b1e] dark:border-white/5 rounded-xl flex hover:border-zinc-300 dark:hover:border-white/20 hover:shadow-md transition-all group overflow-hidden h-full text-left shadow-sm dark:shadow-none cursor-pointer ${viewMode === 'list' ? 'flex-col sm:flex-row items-stretch' : 'flex-col'}`}>
                {/* Image Thumbnail or Code Syntax Box */}
                <div className={`${viewMode === 'list' ? 'w-full sm:w-52 md:w-64 p-3 pb-0 sm:pb-3 sm:pr-0 shrink-0 flex flex-col' : 'p-3 pb-0'}`}>
                  {prompt.signedUrls && prompt.signedUrls.length > 0 ? (
                    <div className={`${viewMode === 'list' ? 'aspect-[16/10] sm:aspect-auto sm:h-full w-full min-h-[140px]' : 'aspect-[4/3]'} rounded-lg overflow-hidden relative bg-zinc-100 dark:bg-zinc-900`}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={prompt.signedUrls[0]}
                        alt={prompt.title || 'Prompt thumbnail'}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover transition-transform group-hover:scale-105 duration-300 absolute inset-0"
                      />
                      {prompt.signedUrls.length > 1 && (
                        <div className="absolute top-2 right-2 bg-black/60 text-white text-[10px] px-1.5 py-0.5 rounded z-10 backdrop-blur-sm">
                          1/{prompt.signedUrls.length}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className={`${viewMode === 'list' ? 'h-full min-h-[130px] w-full' : 'aspect-[4/3]'} rounded-lg bg-zinc-50 border border-zinc-100 dark:bg-[#0e0f11] dark:border-white/5 p-3.5 sm:p-4 flex flex-col gap-1.5 font-mono text-xs overflow-hidden relative`}>
                      <div className="text-zinc-400 dark:text-zinc-500 text-[10px] uppercase font-semibold flex items-center gap-1.5 relative z-10">
                        <span className="w-1.5 h-1.5 rounded-full bg-blue-500" /> Prompt
                      </div>
                      <div className="text-zinc-600 dark:text-zinc-400 mt-1 whitespace-pre-wrap line-clamp-4 relative z-10 leading-relaxed font-sans">
                        {prompt.prompt_text}
                      </div>
                      <div className="absolute inset-0 bg-gradient-to-t from-zinc-50 dark:from-[#0e0f11] via-transparent to-transparent pointer-events-none z-20" />
                    </div>
                  )}
                </div>

                {/* Details & Actions */}
                <div className="p-3.5 sm:p-4 flex-1 flex flex-col min-w-0">
                  {/* Author & Model header */}
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <div className="w-5 h-5 rounded-full overflow-hidden bg-slate-200 dark:bg-zinc-800 shrink-0 border border-white dark:border-zinc-800 shadow-xs">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={authorAvatar} alt={authorName} loading="lazy" className="w-full h-full object-cover" />
                      </div>
                      <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300 truncate max-w-[110px]">
                        {authorName}
                      </span>
                    </div>

                    {prompt.model_used && (
                      <span className="text-[10px] px-2 py-0.5 rounded bg-zinc-100 text-zinc-600 border border-zinc-200 dark:bg-white/5 dark:text-zinc-400 dark:border-white/10 font-medium shrink-0 truncate max-w-[110px]">
                        {prompt.model_used}
                      </span>
                    )}
                  </div>

                  <h3 className="font-semibold text-sm sm:text-[15px] text-zinc-900 dark:text-white leading-tight mb-2 truncate group-hover:text-primary transition-colors">
                    {prompt.title || 'Untitled Prompt'}
                  </h3>

                  <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 line-clamp-2 mb-3 flex-1 leading-relaxed">
                    {prompt.prompt_text}
                  </p>

                  {prompt.tags && prompt.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mb-3">
                      {prompt.tags.slice(0, 3).map((tag: string) => (
                        <span key={tag} className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-100 text-zinc-600 dark:bg-white/5 dark:text-zinc-400">
                          #{tag}
                        </span>
                      ))}
                      {prompt.tags.length > 3 && (
                        <span className="text-[10px] text-zinc-400 self-center">
                          +{prompt.tags.length - 3}
                        </span>
                      )}
                    </div>
                  )}

                  <div className="mt-auto pt-3 border-t border-zinc-100 dark:border-white/5 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-zinc-400">
                      {new Date(prompt.created_at).toLocaleDateString()}
                    </span>

                    <ExploreCardActions
                      promptId={prompt.id}
                      promptText={prompt.prompt_text}
                      title={prompt.title || 'Prompt'}
                      isLoggedIn={isLoggedIn}
                    />
                  </div>
                </div>
              </div>
            </ExploreDetailDialog>
          )
        })}
      </div>

      {hasMore && (
        <div className="flex flex-col items-center justify-center pt-4 pb-2 gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={handleLoadMore}
            disabled={isLoadingMore}
            className="rounded-full px-6 h-10 text-xs sm:text-sm font-medium border-zinc-200 dark:border-white/10 hover:bg-zinc-100 dark:hover:bg-white/5 gap-2"
          >
            {isLoadingMore ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Loading more...</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-4 h-4" />
                <span>Load More ({prompts.length} of {totalCount})</span>
              </>
            )}
          </Button>
        </div>
      )}
    </div>
  )
}
