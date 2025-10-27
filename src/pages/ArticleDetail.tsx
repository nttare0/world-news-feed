import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Header } from "@/components/Header";
import { TrendingBar } from "@/components/TrendingBar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Clock, Share2, Bookmark, Facebook, Twitter, Linkedin } from "lucide-react";
import { ArticleCard } from "@/components/ArticleCard";
import { newsService, NewsArticle } from '@/services/newsService';

const ArticleDetail = () => {
  const { id } = useParams<{ id: string }>();
  const [article, setArticle] = useState<NewsArticle | null>(null);
  const [relatedArticles, setRelatedArticles] = useState<NewsArticle[]>([]);

  useEffect(() => {
    if (id) {
      const foundArticle = newsService.getArticleById(id);
      if (foundArticle) {
        setArticle(foundArticle);
        newsService.incrementViews(id);
        // Get related articles from the same category
        const related = newsService.getArticlesByCategory(foundArticle.category)
          .filter(a => a.id !== id)
          .slice(0, 3);
        setRelatedArticles(related);
      }
    }
  }, [id]);

  if (!article) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto px-4 py-20 text-center">
          <h1 className="text-4xl font-bold mb-4">Article Not Found</h1>
          <p className="text-muted-foreground mb-8">The article you're looking for doesn't exist.</p>
          <Link to="/">
            <Button>Return to Home</Button>
          </Link>
        </div>
      </div>
    );
  }
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <TrendingBar />
      
      <article className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="mb-6">
          <Badge className="mb-4 bg-destructive hover:bg-destructive/90">
            {article.category}
          </Badge>
          <h1 className="text-4xl md:text-5xl font-bold mb-4 leading-tight">
            {article.title}
          </h1>
          
          <div className="flex items-center gap-4 text-sm text-muted-foreground mb-6">
            <span className="font-semibold text-foreground">By {article.author}</span>
            <span className="flex items-center gap-1">
              <Clock className="h-4 w-4" />
              {article.time}
            </span>
            <span>{article.views} views</span>
          </div>
          
          <div className="flex items-center gap-3 mb-8">
            <Button variant="outline" size="sm" className="gap-2">
              <Share2 className="h-4 w-4" />
              Share
            </Button>
            <Button variant="outline" size="sm" className="gap-2">
              <Bookmark className="h-4 w-4" />
              Save
            </Button>
            <Separator orientation="vertical" className="h-6" />
            <Button variant="ghost" size="icon">
              <Facebook className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon">
              <Twitter className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon">
              <Linkedin className="h-4 w-4" />
            </Button>
          </div>
        </div>
        
        <div className="mb-8 rounded-lg overflow-hidden">
          <img 
            src={article.image} 
            alt={article.title}
            className="w-full h-auto"
          />
        </div>
        
        <div className="prose prose-lg max-w-none">
          <p className="text-xl leading-relaxed mb-6 font-medium">
            {article.description}
          </p>
          
          <div className="whitespace-pre-wrap leading-relaxed">
            {article.content}
          </div>
        </div>
        
        {article.authorBio && (
          <>
            <Separator className="my-12" />
            
            <div className="bg-muted p-6 rounded-lg mb-12">
              <h3 className="font-bold text-lg mb-2">About the Author</h3>
              <p className="text-sm text-muted-foreground">
                <strong>{article.author}</strong> - {article.authorBio}
              </p>
            </div>
          </>
        )}
      </article>
      
      <section className="bg-muted/50 py-12">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl font-bold mb-8">Related Articles</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {relatedArticles.map((article, index) => (
              <ArticleCard key={index} {...article} />
            ))}
          </div>
        </div>
      </section>
      
      <footer className="border-t py-8 bg-muted">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <p>© 2025 Ubuntu News. Professional news coverage from around the world.</p>
          <p className="mt-2">
            <Link to="/admin" className="hover:text-primary transition-colors">Admin Panel</Link>
          </p>
        </div>
      </footer>
    </div>
  );
};

export default ArticleDetail;
