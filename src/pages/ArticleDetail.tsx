import { Header } from "@/components/Header";
import { TrendingBar } from "@/components/TrendingBar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Clock, Share2, Bookmark, Facebook, Twitter, Linkedin } from "lucide-react";
import { ArticleCard } from "@/components/ArticleCard";
import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { getArticleBySlug, getRelatedArticles } from "@/services/articles";
import { formatDistanceToNow } from "date-fns";

const ArticleDetail = () => {
  const { slug } = useParams<{ slug: string }>();

  const { data: article } = useQuery({
    queryKey: ['article', slug],
    queryFn: () => getArticleBySlug(slug!),
    enabled: !!slug,
  });

  const { data: relatedArticles = [] } = useQuery({
    queryKey: ['related-articles', article?.category_id, article?.id],
    queryFn: () => getRelatedArticles(article!.category_id, article!.id),
    enabled: !!article,
  });

  if (!article) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <TrendingBar />
        <div className="container mx-auto px-4 py-16 text-center">
          <h1 className="text-4xl font-bold mb-4">Loading...</h1>
        </div>
      </div>
    );
  }

  const timeAgo = formatDistanceToNow(new Date(article.published_at), { addSuffix: true });

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <TrendingBar />

      <article className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="mb-6">
          {article.is_breaking && (
            <Badge className="mb-4 bg-destructive hover:bg-destructive/90">
              Breaking News
            </Badge>
          )}
          <h1 className="text-4xl md:text-5xl font-bold mb-4 leading-tight">
            {article.title}
          </h1>

          <div className="flex items-center gap-4 text-sm text-muted-foreground mb-6">
            <span className="font-semibold text-foreground">By {article.authors?.name}</span>
            <span className="flex items-center gap-1">
              <Clock className="h-4 w-4" />
              {timeAgo}
            </span>
            <span>5 min read</span>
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
            src={article.image_url}
            alt={article.title}
            className="w-full h-auto"
          />
          <p className="text-sm text-muted-foreground mt-2 italic">
            {article.description}
          </p>
        </div>

        <div className="prose prose-lg max-w-none">
          <div dangerouslySetInnerHTML={{ __html: article.content.replace(/\n\n/g, '</p><p className="mb-6 leading-relaxed">') }} />
        </div>

        <Separator className="my-12" />

        {article.authors?.bio && (
          <div className="bg-muted p-6 rounded-lg mb-12">
            <h3 className="font-bold text-lg mb-2">About the Author</h3>
            <p className="text-sm text-muted-foreground">
              <strong>{article.authors.name}</strong> {article.authors.bio}
            </p>
          </div>
        )}
      </article>

      {relatedArticles.length > 0 && (
        <section className="bg-muted/50 py-12">
          <div className="container mx-auto px-4">
            <h2 className="text-3xl font-bold mb-8">Related Articles</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {relatedArticles.map((relatedArticle) => (
                <ArticleCard
                  key={relatedArticle.id}
                  title={relatedArticle.title}
                  description={relatedArticle.description}
                  category={relatedArticle.categories?.name || ''}
                  author={relatedArticle.authors?.name || ''}
                  time={relatedArticle.published_at}
                  image={relatedArticle.image_url}
                  slug={relatedArticle.slug}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      <footer className="border-t py-8 bg-muted">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <p>© 2025 Ubuntu News. Professional news coverage from around the world.</p>
        </div>
      </footer>
    </div>
  );
};

export default ArticleDetail;
