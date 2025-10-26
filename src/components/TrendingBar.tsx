import { TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";
import { getTrendingNews } from "@/services/articles";

export const TrendingBar = () => {
  const { data: trendingArticles } = useQuery({
    queryKey: ['trending-news'],
    queryFn: getTrendingNews,
  });

  if (!trendingArticles || trendingArticles.length === 0) return null;

  return (
    <div className="bg-muted border-b">
      <div className="container mx-auto px-4">
        <div className="flex items-center gap-4 py-3 overflow-x-auto">
          <div className="flex items-center gap-2 text-sm font-semibold whitespace-nowrap">
            <TrendingUp className="h-4 w-4 text-destructive" />
            <span>Trending:</span>
          </div>
          <div className="flex items-center gap-2">
            {trendingArticles.slice(0, 5).map((article) => (
              <a key={article.id} href={`/article/${article.slug}`}>
                <Badge
                  variant="secondary"
                  className="cursor-pointer hover:bg-primary hover:text-primary-foreground transition-colors whitespace-nowrap"
                >
                  {article.categories?.name}: {article.title.length > 40 ? article.title.slice(0, 40) + '...' : article.title}
                </Badge>
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
