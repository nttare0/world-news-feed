import { ArticleCard } from "./ArticleCard";
import { Button } from "@/components/ui/button";
import { ChevronRight } from "lucide-react";
import { Article } from "@/lib/supabase";

interface CategorySectionProps {
  title: string;
  articles: Article[];
}

export const CategorySection = ({ title, articles }: CategorySectionProps) => {
  return (
    <section className="py-6">
      <div className="flex items-center justify-between mb-8">
        <h2 className="text-3xl font-bold">{title}</h2>
        <Button variant="ghost" className="gap-2">
          View All
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {articles.map((article, index) => (
          <ArticleCard
            key={article.id}
            title={article.title}
            description={article.description}
            category={article.categories?.name || ''}
            author={article.authors?.name || ''}
            time={article.published_at}
            image={article.image_url}
            slug={article.slug}
            featured={index === 0}
          />
        ))}
      </div>
    </section>
  );
};
