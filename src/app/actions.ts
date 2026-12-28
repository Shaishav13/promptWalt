'use server'

import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'

export async function logout() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/')
}

export async function createPrompt(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const promptText = formData.get('prompt_text') as string
  const modelUsed = formData.get('model_used') as string
  const tagsString = formData.get('tags') as string
  const categoryId = formData.get('category_id') as string || null
  const imagePaths = formData.getAll('image_paths') as string[]
  const visibility = (formData.get('visibility') as string) === 'public' ? 'public' : 'private'

  function generateTitle(text: string) {
    const segments = text.split(/[,.|\n]+/)
    let mainConcept = segments[0]?.trim() || "Untitled Prompt"
    
    if (mainConcept.length < 5 && segments.length > 1) {
      mainConcept += ` ${segments[1].trim()}`
    }

    mainConcept = mainConcept.charAt(0).toUpperCase() + mainConcept.slice(1)

    if (mainConcept.length > 45) {
      const truncated = mainConcept.substring(0, 45)
      const lastSpace = truncated.lastIndexOf(' ')
      if (lastSpace > 20) {
        mainConcept = truncated.substring(0, lastSpace) + '...'
      } else {
        mainConcept = truncated + '...'
      }
    }
    return mainConcept
  }

  const title = generateTitle(promptText)

  const demo_image_urls = imagePaths

  const tags = tagsString ? tagsString.split(',').map(t => t.trim()).filter(Boolean) : []

  const authorName = user.user_metadata?.display_name || user.user_metadata?.full_name || user.email?.split('@')[0] || 'Community Creator'
  const authorAvatar = user.user_metadata?.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.email || user.id}`

  let { error: insertError } = await supabase.from('prompts').insert({
    user_id: user.id,
    prompt_text: promptText,
    title,
    model_used: modelUsed,
    category_id: categoryId,
    tags,
    demo_image_urls,
    visibility,
    author_name: authorName,
    author_avatar: authorAvatar
  })

  if (insertError && (insertError.message?.includes('author_name') || insertError.message?.includes('column'))) {
    const fallback = await supabase.from('prompts').insert({
      user_id: user.id,
      prompt_text: promptText,
      title,
      model_used: modelUsed,
      category_id: categoryId,
      tags,
      demo_image_urls,
      visibility
    })
    insertError = fallback.error
  }

  if (insertError) {
    return { error: insertError.message }
  }

  const { revalidatePath } = await import('next/cache')
  revalidatePath('/')
  if (visibility === 'public') {
    revalidatePath('/explore')
  }
  
  return { success: true }
}

export async function updatePrompt(id: string, formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const promptText = formData.get('prompt_text') as string
  const modelUsed = formData.get('model_used') as string
  const tagsString = formData.get('tags') as string
  const categoryId = formData.get('category_id') as string || null
  const visibilityInput = formData.get('visibility') as string

  const tags = tagsString ? tagsString.split(',').map(t => t.trim()).filter(Boolean) : []

  // 1. Fetch current prompt to check if text or visibility changed
  const { data: currentPrompt } = await supabase
    .from('prompts')
    .select('prompt_text, visibility')
    .eq('id', id)
    .eq('user_id', user.id)
    .single()

  const authorName = user.user_metadata?.display_name || user.user_metadata?.full_name || user.email?.split('@')[0] || 'Community Creator'
  const authorAvatar = user.user_metadata?.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.email || user.id}`

  const updatePayload: Record<string, unknown> = {
    prompt_text: promptText,
    model_used: modelUsed,
    category_id: categoryId,
    tags,
  }

  if (visibilityInput === 'public' || visibilityInput === 'private') {
    updatePayload.visibility = visibilityInput
    if (visibilityInput === 'public') {
      updatePayload.author_name = authorName
      updatePayload.author_avatar = authorAvatar
    }
  }

  // Run version snapshot & prompt update in parallel when prompt text changed
  const updatePromise = supabase.from('prompts').update(updatePayload).eq('id', id).eq('user_id', user.id)
  const versionPromise = currentPrompt && currentPrompt.prompt_text !== promptText
    ? supabase.from('prompt_versions').insert({
        prompt_id: id,
        prompt_text: currentPrompt.prompt_text
      })
    : Promise.resolve({ error: null })

  const [{ error: initialUpdateError }] = await Promise.all([updatePromise, versionPromise])
  let updateError = initialUpdateError

  if (updateError && (updateError.message?.includes('author_name') || updateError.message?.includes('column'))) {
    delete updatePayload.author_name
    delete updatePayload.author_avatar
    const fallback = await supabase.from('prompts').update(updatePayload).eq('id', id).eq('user_id', user.id)
    updateError = fallback.error
  }

  if (updateError) {
    return { error: updateError.message }
  }

  const { revalidatePath } = await import('next/cache')
  revalidatePath('/')
  if (visibilityInput === 'public' || currentPrompt?.visibility === 'public') {
    revalidatePath('/explore')
  }
  return { success: true }
}

