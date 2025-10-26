import { ArticleCard } from "./ArticleCard";
import { Button } from "@/components/ui/button";
import { ChevronRight } from "lucide-react";

interface Article {
  title: string;
  description: string;
  category: string;
  author: string;
  time: string;
  image: string;
}

interface CategorySectionProps {
  title: string;
  articles: Article[];
}

export const CategorySection = ({ title, articles }: CategorySectionProps) => {
  return (
    <section className="py-12">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-3xl font-bold">{title}</h2>
          <Button variant="ghost" className="gap-2">
            View All
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {articles.map((article, index) => (
            <ArticleCard
              key={index}
              {...article}
              featured={index === 0}
            />
          ))}
        </div>
      </div>
    </section>
  );
};
