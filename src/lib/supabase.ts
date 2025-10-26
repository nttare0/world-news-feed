import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Category = {
  id: string;
  name: string;
  slug: string;
  created_at: string;
};

export type Author = {
  id: string;
  name: string;
  bio: string | null;
  created_at: string;
};

export type Article = {
  id: string;
  title: string;
  slug: string;
  description: string;
  content: string;
  image_url: string;
  category_id: string;
  author_id: string;
  is_breaking: boolean;
  is_trending: boolean;
  is_featured: boolean;
  published_at: string;
  created_at: string;
  updated_at: string;
  categories?: Category;
  authors?: Author;
};