export async function togglePromptVisibility(promptId: string, targetVisibility?: 'private' | 'public') {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { data: prompt, error: fetchError } = await supabase
    .from('prompts')
    .select('id, visibility, user_id')
    .eq('id', promptId)
    .eq('user_id', user.id)
    .single()

  if (fetchError || !prompt) return { error: 'Prompt not found or unauthorized' }

  const newVisibility = targetVisibility || (prompt.visibility === 'public' ? 'private' : 'public')
  const authorName = user.user_metadata?.display_name || user.user_metadata?.full_name || user.email?.split('@')[0] || 'Community Creator'
  const authorAvatar = user.user_metadata?.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.email || user.id}`

  const updateData: Record<string, unknown> = { visibility: newVisibility }
  if (newVisibility === 'public') {
    updateData.author_name = authorName
    updateData.author_avatar = authorAvatar
  }

  let { error: updateError } = await supabase
    .from('prompts')
    .update(updateData)
    .eq('id', promptId)
    .eq('user_id', user.id)

  if (updateError && (updateError.message?.includes('author_name') || updateError.message?.includes('column'))) {
    delete updateData.author_name
    delete updateData.author_avatar
    const fallback = await supabase.from('prompts').update(updateData).eq('id', promptId).eq('user_id', user.id)
    updateError = fallback.error
  }

  if (updateError) return { error: updateError.message }

  const { revalidatePath } = await import('next/cache')
  revalidatePath('/')
  revalidatePath('/explore')
  revalidatePath('/analytics')
  return { success: true, visibility: newVisibility }
}

export async function clonePublicPrompt(promptId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return { error: 'unauthenticated', redirect: '/login?returnUrl=/explore' }
  }

  const { data: originalPrompt, error: fetchError } = await supabase
    .from('prompts')
    .select('*')
    .eq('id', promptId)
    .eq('visibility', 'public')
    .single()

  if (fetchError || !originalPrompt) {
    return { error: 'Public prompt not found or no longer available' }
  }

  const { error: insertError } = await supabase.from('prompts').insert({
    user_id: user.id,
    prompt_text: originalPrompt.prompt_text,
    title: originalPrompt.title ? `Copy of ${originalPrompt.title}` : 'Untitled Prompt',
    model_used: originalPrompt.model_used,
    tags: originalPrompt.tags,
    demo_image_urls: originalPrompt.demo_image_urls,
    visibility: 'private',
    is_favorite: false
  })

  if (insertError) return { error: insertError.message }

  // Increment usage count safely
  try {
    const currentUsage = originalPrompt.usage_count || 0
    await supabase.from('prompts').update({ usage_count: currentUsage + 1 }).eq('id', promptId)
  } catch {}

  const { revalidatePath } = await import('next/cache')
  revalidatePath('/')
  revalidatePath('/explore')

  return { success: true }
}

export async function deletePrompt(id: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { error } = await supabase.from('prompts').delete().eq('id', id).eq('user_id', user.id)
  if (error) return { error: error.message }

  const { revalidatePath } = await import('next/cache')
  revalidatePath('/')
  return { success: true }
}

export async function createCategory(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const name = formData.get('name') as string
  const color = formData.get('color') as string || '#3b82f6'

  const { error } = await supabase.from('categories').insert({
    user_id: user.id,
    name,
    color
  })

  if (error) return { error: error.message }

  const { revalidatePath } = await import('next/cache')
  revalidatePath('/')
  return { success: true }
}

export async function createShareLink(promptId: string, includeImages: boolean = true, forceNew: boolean = false) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  // Check if an active token with the requested preference already exists
  if (!forceNew) {
    const { data: existingShares } = await supabase
      .from('shares')
      .select('id, share_token, is_active')
      .eq('prompt_id', promptId)
      .eq('shared_by', user.id)

    if (existingShares && existingShares.length > 0) {
      // Find matching share that isn't explicitly inactive
      const activeShares = existingShares.filter((s: { is_active?: boolean | null; share_token: string }) => s.is_active !== false)
      const match = activeShares.find((s: { share_token: string }) => includeImages ? !s.share_token.endsWith('-noimg') : s.share_token.endsWith('-noimg'))
      if (match) {
        return { token: match.share_token }
      }
    }
  }

  // If forceNew is requested, deactivate prior active shares for this prompt
  if (forceNew) {
    try {
      await supabase
        .from('shares')
        .update({ is_active: false })
        .eq('prompt_id', promptId)
        .eq('shared_by', user.id)
    } catch {}
  }

  // Create new share token
  const token = crypto.randomUUID() + (includeImages ? '' : '-noimg')
  
  // Try inserting with is_active: true and view_count: 0
  let insertError = null
  const { error: err1 } = await supabase.from('shares').insert({
    prompt_id: promptId,
    shared_by: user.id,
    share_token: token,
    is_active: true,
    view_count: 0
  })

  if (err1) {
    // Fallback if is_active or view_count column isn't created yet in DB
    const { error: err2 } = await supabase.from('shares').insert({
      prompt_id: promptId,
      shared_by: user.id,
      share_token: token
    })
    insertError = err2
  }

  if (insertError) return { error: insertError.message }

  // Update prompt visibility if it was private
  await supabase.from('prompts').update({ visibility: 'shared' }).eq('id', promptId).eq('visibility', 'private')

  const { revalidatePath } = await import('next/cache')
  revalidatePath('/analytics')
  revalidatePath('/')

  return { token }
}

export async function disableShareLink(shareId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  // 1. Fetch the share to get prompt_id
  const { data: share, error: fetchError } = await supabase
    .from('shares')
    .select('id, prompt_id, share_token')
    .eq('id', shareId)
    .eq('shared_by', user.id)
    .single()

  if (fetchError || !share) return { error: 'Share link not found or unauthorized' }

  // 2. Mark is_active = false so the token is immediately revoked
  const { error: updateError } = await supabase
    .from('shares')
    .update({ is_active: false })
    .eq('id', share.id)
    .eq('shared_by', user.id)

  if (updateError) {
    // If is_active column does not exist in DB yet, delete the share row directly to guarantee access is revoked
    await supabase.from('shares').delete().eq('id', share.id).eq('shared_by', user.id)
  }

  // 3. Check if any other active shares remain for this prompt
  const { data: otherShares } = await supabase
    .from('shares')
    .select('id, is_active')
    .eq('prompt_id', share.prompt_id)
    .neq('id', share.id)

  const hasRemainingActive = otherShares && otherShares.some((s: { is_active?: boolean | null }) => s.is_active !== false)
  if (!hasRemainingActive) {
    await supabase.from('prompts').update({ visibility: 'private' }).eq('id', share.prompt_id).eq('user_id', user.id)
  }

  const { revalidatePath } = await import('next/cache')
  revalidatePath('/analytics')
  revalidatePath('/')
  return { success: true }
}

export async function updateProfile(formData: FormData) {
  const supabase = await createClient()
  const name = formData.get('name') as string
  const email = formData.get('email') as string
  const avatarUrl = formData.get('avatar_url') as string
  if (!name || !email) return { error: 'Name and email are required' }

  const updateData: Record<string, string> = { display_name: name }
  if (avatarUrl) {
    updateData.avatar_url = avatarUrl
  }

  const { error } = await supabase.auth.updateUser({
    email: email,
    data: updateData
  })

  if (error) return { error: error.message }
  return { success: true }
}

export async function updatePassword(formData: FormData) {
  const supabase = await createClient()
  const password = formData.get('password') as string
  if (!password || password.length < 6) return { error: 'Password must be at least 6 characters' }

  const { error } = await supabase.auth.updateUser({
    password: password
  })

  if (error) return { error: error.message }
  return { success: true }
}

export async function toggleFavorite(id: string, isFavorite: boolean) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { error } = await supabase.from('prompts').update({
    is_favorite: isFavorite
  }).eq('id', id).eq('user_id', user.id)

  if (error) return { error: error.message }

  const { revalidatePath } = await import('next/cache')
  revalidatePath('/')
  return { success: true }
}

export async function cloneSharedPrompt(token: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    redirect('/login')
  }

  const { data: shareData, error: shareError } = await supabase
    .from('shares')
    .select('prompt_id')
    .eq('share_token', token)
    .single()

  if (shareError || !shareData) return { error: 'Share link not found' }

  const { data: originalPrompt, error: promptError } = await supabase
    .from('prompts')
    .select('*')
    .eq('id', shareData.prompt_id)
    .single()

  if (promptError || !originalPrompt) return { error: 'Original prompt not found' }

  const { error: insertError } = await supabase.from('prompts').insert({
    user_id: user.id,
    prompt_text: originalPrompt.prompt_text,
    title: `Copy of ${originalPrompt.title || 'Untitled'}`,
    model_used: originalPrompt.model_used,
    tags: originalPrompt.tags,
    demo_image_urls: originalPrompt.demo_image_urls,
    visibility: 'private'
  })

  if (insertError) return { error: insertError.message }

  redirect('/')
}

export async function bulkInsertPrompts(prompts: { prompt_text: string, title: string, model_used?: string }[]) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const formattedPrompts = prompts.map(p => ({
    user_id: user.id,
    prompt_text: p.prompt_text,
    title: p.title || 'Imported Prompt',
    model_used: p.model_used || 'ChatGPT',
    visibility: 'private',
    tags: ['Imported']
  }))

  const { error } = await supabase.from('prompts').insert(formattedPrompts)
  
  if (error) return { error: error.message }

  const { revalidatePath } = await import('next/cache')
  revalidatePath('/')
  return { success: true }
}

export async function getPromptVersions(promptId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { data, error } = await supabase
    .from('prompt_versions')
    .select('id, prompt_text, created_at')
    .eq('prompt_id', promptId)
    .order('created_at', { ascending: false })

  if (error) return { error: error.message }
  return { versions: data }
}

export async function logPromptUsage(id: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { data: prompt } = await supabase.from('prompts').select('usage_count').eq('id', id).eq('user_id', user.id).single()
  if (!prompt) return { error: 'Not found' }

  const newCount = (prompt.usage_count || 0) + 1
  const { error } = await supabase.from('prompts').update({
    usage_count: newCount,
    last_used_at: new Date().toISOString()
  }).eq('id', id).eq('user_id', user.id)

  if (error) return { error: error.message }
  return { success: true, usage_count: newCount }
}

export async function deleteAccount(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const password = formData.get('password') as string
  if (!password) return { error: 'Password is required' }

  // Verify password by attempting to sign in
  const { error: signInError } = await supabase.auth.signInWithPassword({
    email: user.email!,
    password
  })

  if (signInError) {
    return { error: 'Incorrect password' }
  }

  // Delete the account using the RPC
  const { error: deleteError } = await supabase.rpc('delete_user')
  
  if (deleteError) return { error: deleteError.message }

  // Logout
  await supabase.auth.signOut()

  return { success: true }
}

const PROMPT_LIST_COLUMNS = 'id, title, prompt_text, model_used, tags, demo_image_urls, is_favorite, visibility, category_id, created_at, usage_count, last_used_at'
const EXPLORE_LIST_COLUMNS = 'id, title, prompt_text, model_used, tags, demo_image_urls, visibility, created_at, usage_count, author_name, author_avatar'

export async function fetchWorkspacePrompts(options: {
  offset: number
  limit?: number
  categoryId?: string
  searchQuery?: string
  modelFilter?: string
  tagFilter?: string
  favoritesFilter?: boolean
  sortMode?: string
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated', prompts: [] }

  const limit = options.limit ?? 24
  let query = supabase
    .from('prompts')
    .select(PROMPT_LIST_COLUMNS)
    .eq('user_id', user.id)

  if (options.categoryId) query = query.eq('category_id', options.categoryId)
  if (options.modelFilter) query = query.eq('model_used', options.modelFilter)
  if (options.tagFilter) query = query.contains('tags', [options.tagFilter])
  if (options.favoritesFilter) query = query.eq('is_favorite', true)
  if (options.searchQuery) {
    query = query.or(`title.ilike.%${options.searchQuery}%,prompt_text.ilike.%${options.searchQuery}%`)
  }

  if (options.sortMode === 'oldest') {
    query = query.order('created_at', { ascending: true })
  } else if (options.sortMode === 'popular') {
    query = query.order('usage_count', { ascending: false })
  } else if (options.sortMode === 'az') {
    query = query.order('title', { ascending: true })
  } else {
    query = query.order('created_at', { ascending: false })
  }

  const { data: prompts, error } = await query.range(options.offset, options.offset + limit - 1)
  if (error) return { error: error.message, prompts: [] }

  const promptsWithUrls = (prompts || []).map((prompt) => {
    const signedUrls: string[] = []
    if (prompt.demo_image_urls && prompt.demo_image_urls.length > 0) {
      for (const url of prompt.demo_image_urls) {
        const { data } = supabase.storage.from('prompt-images').getPublicUrl(url)
        if (data?.publicUrl) signedUrls.push(data.publicUrl)
      }
    }
    return { ...prompt, signedUrls }
  })

  return { prompts: promptsWithUrls }
}

export async function fetchExplorePrompts(options: {
  offset: number
  limit?: number
  searchQuery?: string
  modelFilter?: string
  tagFilter?: string
  sortMode?: string
}) {
  const supabase = await createClient()
  const limit = options.limit ?? 24

  let query = supabase
    .from('prompts')
    .select(EXPLORE_LIST_COLUMNS)
    .eq('visibility', 'public')

  if (options.modelFilter && options.modelFilter !== 'all') query = query.eq('model_used', options.modelFilter)
  if (options.tagFilter && options.tagFilter !== 'all') query = query.contains('tags', [options.tagFilter])
  if (options.searchQuery) {
    query = query.or(`title.ilike.%${options.searchQuery}%,prompt_text.ilike.%${options.searchQuery}%`)
  }

  if (options.sortMode === 'oldest') {
    query = query.order('created_at', { ascending: true })
  } else if (options.sortMode === 'popular') {
    query = query.order('usage_count', { ascending: false })
  } else if (options.sortMode === 'az') {
    query = query.order('title', { ascending: true })
  } else {
    query = query.order('created_at', { ascending: false })
  }

  const { data: prompts, error } = await query.range(options.offset, options.offset + limit - 1)
  if (error) return { error: error.message, prompts: [] }

  const promptsWithUrls = (prompts || []).map((prompt) => {
    const signedUrls: string[] = []
    if (prompt.demo_image_urls && prompt.demo_image_urls.length > 0) {
      for (const url of prompt.demo_image_urls) {
        const { data } = supabase.storage.from('prompt-images').getPublicUrl(url)
        if (data?.publicUrl) signedUrls.push(data.publicUrl)
      }
    }
    return { ...prompt, signedUrls }
  })

  return { prompts: promptsWithUrls }
}
