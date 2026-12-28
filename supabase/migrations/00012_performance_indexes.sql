-- 00012_performance_indexes.sql
-- Composite indexes for fast user workspace queries, sorting, and filtering

CREATE INDEX IF NOT EXISTS idx_prompts_user_created 
  ON public.prompts(user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_prompts_user_title 
  ON public.prompts(user_id, title ASC);

CREATE INDEX IF NOT EXISTS idx_prompts_user_fav_created 
  ON public.prompts(user_id, created_at DESC) 
  WHERE is_favorite = true;

CREATE INDEX IF NOT EXISTS idx_prompts_user_cat_created 
  ON public.prompts(user_id, category_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_prompts_user_model 
  ON public.prompts(user_id, model_used) 
  WHERE model_used IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_prompts_tags_gin 
  ON public.prompts USING GIN (tags);

CREATE INDEX IF NOT EXISTS idx_categories_user_name 
  ON public.categories(user_id, name ASC);

CREATE INDEX IF NOT EXISTS idx_shares_shared_by_created 
  ON public.shares(shared_by, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_prompt_versions_prompt_created 
  ON public.prompt_versions(prompt_id, created_at DESC);

-- Fast RPC to retrieve distinct models and tags for a user without transferring every prompt row
CREATE OR REPLACE FUNCTION public.get_user_prompt_facets(p_user_id UUID)
RETURNS JSON
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
  SELECT json_build_object(
    'models', COALESCE((
      SELECT json_agg(DISTINCT model_used ORDER BY model_used)
      FROM public.prompts
      WHERE user_id = p_user_id AND model_used IS NOT NULL AND btrim(model_used) <> ''
    ), '[]'::json),
    'tags', COALESCE((
      SELECT json_agg(DISTINCT tag ORDER BY tag)
      FROM (
        SELECT unnest(tags) AS tag
        FROM public.prompts
        WHERE user_id = p_user_id AND tags IS NOT NULL
      ) t
      WHERE btrim(tag) <> ''
    ), '[]'::json),
    'total_count', (
      SELECT count(*) FROM public.prompts WHERE user_id = p_user_id
    )
  );
$$;
