import { Header } from "@/components/Header";
import { TrendingBar } from "@/components/TrendingBar";
import { TrendingSidebar } from "@/components/TrendingSidebar";
import { ArticleCard } from "@/components/ArticleCard";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import worldImage from "@/assets/world-news.jpg";
import politicsImage from "@/assets/politics.jpg";
import sportsImage from "@/assets/sports.jpg";
import technologyImage from "@/assets/technology.jpg";

const allArticles = [
  {
    title: "International Trade Agreement Reshapes Global Economy",
    description: "Major economies sign comprehensive trade deal affecting billions worldwide.",
    category: "World",
    author: "Michael Chen",
    time: "1 hour ago",
    image: worldImage,
  },
  {
    title: "Legislative Reform Package Passes Parliament",
    description: "Comprehensive legislation aims to modernize governance.",
    category: "Politics",
    author: "Robert Taylor",
    time: "2 hours ago",
    image: politicsImage,
  },
  {
    title: "Championship Finals Break Viewership Records",
    description: "Historic match captivates global audience with thrilling finish.",
    category: "Sports",
    author: "James Wilson",
    time: "3 hours ago",
    image: sportsImage,
  },
  {
    title: "AI Innovation Transforms Healthcare Diagnostics",
    description: "Machine learning achieves breakthrough accuracy in medical imaging.",
    category: "Technology",
    author: "Alex Johnson",
    time: "4 hours ago",
    image: technologyImage,
  },
  {
    title: "UN Assembly Addresses Humanitarian Crisis",
    description: "World leaders convene for emergency session on escalating concerns.",
    category: "World",
    author: "Emma Williams",
    time: "5 hours ago",
    image: worldImage,
  },
  {
    title: "Election Commission Announces New Voting Measures",
    description: "Enhanced security features introduced for upcoming elections.",
    category: "Politics",
    author: "Jennifer Martinez",
    time: "6 hours ago",
    image: politicsImage,
  },
  {
    title: "Olympic Committee Announces Host City Selection",
    description: "International sports community prepares for next competition.",
    category: "Sports",
    author: "Maria Rodriguez",
    time: "7 hours ago",
    image: sportsImage,
  },
  {
    title: "Renewable Energy Storage Reaches New Efficiency",
    description: "Advanced battery technology promises clean energy revolution.",
    category: "Technology",
    author: "Nina Patel",
    time: "8 hours ago",
    image: technologyImage,
  },
];

const LatestNews = () => {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <TrendingBar />
      
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-4xl font-bold mb-2">Latest News</h1>
        <p className="text-muted-foreground mb-8">Stay updated with the most recent stories from around the world</p>
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <Tabs defaultValue="all" className="w-full">
              <TabsList className="w-full justify-start mb-6">
                <TabsTrigger value="all">All News</TabsTrigger>
                <TabsTrigger value="world">World</TabsTrigger>
                <TabsTrigger value="politics">Politics</TabsTrigger>
                <TabsTrigger value="sports">Sports</TabsTrigger>
                <TabsTrigger value="technology">Technology</TabsTrigger>
              </TabsList>
              
              <TabsContent value="all" className="space-y-6">
                {allArticles.map((article, index) => (
                  <ArticleCard key={index} {...article} />
                ))}
                <Button variant="outline" className="w-full" size="lg">
                  Load More Articles
                </Button>
              </TabsContent>
              
              <TabsContent value="world" className="space-y-6">
                {allArticles.filter(a => a.category === "World").map((article, index) => (
                  <ArticleCard key={index} {...article} />
                ))}
              </TabsContent>
              
              <TabsContent value="politics" className="space-y-6">
                {allArticles.filter(a => a.category === "Politics").map((article, index) => (
                  <ArticleCard key={index} {...article} />
                ))}
              </TabsContent>
              
              <TabsContent value="sports" className="space-y-6">
                {allArticles.filter(a => a.category === "Sports").map((article, index) => (
                  <ArticleCard key={index} {...article} />
                ))}
              </TabsContent>
              
              <TabsContent value="technology" className="space-y-6">
                {allArticles.filter(a => a.category === "Technology").map((article, index) => (
                  <ArticleCard key={index} {...article} />
                ))}
              </TabsContent>
            </Tabs>
          </div>
          
          <div className="lg:col-span-1">
            <TrendingSidebar />
          </div>
        </div>
      </div>
      
      <footer className="border-t mt-12 py-8 bg-muted">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <p>© 2025 Ubuntu News. Professional news coverage from around the world.</p>
        </div>
      </footer>
    </div>
  );
};

export default LatestNews;
