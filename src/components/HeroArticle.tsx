import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { newsService } from '@/services/newsService';

export const HeroArticle = () => {
  const [featuredArticle, setFeaturedArticle] = useState<any>(null);

  useEffect(() => {
    const featured = newsService.getFeaturedArticles()[0];
    setFeaturedArticle(featured);
  }, []);

  if (!featuredArticle) return null;

  return (
    <section className="relative h-[600px] overflow-hidden group cursor-pointer">
      <Link to={`/article/${featuredArticle.id}`} className="block h-full">
        <div className="absolute inset-0">
          <img 
            src={featuredArticle.image}
            alt={featuredArticle.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/60 to-transparent" />
        </div>
        
        <div className="container mx-auto px-4 h-full relative">
          <div className="flex flex-col justify-end h-full pb-12 max-w-3xl">
            <Badge className="w-fit mb-4 bg-destructive hover:bg-destructive/90">
              Breaking News
            </Badge>
            <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-4 leading-tight group-hover:text-primary transition-colors">
              {featuredArticle.title}
            </h2>
            <p className="text-lg md:text-xl text-muted-foreground mb-4 leading-relaxed">
              {featuredArticle.description}
            </p>
            <div className="flex items-center gap-4 text-sm text-muted-foreground">
              <span className="font-medium">By {featuredArticle.author}</span>
              <span className="flex items-center gap-1">
                <Clock className="h-4 w-4" />
                {featuredArticle.time}
              </span>
            </div>
          </div>
        </div>
      </Link>
    </section>
  );
};
