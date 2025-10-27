import { Clock } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Link } from "react-router-dom";

interface ArticleCardProps {
  id?: string;
  title: string;
  description: string;
  category: string;
  author: string;
  time: string;
  image: string;
  featured?: boolean;
}

export const ArticleCard = ({ 
  id,
  title, 
  description, 
  category, 
  author, 
  time, 
  image,
  featured = false 
}: ArticleCardProps) => {
  const articleId = id || '1';
  
  return (
    <Link to={`/article/${articleId}`} className="block">
      <Card className={`overflow-hidden hover:shadow-xl transition-all duration-300 cursor-pointer group h-full ${
        featured ? 'md:col-span-2' : ''
      }`}>
        <div className={`relative ${featured ? 'h-80' : 'h-48'} overflow-hidden`}>
          <img 
            src={image} 
            alt={title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        </div>
        <div className="p-4 md:p-6">
          <Badge variant="secondary" className="mb-3">
            {category}
          </Badge>
          <h3 className={`font-bold mb-2 line-clamp-2 group-hover:text-primary transition-colors ${
            featured ? 'text-2xl' : 'text-lg'
          }`}>
            {title}
          </h3>
          <p className={`text-muted-foreground mb-4 line-clamp-2 ${
            featured ? 'text-base' : 'text-sm'
          }`}>
            {description}
          </p>
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span className="font-medium">{author}</span>
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {time}
            </span>
          </div>
        </div>
      </Card>
    </Link>
  );
};
