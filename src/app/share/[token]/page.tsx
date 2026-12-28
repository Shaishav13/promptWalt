import { createClient } from '@/utils/supabase/server'
import { notFound } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { MoreHorizontal, Download } from 'lucide-react'
import Link from 'next/link'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

// We create a separate client component for the copy button for interactivity
import { PublicCopyButton } from '@/components/public-copy-button'

export default async function SharePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const supabase = await createClient()

  // 1. Find the share token
  const { data: shareData, error: shareError } = await supabase
    .from('shares')
    .select('*')
    .eq('share_token', token)
    .single()

  if (shareError || !shareData) {
    notFound()
  }

  const typedShare = shareData as { id: string; prompt_id: string; is_active?: boolean | null; view_count?: number | null }

  // If the owner has disabled or revoked this specific link
  if (typedShare.is_active === false) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-[#090a0f] flex flex-col items-center justify-center p-6 text-center font-sans">
        <div className="max-w-md w-full bg-white dark:bg-zinc-900 p-8 rounded-2xl border border-zinc-200 dark:border-white/10 shadow-2xl backdrop-blur-xl">
          <div className="w-16 h-16 rounded-2xl bg-amber-500/10 text-amber-500 dark:bg-amber-400/10 dark:text-amber-400 flex items-center justify-center mx-auto mb-4 border border-amber-500/20">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" /></svg>
          </div>
          <h2 className="text-xl font-bold text-zinc-900 dark:text-white mb-2">Share Link Revoked</h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-6 leading-relaxed">
            This prompt link has been deactivated by its owner to protect their content from unauthorized access.
          </p>
          <Link href="/">
            <Button className="rounded-full w-full">
              Explore PromptWalt
            </Button>
          </Link>
        </div>
      </div>
    )
  }

  // Increment view count safely
  try {
    const { error: rpcError } = await supabase.rpc('increment_share_view', { token })
    if (rpcError && shareData.id) {
      // Direct update fallback if RPC hasn't been run or encountered schema issue
      await supabase
        .from('shares')
        .update({
          view_count: (typedShare.view_count || 0) + 1,
          last_viewed_at: new Date().toISOString()
        })
        .eq('id', typedShare.id)
    }

    const { revalidatePath } = await import('next/cache')
    revalidatePath('/analytics')
  } catch (err) {
    console.error('Failed to increment view count:', err)
  }

  // 2. Fetch the prompt (bypassing RLS or relying on visibility = 'shared'/'public')
  const { data: prompt, error: promptError } = await supabase
    .from('prompts')
    .select('*')
    .eq('id', shareData.prompt_id)
    .single()

  if (promptError || !prompt) {
    notFound()
  }

  // Fetch public URLs for images if allowed
  const includeImages = !token.endsWith('-noimg')
  const signedUrls: string[] = []
  if (includeImages && prompt.demo_image_urls && prompt.demo_image_urls.length > 0) {
    for (const url of prompt.demo_image_urls) {
      const { data } = supabase.storage.from('prompt-images').getPublicUrl(url)
      if (data?.publicUrl) signedUrls.push(data.publicUrl)
    }
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex flex-col items-center py-6 sm:py-12 px-3 sm:px-4">
      <div className="w-full max-w-4xl bg-white dark:bg-zinc-900 rounded-xl shadow-2xl overflow-hidden border border-zinc-200 dark:border-zinc-800">

        {/* Header */}
        <div className="p-4 sm:p-6 border-b border-zinc-100 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold break-words">{prompt.title || 'Untitled Prompt'}</h1>
            <div className="mt-1 sm:mt-2 text-xs sm:text-sm text-zinc-500">
              Shared via <Link href="/" className="font-semibold text-primary">PromptWalt</Link>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
            {prompt.model_used && (
              <span className="px-2.5 sm:px-3 py-1 bg-zinc-100 dark:bg-zinc-800 rounded-md text-xs sm:text-sm font-medium">
                {prompt.model_used}
              </span>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger className="inline-flex items-center justify-center rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 h-9 w-9 shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring">
                <MoreHorizontal className="h-5 w-5" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <form action={async () => {
                  'use server'
                  const { cloneSharedPrompt } = await import('@/app/actions')
                  await cloneSharedPrompt(token)
                }}>
                  <DropdownMenuItem className="p-0 overflow-hidden">
                    <button type="submit" className="w-full flex items-center px-1.5 py-1 cursor-pointer">
                      <Download className="mr-2 h-4 w-4" />
                      Save to Library
                    </button>
                  </DropdownMenuItem>
                </form>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        <div className="flex flex-col md:flex-row h-auto md:h-[650px]">
          {/* Images */}
          <div className="w-full md:w-1/2 bg-zinc-100 dark:bg-zinc-950 relative border-r border-zinc-100 dark:border-zinc-800 md:overflow-y-auto">
            {signedUrls.length > 0 ? (
              <div className="flex flex-col">
                {signedUrls.map((url, i) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={i} src={url} alt={`${prompt.title} ${i + 1}`} className="w-full h-auto object-cover" />
                ))}
              </div>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-8 text-zinc-400 text-sm">
                {!includeImages && prompt.demo_image_urls?.length > 0
                  ? 'Demo image not shared'
                  : 'No demo images attached to this prompt'}
              </div>
            )}
          </div>

          {/* Details */}
          <div className="w-full md:w-1/2 flex flex-col bg-white dark:bg-zinc-900 md:overflow-y-auto">
            <div className="p-6 space-y-6">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-sm font-semibold">Prompt</h4>
                  <PublicCopyButton text={prompt.prompt_text} />
                </div>
                <div className="relative group/copy">
                  <div className="p-5 bg-zinc-50 dark:bg-zinc-950 rounded-xl text-sm leading-relaxed border border-zinc-100 dark:border-zinc-800 whitespace-pre-wrap font-mono">
                    {prompt.prompt_text}
                  </div>
                </div>
              </div>

              {prompt.tags && prompt.tags.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold mb-2">Tags</h4>
                  <div className="flex flex-wrap gap-2">
                    {prompt.tags.map((tag: string) => (
                      <span key={tag} className="px-2 py-1 bg-primary/10 text-primary rounded-full text-xs font-medium">
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
