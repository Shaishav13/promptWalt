'use client'

import { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Copy, Check, MoreVertical, Edit, Trash, Loader2, Share, History, Lock, Globe } from 'lucide-react'
import { toast } from 'sonner'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { updatePrompt, deletePrompt, createShareLink, getPromptVersions, logPromptUsage, togglePromptVisibility } from '@/app/actions'

interface PromptDetailDialogProps {
  children: React.ReactNode
  prompt: {
    id: string
    title: string
    prompt_text: string
    model_used?: string
    tags?: string[]
    signedUrls?: string[]
    created_at: string
    category_id?: string | null
    usage_count?: number
    last_used_at?: string
    visibility?: 'private' | 'shared' | 'public'
  }
  categories?: { id: string, name: string }[]
}

interface PromptVersion {
  id: string
  prompt_text: string
  created_at: string
}

function getRelativeTime(dateString: string) {
  const diff = Date.now() - new Date(dateString).getTime()
  const days = Math.floor(diff / (1000 * 60 * 60 * 24))
  const hours = Math.floor(diff / (1000 * 60 * 60))
  const minutes = Math.floor(diff / (1000 * 60))
  
  if (days > 0) return `${days} day${days > 1 ? 's' : ''} ago`
  if (hours > 0) return `${hours} hour${hours > 1 ? 's' : ''} ago`
  if (minutes > 0) return `${minutes} min${minutes > 1 ? 's' : ''} ago`
  return 'just now'
}

