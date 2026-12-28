'use client'

import { useState } from 'react'
import { Globe, Star, Copy, Check, Loader2, ChevronDown, ArrowUpRight } from 'lucide-react'
import { PromptDetailDialog } from '@/components/prompt-detail-dialog'
import { FavoriteButton } from '@/components/favorite-button'
import { fetchWorkspacePrompts, logPromptUsage } from '@/app/actions'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'

export interface WorkspacePrompt {
  id: string
  title: string
  prompt_text: string
  model_used?: string
  tags?: string[]
  demo_image_urls?: string[]
  signedUrls?: string[]
  is_favorite?: boolean
  visibility?: 'private' | 'shared' | 'public'
  category_id?: string | null
  created_at: string
  usage_count?: number
  last_used_at?: string
}

interface WorkspacePromptsGridProps {
  initialPrompts: WorkspacePrompt[]
  totalCount: number
  categories: { id: string; name: string }[]
  viewMode: string
  favoritesFilter: boolean
  filterParams: {
    categoryId?: string
    searchQuery?: string
    modelFilter?: string
    tagFilter?: string
    favoritesFilter?: boolean
    sortMode?: string
  }
}

function CardQuickCopyButton({ promptId, promptText }: { promptId: string; promptText: string }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    navigator.clipboard.writeText(promptText)
    setCopied(true)
    toast.success('Prompt copied to clipboard')
    logPromptUsage(promptId)
    setTimeout(() => setCopied(false), 1800)
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:text-white dark:hover:bg-white/10 transition-colors"
      title="Copy prompt"
      aria-label="Copy prompt"
    >
      {copied ? (
        <>
          <Check className="w-3.5 h-3.5 text-emerald-500" />
          <span className="text-emerald-600 dark:text-emerald-400">Copied</span>
        </>
      ) : (
        <>
          <Copy className="w-3.5 h-3.5" />
          <span>Copy</span>
        </>
      )}
    </button>
  )
}

