import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Header } from "@/components/Header";
import { TrendingBar } from "@/components/TrendingBar";
import { TrendingSidebar } from "@/components/TrendingSidebar";
import { ArticleCard } from "@/components/ArticleCard";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { newsService } from '@/services/newsService';

const LatestNews = () => {
  const [allArticles, setAllArticles] = useState<any[]>([]);

  useEffect(() => {
    setAllArticles(newsService.getPublishedArticles());
  }, []);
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
          <p className="mt-2">
            <Link to="/admin" className="hover:text-primary transition-colors">Admin Panel</Link>
          </p>
        </div>
      </footer>
    </div>
  );
};

export default LatestNews;
