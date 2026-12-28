'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Plus, Image as ImageIcon, Loader2, Lock, Globe } from 'lucide-react'
import { toast } from 'sonner'
import { createPrompt } from '@/app/actions'
import { createClient } from '@/utils/supabase/client'
import { safeRandomUUID } from '@/utils/uuid'

export function NewPromptDialog({ 
  categories = [],
  triggerClassName,
  triggerText = "New Prompt"
}: { 
  categories?: { id: string, name: string }[],
  triggerClassName?: string,
  triggerText?: string
}) {
  const [open, setOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [fileNames, setFileNames] = useState<string[]>([])
  const [fileError, setFileError] = useState<string | null>(null)
  const [categoryId, setCategoryId] = useState<string>("")
  const [visibility, setVisibility] = useState<'private' | 'public'>('private')

  function handleOpenChange(newOpen: boolean) {
    if (!newOpen) {
      setFileNames([])
      setFileError(null)
      setCategoryId("")
      setVisibility('private')
    }
    setOpen(newOpen)
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setIsSubmitting(true)
    
    try {
      const formElement = e.currentTarget
      const formData = new FormData(formElement)
      const imageFiles = (formData.getAll('images') as File[]).filter(f => f && f.size > 0)
      
      let uploadedPaths: string[] = []
      if (imageFiles.length > 0) {
        const supabase = createClient()
        const { data: { session } } = await supabase.auth.getSession()
        const userId = session?.user?.id || (await supabase.auth.getUser()).data.user?.id
        if (!userId) throw new Error("You must be logged in to upload images.")

        uploadedPaths = await Promise.all(
          imageFiles.map(async (file) => {
            const fileExt = file.name.split('.').pop() || 'png'
            const fileName = `${safeRandomUUID()}.${fileExt}`
            const filePath = `${userId}/${fileName}`

            const { error: uploadError } = await supabase.storage
              .from('prompt-images')
              .upload(filePath, file, {
                contentType: file.type,
                cacheControl: '31536000',
              })

            if (uploadError) throw new Error(`Failed to upload ${file.name}: ${uploadError.message}`)
            return filePath
          })
        )
      }

      // Remove the large files from formData so we don't hit Vercel payload limits
      formData.delete('images')
      // Append the paths we just uploaded
      uploadedPaths.forEach(path => formData.append('image_paths', path))
      formData.set('visibility', visibility)

      const res = await createPrompt(formData)
      
      if (res?.error) {
        toast.error(res.error)
      } else {
        toast.success(visibility === 'public' ? "Prompt published to Explore!" : "Prompt saved to Vault!")
        setFileNames([])
        setFileError(null)
        setVisibility('private')
        setOpen(false)
        formElement.reset()
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "An unexpected error occurred.")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger className={triggerClassName || "inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground shadow hover:bg-primary/90 h-9 px-4 py-2 gap-2"}>
        <Plus className={triggerClassName ? "w-5 h-5" : "h-4 w-4"} />
        <span className={triggerClassName ? "" : "hidden sm:inline"}>{triggerText}</span>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto flex flex-col">
        <form onSubmit={handleSubmit} className="flex flex-col gap-0">
          <DialogHeader className="shrink-0">
            <DialogTitle>Add New Prompt</DialogTitle>
            <DialogDescription>
              Save a new prompt to your library. We&apos;ll automatically generate a title for you.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="prompt_text">Prompt Text <span className="text-red-500">*</span></Label>
              <Textarea
                id="prompt_text"
                name="prompt_text"
                placeholder="A futuristic city cyberpunk style, neon lights, 4k..."
                required
                className="min-h-[100px]"
              />
              <p className="text-[10px] text-zinc-500 mt-1">Prompt is required.</p>
            </div>
            
            <div className="grid gap-2">
              <Label>Demo Images (Optional)</Label>
              <div className="flex items-center justify-center w-full">
                <label htmlFor="dropzone-file" className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer bg-zinc-50 border-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 dark:bg-zinc-900/50 dark:border-zinc-800 relative overflow-hidden">
                  {fileNames.length > 0 ? (
                    <div className="flex flex-col items-center justify-center text-center p-4">
                      <ImageIcon className="w-8 h-8 mb-2 text-primary" />
                      <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate w-full px-4">{fileNames.length} image(s) selected</p>
                      <p className="text-xs text-zinc-500 mt-1">Click to change</p>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center pt-5 pb-6">
                      <ImageIcon className="w-8 h-8 mb-2 text-zinc-500" />
                      <p className="mb-2 text-sm text-zinc-500"><span className="font-semibold">Click to upload</span> or drag and drop</p>
                    </div>
                  )}
                  <input 
                    id="dropzone-file" 
                    name="images" 
                    type="file" 
                    accept="image/*" 
                    multiple
                    className="hidden" 
                    onChange={(e) => {
                      const files = Array.from(e.target.files || [])
                      if (files.length > 2) {
                        setFileError("You can only upload a maximum of 2 images.")
                        setFileNames([])
                        e.target.value = ''
                        return
                      }
                      
                      for (const file of files) {
                        if (file.size > 5 * 1024 * 1024) {
                          setFileError(`File ${file.name} exceeds the 5MB limit.`)
                          setFileNames([])
                          e.target.value = ''
                          return
                        }
                      }
                      
                      setFileError(null)
                      setFileNames(files.map(f => f.name))
                    }}
                  />
                </label>
              </div>
              <div className="flex justify-between items-start">
                <p className="text-[10px] text-zinc-500">Max 2 images per prompt. Max size is 5MB per image.</p>
                {fileError && <p className="text-[10px] text-red-500">{fileError}</p>}
              </div>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              <div className="grid gap-2">
                <Label htmlFor="model_used">Model (Optional)</Label>
                <Input id="model_used" name="model_used" placeholder="e.g. Midjourney v6" />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="category_id">Category (Optional)</Label>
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

            <div className="grid gap-2">
              <Label htmlFor="tags">Tags (Optional)</Label>
              <Input id="tags" name="tags" placeholder="cyberpunk, futuristic" />
            </div>

            {/* Visibility Selector */}
            <div className="grid gap-2 pt-1 border-t border-zinc-100 dark:border-white/5">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Visibility &amp; Explore</Label>
                <span className="text-[10px] text-zinc-400 font-mono">By default: Private</span>
              </div>
              <div className="grid grid-cols-2 gap-2 p-1 bg-zinc-100 dark:bg-white/5 rounded-xl border border-zinc-200 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => setVisibility('private')}
                  className={`flex items-center justify-center gap-1.5 sm:gap-2 py-2 px-2.5 sm:px-3 rounded-lg text-xs font-medium transition-all ${
                    visibility === 'private'
                      ? 'bg-white dark:bg-[#1a1b23] text-zinc-900 dark:text-white shadow-sm border border-zinc-200/50 dark:border-white/10'
                      : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-300'
                  }`}
                >
                  <Lock className={`w-3.5 h-3.5 shrink-0 ${visibility === 'private' ? 'text-amber-500' : ''}`} />
                  <span>Private</span>
                </button>
                <button
                  type="button"
                  onClick={() => setVisibility('public')}
                  className={`flex items-center justify-center gap-1.5 sm:gap-2 py-2 px-2.5 sm:px-3 rounded-lg text-xs font-medium transition-all ${
                    visibility === 'public'
                      ? 'bg-white dark:bg-[#1a1b23] text-blue-600 dark:text-blue-400 shadow-sm border border-blue-500/30 font-semibold'
                      : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-300'
                  }`}
                >
                  <Globe className={`w-3.5 h-3.5 shrink-0 ${visibility === 'public' ? 'text-blue-500' : ''}`} />
                  <span className="truncate">Public in Explore</span>
                </button>
              </div>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-snug flex items-start gap-1.5">
                {visibility === 'private' ? (
                  <>
                    <Lock className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                    <span>Private: Only you can view or use this prompt.</span>
                  </>
                ) : (
                  <>
                    <Globe className="w-3.5 h-3.5 text-blue-500 shrink-0 mt-0.5" />
                    <span>Public: Anyone in the community can view, copy, and save this prompt on the Explore page.</span>
                  </>
                )}
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Prompt
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
