import { Header } from "@/components/Header";
import { TrendingBar } from "@/components/TrendingBar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Clock, Share2, Bookmark, Facebook, Twitter, Linkedin } from "lucide-react";
import { ArticleCard } from "@/components/ArticleCard";
import heroImage from "@/assets/hero-news.jpg";
import worldImage from "@/assets/world-news.jpg";

const relatedArticles = [
  {
    title: "Climate Change: What You Need to Know",
    description: "Understanding the impact of global warming on our planet.",
    category: "World",
    author: "David Kumar",
    time: "3 hours ago",
    image: worldImage,
  },
  {
    title: "Renewable Energy Investments Surge",
    description: "Countries commit to sustainable energy solutions.",
    category: "World",
    author: "Lisa Anderson",
    time: "5 hours ago",
    image: worldImage,
  },
  {
    title: "Global Cooperation Key to Climate Success",
    description: "Experts emphasize importance of international collaboration.",
    category: "World",
    author: "Emma Williams",
    time: "7 hours ago",
    image: worldImage,
  },
];

const ArticleDetail = () => {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <TrendingBar />
      
      <article className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="mb-6">
          <Badge className="mb-4 bg-destructive hover:bg-destructive/90">
            Breaking News
          </Badge>
          <h1 className="text-4xl md:text-5xl font-bold mb-4 leading-tight">
            Global Summit Reaches Historic Climate Agreement
          </h1>
          
          <div className="flex items-center gap-4 text-sm text-muted-foreground mb-6">
            <span className="font-semibold text-foreground">By Sarah Johnson</span>
            <span className="flex items-center gap-1">
              <Clock className="h-4 w-4" />
              2 hours ago
            </span>
            <span>5 min read</span>
          </div>
          
          <div className="flex items-center gap-3 mb-8">
            <Button variant="outline" size="sm" className="gap-2">
              <Share2 className="h-4 w-4" />
              Share
            </Button>
            <Button variant="outline" size="sm" className="gap-2">
              <Bookmark className="h-4 w-4" />
              Save
            </Button>
            <Separator orientation="vertical" className="h-6" />
            <Button variant="ghost" size="icon">
              <Facebook className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon">
              <Twitter className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon">
              <Linkedin className="h-4 w-4" />
            </Button>
          </div>
        </div>
        
        <div className="mb-8 rounded-lg overflow-hidden">
          <img 
            src={heroImage} 
            alt="Climate Summit" 
            className="w-full h-auto"
          />
          <p className="text-sm text-muted-foreground mt-2 italic">
            World leaders gather at the historic climate summit to discuss environmental policies.
          </p>
        </div>
        
        <div className="prose prose-lg max-w-none">
          <p className="text-xl leading-relaxed mb-6 font-medium">
            In a groundbreaking development, world leaders have united in an unprecedented commitment to reduce emissions and combat climate change, marking a significant turning point in international environmental policy.
          </p>
          
          <h2 className="text-2xl font-bold mt-8 mb-4">Historic Agreement Reached</h2>
          <p className="mb-6 leading-relaxed">
            The agreement, signed by representatives from over 190 countries, establishes ambitious targets for reducing greenhouse gas emissions by 2030. This marks the most comprehensive climate action plan in history, with specific commitments from both developed and developing nations.
          </p>
          
          <p className="mb-6 leading-relaxed">
            "This is a watershed moment for our planet," said UN Secretary-General António Guterres. "The collective action we're witnessing today demonstrates that the international community is finally treating climate change with the urgency it deserves."
          </p>
          
          <h2 className="text-2xl font-bold mt-8 mb-4">Key Commitments</h2>
          <p className="mb-6 leading-relaxed">
            The summit produced several major commitments, including a pledge to transition away from fossil fuels and a $100 billion annual fund to help developing nations adapt to climate change. Developed countries have also agreed to provide technology transfers to support clean energy infrastructure in emerging economies.
          </p>
          
          <p className="mb-6 leading-relaxed">
            Major economies including the United States, China, and the European Union have committed to achieving net-zero emissions by 2050, with interim targets set for 2030. The agreement also includes mechanisms for accountability and regular progress reviews.
          </p>
          
          <h2 className="text-2xl font-bold mt-8 mb-4">Global Response</h2>
          <p className="mb-6 leading-relaxed">
            Environmental groups have welcomed the agreement, though some argue that more aggressive action is needed. Climate activist Greta Thunberg called it "a step in the right direction" but emphasized that implementation will be crucial.
          </p>
          
          <p className="mb-6 leading-relaxed">
            Business leaders have also responded positively, with many corporations announcing plans to accelerate their own sustainability initiatives. The renewable energy sector is expected to see significant growth as countries work to meet their new commitments.
          </p>
          
          <h2 className="text-2xl font-bold mt-8 mb-4">Looking Ahead</h2>
          <p className="mb-6 leading-relaxed">
            The success of this agreement will depend on sustained political will and cooperation across borders. Scientists warn that while this represents progress, urgent action is still needed to avoid the most catastrophic effects of climate change.
          </p>
          
          <p className="mb-6 leading-relaxed">
            The next major climate summit is scheduled for 2025, where nations will review their progress and potentially strengthen their commitments based on the latest scientific evidence.
          </p>
        </div>
        
        <Separator className="my-12" />
        
        <div className="bg-muted p-6 rounded-lg mb-12">
          <h3 className="font-bold text-lg mb-2">About the Author</h3>
          <p className="text-sm text-muted-foreground">
            <strong>Sarah Johnson</strong> is an award-winning environmental journalist with over 15 years of experience covering climate change and international policy. She has reported from climate summits around the world and is the author of "The Climate Crisis: A Global Perspective."
          </p>
        </div>
      </article>
      
      <section className="bg-muted/50 py-12">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl font-bold mb-8">Related Articles</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {relatedArticles.map((article, index) => (
              <ArticleCard key={index} {...article} />
            ))}
          </div>
        </div>
      </section>
      
      <footer className="border-t py-8 bg-muted">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <p>© 2025 Ubuntu News. Professional news coverage from around the world.</p>
        </div>
      </footer>
    </div>
  );
};

export default ArticleDetail;
