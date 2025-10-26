import { Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";
import { getFeaturedArticle } from "@/services/articles";
import { formatDistanceToNow } from "date-fns";

export const HeroArticle = () => {
  const { data: article } = useQuery({
    queryKey: ['featured-article'],
    queryFn: getFeaturedArticle,
  });

  if (!article) return null;

  const timeAgo = formatDistanceToNow(new Date(article.published_at), { addSuffix: true });

  return (
    <section className="relative h-[600px] overflow-hidden group cursor-pointer">
      <a href={`/article/${article.slug}`} className="block h-full">
        <div className="absolute inset-0">
          <img
            src={article.image_url}
            alt={article.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/60 to-transparent" />
        </div>

        <div className="container mx-auto px-4 h-full relative">
          <div className="flex flex-col justify-end h-full pb-12 max-w-3xl">
            {article.is_breaking && (
              <Badge className="w-fit mb-4 bg-destructive hover:bg-destructive/90">
                Breaking News
              </Badge>
            )}
            <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-4 leading-tight group-hover:text-primary transition-colors">
              {article.title}
            </h2>
            <p className="text-lg md:text-xl text-muted-foreground mb-4 leading-relaxed">
              {article.description}
            </p>
            <div className="flex items-center gap-4 text-sm text-muted-foreground">
              <span className="font-medium">By {article.authors?.name}</span>
              <span className="flex items-center gap-1">
                <Clock className="h-4 w-4" />
                {timeAgo}
              </span>
            </div>
          </div>
        </div>
      </a>
    </section>
  );
};