export function PromptDetailDialog({ children, prompt, categories = [] }: PromptDetailDialogProps) {
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSharing, setIsSharing] = useState(false)
  const [shareDialogOpen, setShareDialogOpen] = useState(false)
  const [categoryId, setCategoryId] = useState<string>(prompt.category_id || "")
  const [versions, setVersions] = useState<PromptVersion[]>([])
  const [currentImageIndex, setCurrentImageIndex] = useState(0)
  const [visibility, setVisibility] = useState<string>(prompt.visibility || 'private')
  const [prevPromptVisibility, setPrevPromptVisibility] = useState(prompt.visibility)
  const [isTogglingVisibility, setIsTogglingVisibility] = useState(false)
  const [editVisibility, setEditVisibility] = useState<'private' | 'public'>((prompt.visibility === 'public') ? 'public' : 'private')
  
  // Analytics State
  const [usageCount, setUsageCount] = useState(prompt.usage_count || 0)
  const [lastUsed, setLastUsed] = useState(prompt.last_used_at || null)

  if (prompt.visibility !== prevPromptVisibility) {
    setPrevPromptVisibility(prompt.visibility)
    if (prompt.visibility) {
      setVisibility(prompt.visibility)
      setEditVisibility(prompt.visibility === 'public' ? 'public' : 'private')
    }
  }

  useEffect(() => {
    if (open && !isEditing) {
      getPromptVersions(prompt.id).then(res => {
        if (res.versions) {
          setVersions(res.versions)
        }
      })
    }
  }, [open, isEditing, prompt.id])

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) {
      setCurrentImageIndex(0)
    }
    setOpen(nextOpen)
  }

  const handleCopy = () => {
    navigator.clipboard.writeText(prompt.prompt_text)
    setCopied(true)
    toast.success("Prompt copied to clipboard!")
    
    // Log usage and update state optimistically
    setUsageCount(prev => prev + 1)
    setLastUsed(new Date().toISOString())
    logPromptUsage(prompt.id)
    
    setTimeout(() => setCopied(false), 2000)
  }

  async function handleToggleVisibility() {
    setIsTogglingVisibility(true)
    const target = visibility === 'public' ? 'private' : 'public'
    const res = await togglePromptVisibility(prompt.id, target)
    setIsTogglingVisibility(false)
    if (res?.error) {
      toast.error(res.error)
    } else {
      setVisibility(target)
      setEditVisibility(target)
      toast.success(target === 'public' ? "Published to Explore community!" : "Made private (removed from Explore)")
    }
  }

  async function handleDelete() {
    if (!confirm("Are you sure you want to delete this prompt?")) return
    const res = await deletePrompt(prompt.id)
    if (res?.error) {
      toast.error(res.error)
    } else {
      toast.success("Prompt deleted")
      setOpen(false)
    }
  }

  async function handleUpdate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setIsSubmitting(true)
    
    try {
      const formData = new FormData(e.currentTarget)
      formData.set('visibility', editVisibility)
      const res = await updatePrompt(prompt.id, formData)

      if (res?.error) {
        toast.error(res.error)
      } else {
        setVisibility(editVisibility)
        toast.success("Prompt updated!")
        setIsEditing(false)
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "An unexpected error occurred.")
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleShare(includeImages: boolean = true) {
    setIsSharing(true)
    const res = await createShareLink(prompt.id, includeImages)
    setIsSharing(false)
    setShareDialogOpen(false)
    if (res?.error) {
      toast.error(res.error)
    } else if (res?.token) {
      const link = `${window.location.origin}/share/${res.token}`
      navigator.clipboard.writeText(link)
      toast.success("Public link copied to clipboard!")
    }
  }

  function handleShareClick() {
    if (prompt.signedUrls && prompt.signedUrls.length > 0) {
      setShareDialogOpen(true)
    } else {
      handleShare(false)
    }
  }

  return (
    <>
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger nativeButton={false} render={<div className="cursor-pointer h-full block w-full text-left" />}>
        {children}
      </DialogTrigger>
      <DialogContent closeButtonClassName="md:hidden" className="sm:max-w-[900px] w-[95vw] p-0 md:overflow-hidden overflow-y-auto max-h-[90vh] bg-white dark:bg-zinc-950 border-0 shadow-2xl flex flex-col">
        <div className={`flex flex-col ${prompt.signedUrls && prompt.signedUrls.length > 0 ? 'md:flex-row' : ''} md:h-[650px]`}>
          {/* Image Section */}
          {prompt.signedUrls && prompt.signedUrls.length > 0 && (
            <div className="w-full md:w-1/2 bg-zinc-100 dark:bg-zinc-900 relative min-h-[250px] md:min-h-0 flex items-center justify-center overflow-hidden group">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img 
                src={prompt.signedUrls[currentImageIndex]} 
                alt={`${prompt.title || 'Prompt image'} ${currentImageIndex+1}`} 
                className="w-full h-full object-cover" 
              />
              
              {prompt.signedUrls.length > 1 && (
                <>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="absolute left-3 top-1/2 -translate-y-1/2 bg-black/40 hover:bg-black/60 text-white rounded-full h-8 w-8 backdrop-blur-sm transition-opacity border border-white/10"
                    onClick={(e) => { e.stopPropagation(); setCurrentImageIndex((prev) => (prev > 0 ? prev - 1 : prompt.signedUrls!.length - 1)) }}
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>
                  </Button>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="absolute right-3 top-1/2 -translate-y-1/2 bg-black/40 hover:bg-black/60 text-white rounded-full h-8 w-8 backdrop-blur-sm transition-opacity border border-white/10"
                    onClick={(e) => { e.stopPropagation(); setCurrentImageIndex((prev) => (prev < prompt.signedUrls!.length - 1 ? prev + 1 : 0)) }}
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6"/></svg>
                  </Button>
                  
                  <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-1.5 bg-black/40 px-2.5 py-1.5 rounded-full backdrop-blur-sm border border-white/10">
                    {prompt.signedUrls.map((_, i) => (
                      <div 
                        key={i} 
                        className={`w-1.5 h-1.5 rounded-full transition-all ${i === currentImageIndex ? 'bg-white w-3' : 'bg-white/50'}`} 
                      />
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
          
          {/* Details Section */}
          <div className={`w-full min-w-0 ${prompt.signedUrls && prompt.signedUrls.length > 0 ? 'md:w-1/2 md:border-l border-t md:border-t-0' : 'md:w-full'} flex flex-col h-full border-zinc-200 dark:border-zinc-800`}>
            <DialogHeader className="p-4 sm:p-6 border-b border-zinc-100 dark:border-zinc-800 flex-shrink-0">
              <div className="flex justify-between items-start gap-4">
                <div>
                  <DialogTitle className="text-xl text-left">{prompt.title || 'Untitled Prompt'}</DialogTitle>
                  <DialogDescription className="mt-1 text-left flex flex-wrap items-center gap-2">
                    {prompt.model_used && <span className="inline-block px-2 py-0.5 bg-zinc-100 dark:bg-zinc-800 rounded-md text-xs font-medium text-zinc-700 dark:text-zinc-300">{prompt.model_used}</span>}
                    <span className="text-xs text-zinc-500">{new Date(prompt.created_at).toLocaleDateString()}</span>
                    {visibility === 'public' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                        <Globe className="w-3 h-3" /> Public in Explore
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-zinc-100 text-zinc-600 dark:bg-white/5 dark:text-zinc-400 border border-zinc-200 dark:border-white/10">
                        <Lock className="w-3 h-3 text-amber-500" /> Private
                      </span>
                    )}
                  </DialogDescription>
                </div>
                {!isEditing && (
                  <DropdownMenu>
                    <DropdownMenuTrigger className="inline-flex items-center justify-center rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 h-9 w-9 shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring">
                      <MoreVertical className="h-4 w-4" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={handleToggleVisibility} disabled={isTogglingVisibility}>
                        {isTogglingVisibility ? (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : visibility === 'public' ? (
                          <Lock className="mr-2 h-4 w-4 text-amber-500" />
                        ) : (
                          <Globe className="mr-2 h-4 w-4 text-blue-500" />
                        )}
                        {visibility === 'public' ? 'Make Private' : 'Publish to Explore'}
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={handleShareClick} disabled={isSharing}>
                        {isSharing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Share className="mr-2 h-4 w-4" />}
                        Share Link
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setIsEditing(true)}>
                        <Edit className="mr-2 h-4 w-4" />
                        Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem className="text-red-600" onClick={handleDelete}>
                        <Trash className="mr-2 h-4 w-4" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </div>
            </DialogHeader>
            
            {isEditing ? (
              <form id={`edit-form-${prompt.id}`} onSubmit={handleUpdate} className="flex-1 flex flex-col min-h-0">
                <div className="flex-1 p-4 sm:p-6 overflow-y-auto">
                  <div className="space-y-4">
                    <div>
                      <label className="text-sm font-semibold mb-2 block">Prompt Text</label>
                      <Textarea 
                        name="prompt_text" 
                        defaultValue={prompt.prompt_text} 
                        required 
                        className="min-h-[150px]"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                      <div>
                        <label className="text-sm font-semibold mb-2 block">Model Used (Optional)</label>
                        <Input name="model_used" defaultValue={prompt.model_used} />
                      </div>
                      <div>
                        <label className="text-sm font-semibold mb-2 block">Category</label>
                        <Select name="category_id" value={categoryId} onValueChange={(val) => setCategoryId(val || "")}>
                          <SelectTrigger className="w-full h-9">
                            <SelectValue placeholder="No Category">
                              {categories.find(c => c.id === categoryId)?.name || "No Category"}
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="">No Category</SelectItem>
                            {categories.map(c => (
                              <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div>
                      <label className="text-sm font-semibold mb-2 block">Tags (Optional)</label>
                      <Input name="tags" defaultValue={prompt.tags?.join(', ')} placeholder="Comma separated" />
                    </div>

                    <div className="pt-2 border-t border-zinc-100 dark:border-white/5">
                      <label className="text-sm font-semibold mb-2 block">Visibility & Explore</label>
                      <div className="grid grid-cols-2 gap-2 p-1 bg-zinc-100 dark:bg-white/5 rounded-xl border border-zinc-200 dark:border-white/10">
                        <button
                          type="button"
                          onClick={() => setEditVisibility('private')}
                          className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-medium transition-all ${
                            editVisibility === 'private'
                              ? 'bg-white dark:bg-[#1a1b23] text-zinc-900 dark:text-white shadow-sm border border-zinc-200/50 dark:border-white/10'
                              : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-300'
                          }`}
                        >
                          <Lock className={`w-3.5 h-3.5 ${editVisibility === 'private' ? 'text-amber-500' : ''}`} />
                          <span>Private</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditVisibility('public')}
                          className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-medium transition-all ${
                            editVisibility === 'public'
                              ? 'bg-white dark:bg-[#1a1b23] text-blue-600 dark:text-blue-400 shadow-sm border border-blue-500/30 font-semibold'
                              : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-300'
                          }`}
                        >
                          <Globe className={`w-3.5 h-3.5 ${editVisibility === 'public' ? 'text-blue-500' : ''}`} />
                          <span>Public in Explore</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </form>
            ) : (
                <div className="flex-1 p-6 overflow-y-auto">
                  <div className="space-y-6">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="text-sm font-semibold">Prompt</h4>
                        <Button 
                          onClick={handleCopy}
                          size="sm" 
                          variant="ghost" 
                          className="h-8 gap-1.5 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
                        >
                          {copied ? <Check className="h-3.5 w-3.5 text-green-600" /> : <Copy className="h-3.5 w-3.5" />}
                          <span className="text-xs">Copy</span>
                        </Button>
                      </div>
                      
                      <div className="flex items-center gap-4 mb-4">
                        <div className="flex items-center gap-1.5 px-2 py-1 bg-zinc-100 dark:bg-zinc-800/50 rounded-md text-xs font-medium text-zinc-600 dark:text-zinc-400">
                          Used {usageCount} time{usageCount !== 1 ? 's' : ''}
                        </div>
                        {lastUsed && (
                          <div className="text-xs text-zinc-500">
                            Last used {getRelativeTime(lastUsed)}
                          </div>
                        )}
                      </div>

                      <div className="relative group/copy">
                        <div className="p-4 bg-zinc-50 dark:bg-zinc-900/50 rounded-lg text-sm leading-relaxed border border-zinc-100 dark:border-zinc-800 whitespace-pre-wrap">
                          {prompt.prompt_text}
                        </div>
                      </div>
                    </div>

                    {prompt.tags && prompt.tags.length > 0 && (
                      <div>
                        <h4 className="text-sm font-semibold mb-2">Tags</h4>
                        <div className="flex flex-wrap gap-2">
                          {prompt.tags.map((tag) => (
                            <span key={tag} className="px-2 py-1 bg-primary/10 text-primary rounded-full text-xs font-medium">
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    
                    {versions.length > 0 && (
                      <div className="pt-4 mt-6 border-t border-zinc-100 dark:border-zinc-800">
                        <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
                          <History className="h-4 w-4" /> Version History
                        </h4>
                        <div className="space-y-4">
                          {versions.map((version) => (
                            <div key={version.id} className="p-3 bg-zinc-50 dark:bg-zinc-900/30 rounded-md border border-zinc-100 dark:border-zinc-800">
                              <div className="flex items-center justify-between mb-2">
                                <span className="text-xs text-zinc-500">{new Date(version.created_at).toLocaleString()}</span>
                                <Button 
                                  variant="ghost" 
                                  size="sm" 
                                  className="h-6 px-2 text-[10px]"
                                  onClick={() => {
                                    navigator.clipboard.writeText(version.prompt_text)
                                    toast.success("Previous version copied!")
                                  }}
                                >
                                  Copy
                                </Button>
                              </div>
                              <div className="text-xs text-zinc-600 dark:text-zinc-400 whitespace-pre-wrap line-clamp-3">
                                {version.prompt_text}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
            )}
            
            <div className="p-4 border-t border-zinc-100 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/20 flex justify-end gap-2 shrink-0">
              {isEditing ? (
                <>
                  <Button variant="outline" onClick={() => setIsEditing(false)}>Cancel</Button>
                  <Button type="submit" form={`edit-form-${prompt.id}`} disabled={isSubmitting}>
                    {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Save Changes
                  </Button>
                </>
              ) : (
                <>
                  <div className="flex-1"></div>
                  <Button variant="outline" onClick={() => setOpen(false)}>Close</Button>
                </>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
    
    {/* Secondary Dialog for Share Options */}
    <Dialog open={shareDialogOpen} onOpenChange={setShareDialogOpen}>
      <DialogContent className="w-[92vw] max-w-md bg-white dark:bg-zinc-950 p-4 sm:p-6 rounded-2xl overflow-hidden">
        <DialogHeader className="mb-4">
          <DialogTitle className="text-lg sm:text-xl text-center">Share Prompt</DialogTitle>
          <DialogDescription className="text-center pt-1 sm:pt-2 text-xs sm:text-sm">
            This prompt contains a demo image. Would you like to include it in the public share link?
          </DialogDescription>
        </DialogHeader>
        
        <div className="flex flex-col gap-3">
          <Button 
            className="w-full h-auto min-h-12 justify-start px-3.5 sm:px-4 py-2.5 sm:py-3 gap-3 shadow-sm border border-zinc-200 dark:border-zinc-800 whitespace-normal text-left" 
            variant="outline" 
            onClick={() => handleShare(true)}
            disabled={isSharing}
          >
            {isSharing ? <Loader2 className="h-4 w-4 shrink-0 animate-spin" /> : <Share className="h-4 w-4 shrink-0" />}
            <div className="flex flex-col items-start text-left min-w-0 flex-1">
              <span className="font-semibold text-xs sm:text-sm leading-tight">Share with image</span>
              <span className="text-[10px] sm:text-xs text-zinc-500 font-normal leading-snug">Viewers will see your prompt and the demo image</span>
            </div>
          </Button>
          
          <Button 
            className="w-full h-auto min-h-12 justify-start px-3.5 sm:px-4 py-2.5 sm:py-3 gap-3 shadow-sm border border-zinc-200 dark:border-zinc-800 whitespace-normal text-left" 
            variant="outline" 
            onClick={() => handleShare(false)}
            disabled={isSharing}
          >
            {isSharing ? <Loader2 className="h-4 w-4 shrink-0 animate-spin" /> : <Share className="h-4 w-4 shrink-0" />}
            <div className="flex flex-col items-start text-left min-w-0 flex-1">
              <span className="font-semibold text-xs sm:text-sm leading-tight">Share text only</span>
              <span className="text-[10px] sm:text-xs text-zinc-500 font-normal leading-snug">Viewers will only see the text of your prompt</span>
            </div>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
    </>
  )
}
