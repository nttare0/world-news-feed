import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Header } from "@/components/Header";
import { BreakingNews } from "@/components/BreakingNews";
import { TrendingBar } from "@/components/TrendingBar";
import { HeroArticle } from "@/components/HeroArticle";
import { CategorySection } from "@/components/CategorySection";
import { VideoNews } from "@/components/VideoNews";
import { Newsletter } from "@/components/Newsletter";
import { TrendingSidebar } from "@/components/TrendingSidebar";
import { newsService } from '@/services/newsService';

const Index = () => {
  const [worldArticles, setWorldArticles] = useState<any[]>([]);
  const [politicsArticles, setPoliticsArticles] = useState<any[]>([]);
  const [sportsArticles, setSportsArticles] = useState<any[]>([]);
  const [technologyArticles, setTechnologyArticles] = useState<any[]>([]);

  useEffect(() => {
    setWorldArticles(newsService.getArticlesByCategory('World'));
    setPoliticsArticles(newsService.getArticlesByCategory('Politics'));
    setSportsArticles(newsService.getArticlesByCategory('Sports'));
    setTechnologyArticles(newsService.getArticlesByCategory('Technology'));
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <BreakingNews />
      <TrendingBar />
      <HeroArticle />
      
      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <div id="world">
              <CategorySection title="World News" articles={worldArticles} />
            </div>
            <div className="border-t my-8" />
            
            <div id="politics">
              <CategorySection title="Politics" articles={politicsArticles} />
            </div>
            <div className="border-t my-8" />
            
            <div id="sports">
              <CategorySection title="Sports" articles={sportsArticles} />
            </div>
            <div className="border-t my-8" />
            
            <div id="technology">
              <CategorySection title="Technology" articles={technologyArticles} />
            </div>
          </div>
          
          <div className="lg:col-span-1">
            <TrendingSidebar />
          </div>
        </div>
      </div>
      
      <div id="video">
        <VideoNews />
      </div>
      
      <div className="container mx-auto px-4 py-12">
        <Newsletter />
      </div>
      
      <footer className="border-t mt-12 py-8 bg-muted">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
            <div>
              <h3 className="font-bold mb-4">Ubuntu News</h3>
              <p className="text-sm text-muted-foreground">
                Your trusted source for breaking news and in-depth coverage from around the world.
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-4">News</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="#world" className="hover:text-primary transition-colors">World</a></li>
                <li><a href="#politics" className="hover:text-primary transition-colors">Politics</a></li>
                <li><a href="#sports" className="hover:text-primary transition-colors">Sports</a></li>
                <li><a href="#technology" className="hover:text-primary transition-colors">Technology</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">About</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="#" className="hover:text-primary transition-colors">About Us</a></li>
                <li><a href="#" className="hover:text-primary transition-colors">Contact</a></li>
                <li><a href="#" className="hover:text-primary transition-colors">Careers</a></li>
                <li><a href="#" className="hover:text-primary transition-colors">Press</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Legal</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="#" className="hover:text-primary transition-colors">Privacy Policy</a></li>
                <li><a href="#" className="hover:text-primary transition-colors">Terms of Service</a></li>
                <li><a href="#" className="hover:text-primary transition-colors">Cookie Policy</a></li>
                <li><Link to="/admin" className="hover:text-primary transition-colors">Admin Panel</Link></li>
              </ul>
            </div>
          </div>
          <div className="text-center text-sm text-muted-foreground border-t pt-8">
            <p>© 2025 Ubuntu News. Professional news coverage from around the world.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Index;
