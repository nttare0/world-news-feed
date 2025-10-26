import { Clock } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Link } from "react-router-dom";
import { formatDistanceToNow } from "date-fns";

interface ArticleCardProps {
  title: string;
  description: string;
  category: string;
  author: string;
  time: string;
  image: string;
  slug?: string;
  featured?: boolean;
}

export const ArticleCard = ({
  title,
  description,
  category,
  author,
  time,
  image,
  slug,
  featured = false
}: ArticleCardProps) => {
  const articleLink = slug ? `/article/${slug}` : '/article/1';
  const timeDisplay = time.includes('ago') ? time : formatDistanceToNow(new Date(time), { addSuffix: true });

  return (
    <Link to={articleLink} className="block">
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
              {timeDisplay}
            </span>
          </div>
        </div>
      </Card>
    </Link>
  );
};
