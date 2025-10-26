import { TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const trendingTopics = [
  "Climate Summit",
  "Global Markets",
  "Tech Innovation",
  "Election 2025",
  "Sports Finals"
];

export const TrendingBar = () => {
  return (
    <div className="bg-muted border-b">
      <div className="container mx-auto px-4">
        <div className="flex items-center gap-4 py-3 overflow-x-auto">
          <div className="flex items-center gap-2 text-sm font-semibold whitespace-nowrap">
            <TrendingUp className="h-4 w-4 text-destructive" />
            <span>Trending:</span>
          </div>
          <div className="flex items-center gap-2">
            {trendingTopics.map((topic, index) => (
              <Badge 
                key={index} 
                variant="secondary" 
                className="cursor-pointer hover:bg-primary hover:text-primary-foreground transition-colors whitespace-nowrap"
              >
                {topic}
              </Badge>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
