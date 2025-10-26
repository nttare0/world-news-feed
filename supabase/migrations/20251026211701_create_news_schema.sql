/*
  # Ubuntu News Database Schema

  ## New Tables

  1. `categories`
    - `id` (uuid, primary key) - Unique identifier for category
    - `name` (text, unique) - Category name (World, Politics, Sports, Technology, etc.)
    - `slug` (text, unique) - URL-friendly category identifier
    - `created_at` (timestamptz) - Timestamp of category creation

  2. `authors`
    - `id` (uuid, primary key) - Unique identifier for author
    - `name` (text) - Author's full name
    - `bio` (text, nullable) - Author biography
    - `created_at` (timestamptz) - Timestamp of author creation

  3. `articles`
    - `id` (uuid, primary key) - Unique identifier for article
    - `title` (text) - Article title
    - `slug` (text, unique) - URL-friendly article identifier
    - `description` (text) - Short article description
    - `content` (text) - Full article content
    - `image_url` (text) - Article image URL
    - `category_id` (uuid, foreign key) - References categories table
    - `author_id` (uuid, foreign key) - References authors table
    - `is_breaking` (boolean) - Whether article is breaking news
    - `is_trending` (boolean) - Whether article is trending
    - `is_featured` (boolean) - Whether article is featured/hero
    - `published_at` (timestamptz) - When article was published
    - `created_at` (timestamptz) - Timestamp of article creation
    - `updated_at` (timestamptz) - Timestamp of last update

  ## Security
    - Enable RLS on all tables
    - Add public read access policies for all tables (news site is public)
*/

-- Create categories table
CREATE TABLE IF NOT EXISTS categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  slug text UNIQUE NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read categories"
  ON categories
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- Create authors table
CREATE TABLE IF NOT EXISTS authors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  bio text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE authors ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read authors"
  ON authors
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- Create articles table
CREATE TABLE IF NOT EXISTS articles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  slug text UNIQUE NOT NULL,
  description text NOT NULL,
  content text NOT NULL,
  image_url text NOT NULL,
  category_id uuid REFERENCES categories(id) NOT NULL,
  author_id uuid REFERENCES authors(id) NOT NULL,
  is_breaking boolean DEFAULT false,
  is_trending boolean DEFAULT false,
  is_featured boolean DEFAULT false,
  published_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE articles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read articles"
  ON articles
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_articles_published_at ON articles(published_at DESC);
CREATE INDEX IF NOT EXISTS idx_articles_category_id ON articles(category_id);
CREATE INDEX IF NOT EXISTS idx_articles_slug ON articles(slug);
CREATE INDEX IF NOT EXISTS idx_articles_is_breaking ON articles(is_breaking) WHERE is_breaking = true;
CREATE INDEX IF NOT EXISTS idx_articles_is_trending ON articles(is_trending) WHERE is_trending = true;
CREATE INDEX IF NOT EXISTS idx_articles_is_featured ON articles(is_featured) WHERE is_featured = true;
