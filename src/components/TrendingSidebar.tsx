import { TrendingUp, Clock } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

interface TrendingArticle {
  title: string;
  time: string;
  views: string;
}

const trendingArticles: TrendingArticle[] = [
  {
    title: "Breaking: Historic climate agreement reached at global summit",
    time: "2h ago",
    views: "125K"
  },
  {
    title: "Markets surge following economic policy announcement",
    time: "3h ago",
    views: "98K"
  },
  {
    title: "Technology breakthrough promises quantum computing revolution",
    time: "5h ago",
    views: "87K"
  },
  {
    title: "Championship finals attract record-breaking viewership",
    time: "6h ago",
    views: "76K"
  },
  {
    title: "UN assembly addresses international humanitarian crisis",
    time: "8h ago",
    views: "65K"
  }
];

export const TrendingSidebar = () => {
  return (
    <Card className="p-6 sticky top-20">
      <div className="flex items-center gap-2 mb-6">
        <TrendingUp className="h-5 w-5 text-destructive" />
        <h3 className="font-bold text-lg">Trending Now</h3>
      </div>
      
      <div className="space-y-4">
        {trendingArticles.map((article, index) => (
          <div key={index}>
            <div className="space-y-2 cursor-pointer group">
              <div className="flex items-start gap-3">
                <span className="text-2xl font-bold text-muted-foreground/50">
                  {(index + 1).toString().padStart(2, '0')}
                </span>
                <div className="flex-1">
                  <h4 className="text-sm font-semibold leading-snug group-hover:text-primary transition-colors line-clamp-3">
                    {article.title}
                  </h4>
                  <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {article.time}
                    </span>
                    <span>{article.views} views</span>
                  </div>
                </div>
              </div>
            </div>
            {index < trendingArticles.length - 1 && <Separator className="mt-4" />}
          </div>
        ))}
      </div>
    </Card>
  );
};
