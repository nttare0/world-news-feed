import { AlertCircle } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { getBreakingNews } from "@/services/articles";

export const BreakingNews = () => {
  const { data: breakingNews } = useQuery({
    queryKey: ['breaking-news'],
    queryFn: getBreakingNews,
  });

  if (!breakingNews || breakingNews.length === 0) return null;

  const newsText = breakingNews.map(article => article.title).join(' • ');

  return (
    <div className="bg-destructive text-destructive-foreground py-2">
      <div className="container mx-auto px-4">
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="flex items-center gap-2 whitespace-nowrap font-semibold">
            <AlertCircle className="h-4 w-4" />
            <span className="text-sm">BREAKING</span>
          </div>
          <div className="animate-scroll whitespace-nowrap">
            <span className="text-sm">
              {newsText}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
