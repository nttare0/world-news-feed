import { supabase, Article } from '@/lib/supabase';

export const getBreakingNews = async (): Promise<Article[]> => {
  const { data, error } = await supabase
    .from('articles')
    .select('*, categories(*), authors(*)')
    .eq('is_breaking', true)
    .order('published_at', { ascending: false })
    .limit(5);

  if (error) throw error;
  return data || [];
};

export const getTrendingNews = async (): Promise<Article[]> => {
  const { data, error } = await supabase
    .from('articles')
    .select('*, categories(*), authors(*)')
    .eq('is_trending', true)
    .order('published_at', { ascending: false })
    .limit(10);

  if (error) throw error;
  return data || [];
};

export const getFeaturedArticle = async (): Promise<Article | null> => {
  const { data, error } = await supabase
    .from('articles')
    .select('*, categories(*), authors(*)')
    .eq('is_featured', true)
    .order('published_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  return data;
};

export const getArticlesByCategory = async (categorySlug: string): Promise<Article[]> => {
  const { data, error } = await supabase
    .from('articles')
    .select('*, categories!inner(*), authors(*)')
    .eq('categories.slug', categorySlug)
    .order('published_at', { ascending: false })
    .limit(4);

  if (error) throw error;
  return data || [];
};

export const getAllArticles = async (): Promise<Article[]> => {
  const { data, error } = await supabase
    .from('articles')
    .select('*, categories(*), authors(*)')
    .order('published_at', { ascending: false });

  if (error) throw error;
  return data || [];
};

export const getArticleBySlug = async (slug: string): Promise<Article | null> => {
  const { data, error } = await supabase
    .from('articles')
    .select('*, categories(*), authors(*)')
    .eq('slug', slug)
    .maybeSingle();

  if (error) throw error;
  return data;
};

export const getRelatedArticles = async (categoryId: string, currentArticleId: string): Promise<Article[]> => {
  const { data, error } = await supabase
    .from('articles')
    .select('*, categories(*), authors(*)')
    .eq('category_id', categoryId)
    .neq('id', currentArticleId)
    .order('published_at', { ascending: false })
    .limit(3);

  if (error) throw error;
  return data || [];
};
