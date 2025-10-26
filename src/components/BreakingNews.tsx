import { AlertCircle } from "lucide-react";

export const BreakingNews = () => {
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
              Major international climate summit reaches historic agreement • Global markets respond to economic policy changes • Technology sector sees breakthrough innovations
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