export function WorkspacePromptsGrid({
  initialPrompts,
  totalCount,
  categories,
  viewMode,
  favoritesFilter,
  filterParams,
}: WorkspacePromptsGridProps) {
  const [prompts, setPrompts] = useState<WorkspacePrompt[]>(initialPrompts)
  const [prevInitial, setPrevInitial] = useState(initialPrompts)
  const [isLoadingMore, setIsLoadingMore] = useState(false)

  // Sync whenever server props refresh (search, filter, new prompt saved, edit, delete)
  if (initialPrompts !== prevInitial) {
    setPrevInitial(initialPrompts)
    setPrompts(initialPrompts)
  }

  const categoryMap = new Map(categories.map((c) => [c.id, c]))
  const hasMore = prompts.length < totalCount

  const handleLoadMore = async () => {
    if (isLoadingMore) return
    setIsLoadingMore(true)
    try {
      const res = await fetchWorkspacePrompts({
        offset: prompts.length,
        limit: 24,
        ...filterParams,
      })
      if (res.error) {
        toast.error(res.error)
      } else if (res.prompts && res.prompts.length > 0) {
        setPrompts((prev) => {
          const existingIds = new Set(prev.map((p) => p.id))
          const next = (res.prompts as WorkspacePrompt[]).filter((p) => !existingIds.has(p.id))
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
      <div className="col-span-full flex flex-col h-64 items-center justify-center rounded-xl border border-dashed border-zinc-300 bg-white dark:border-white/10 dark:bg-[#1a1b1e] px-4 text-center">
        {favoritesFilter ? (
          <>
            <Star className="h-8 w-8 text-zinc-400 dark:text-zinc-500 mb-3" />
            <p className="text-sm text-zinc-600 dark:text-zinc-300 font-medium">You haven&apos;t favorited any prompts yet.</p>
            <p className="text-xs text-zinc-400 mt-1">Click the star icon on a prompt to add it here.</p>
          </>
        ) : (
          <p className="text-sm text-zinc-500">No matching prompts found.</p>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className={viewMode === 'list' ? 'flex flex-col gap-3 sm:gap-4' : 'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'}>
        {prompts.map((prompt) => {
          const cat = prompt.category_id ? categoryMap.get(prompt.category_id) : undefined
          return (
            <PromptDetailDialog key={prompt.id} prompt={prompt} categories={categories}>
              <div className={`bg-white border border-zinc-200 dark:bg-[#1a1b1e] dark:border-white/5 rounded-xl flex hover:border-zinc-300 dark:hover:border-white/20 transition-all group overflow-hidden h-full text-left shadow-sm dark:shadow-none ${viewMode === 'list' ? 'flex-col sm:flex-row items-stretch' : 'flex-col'}`}>
                <div className={`${viewMode === 'list' ? 'w-full sm:w-52 md:w-64 p-3 pb-0 sm:pb-3 sm:pr-0 shrink-0 flex flex-col' : 'p-3 pb-0'}`}>
                  {prompt.signedUrls && prompt.signedUrls.length > 0 ? (
                    <div className={`${viewMode === 'list' ? 'aspect-[16/10] sm:aspect-auto sm:h-full w-full min-h-[140px]' : 'aspect-[4/3]'} rounded-lg overflow-hidden relative bg-zinc-100 dark:bg-zinc-900`}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={prompt.signedUrls[0]}
                        alt={prompt.title || 'Prompt image'}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover transition-transform group-hover:scale-105 duration-300 absolute inset-0"
                      />
                      {prompt.signedUrls.length > 1 && (
                        <div className="absolute top-2 right-2 bg-black/65 backdrop-blur-sm text-white text-[10px] font-medium px-1.5 py-0.5 rounded z-10">
                          1/{prompt.signedUrls.length}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className={`${viewMode === 'list' ? 'h-full min-h-[130px] w-full' : 'aspect-[4/3]'} rounded-lg bg-zinc-50 border border-zinc-100 dark:bg-[#0e0f11] dark:border-white/5 p-3.5 sm:p-4 flex flex-col gap-1.5 font-mono text-xs overflow-hidden relative`}>
                      <div className="text-[10px] uppercase tracking-wider font-semibold text-zinc-400 dark:text-zinc-500 relative z-10 flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500/80" />
                        <span>Prompt</span>
                      </div>
                      <div className="text-zinc-600 dark:text-zinc-400 mt-1 whitespace-pre-wrap line-clamp-4 sm:line-clamp-5 relative z-10 leading-relaxed font-sans text-xs">
                        {prompt.prompt_text}
                      </div>
                      <div className="absolute inset-0 bg-gradient-to-t from-zinc-50 dark:from-[#0e0f11] via-transparent to-transparent pointer-events-none z-20" />
                    </div>
                  )}
                </div>

                <div className="p-3.5 sm:p-4 flex-1 flex flex-col min-w-0">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <h3 className="font-semibold text-sm sm:text-[15px] text-zinc-900 dark:text-white leading-snug truncate">
                      {prompt.title || 'Untitled Prompt'}
                    </h3>
                    <div className="shrink-0 -mr-1 -mt-1">
                      <FavoriteButton promptId={prompt.id} initialIsFavorite={prompt.is_favorite || false} />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5 mb-2.5">
                    {cat && (
                      <span className="text-[10px] px-2 py-0.5 rounded bg-zinc-100 text-zinc-600 border border-zinc-200 dark:bg-white/5 dark:text-zinc-300 dark:border-white/5 font-medium truncate max-w-[140px]">
                        #{cat.name}
                      </span>
                    )}
                    {prompt.model_used && (
                      <span className="text-[10px] px-2 py-0.5 rounded bg-zinc-100 text-zinc-500 border border-zinc-200 dark:bg-white/5 dark:text-zinc-400 dark:border-white/5 font-medium truncate max-w-[140px]">
                        {prompt.model_used}
                      </span>
                    )}
                    {prompt.visibility === 'public' && (
                      <span className="text-[10px] px-2 py-0.5 rounded bg-blue-500/10 text-blue-600 border border-blue-500/20 dark:text-blue-400 font-medium inline-flex items-center gap-1">
                        <Globe className="w-2.5 h-2.5" /> Public
                      </span>
                    )}
                  </div>

                  <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 line-clamp-2 mb-3 flex-1 leading-relaxed">
                    {prompt.prompt_text}
                  </p>

                  <div className="mt-auto pt-2.5 border-t border-zinc-100 dark:border-white/5 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-zinc-400 dark:text-zinc-500">
                      {new Date(prompt.created_at).toLocaleDateString()}
                    </span>

                    <div className="flex items-center gap-1">
                      <CardQuickCopyButton promptId={prompt.id} promptText={prompt.prompt_text} />
                      <span className="inline-flex items-center text-[11px] font-medium text-zinc-400 group-hover:text-zinc-700 dark:group-hover:text-zinc-200 transition-colors pl-1">
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </PromptDetailDialog>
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
