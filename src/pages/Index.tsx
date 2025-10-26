import { Header } from "@/components/Header";
import { BreakingNews } from "@/components/BreakingNews";
import { TrendingBar } from "@/components/TrendingBar";
import { HeroArticle } from "@/components/HeroArticle";
import { CategorySection } from "@/components/CategorySection";
import { VideoNews } from "@/components/VideoNews";
import { Newsletter } from "@/components/Newsletter";
import { TrendingSidebar } from "@/components/TrendingSidebar";
import worldImage from "@/assets/world-news.jpg";
import politicsImage from "@/assets/politics.jpg";
import sportsImage from "@/assets/sports.jpg";
import technologyImage from "@/assets/technology.jpg";

const worldArticles = [
  {
    title: "International Trade Agreement Reshapes Global Economy",
    description: "Major economies sign comprehensive trade deal affecting billions of people worldwide.",
    category: "World",
    author: "Michael Chen",
    time: "3 hours ago",
    image: worldImage,
  },
  {
    title: "UN Assembly Addresses Humanitarian Crisis",
    description: "World leaders convene for emergency session on escalating humanitarian concerns.",
    category: "World",
    author: "Emma Williams",
    time: "5 hours ago",
    image: worldImage,
  },
  {
    title: "Cultural Exchange Program Connects Continents",
    description: "New initiative promotes understanding through arts and education across borders.",
    category: "World",
    author: "David Kumar",
    time: "6 hours ago",
    image: worldImage,
  },
  {
    title: "Global Health Initiative Reaches Milestone",
    description: "Vaccination program achieves unprecedented coverage in developing regions.",
    category: "World",
    author: "Lisa Anderson",
    time: "8 hours ago",
    image: worldImage,
  },
];

const politicsArticles = [
  {
    title: "Legislative Reform Package Passes Parliament",
    description: "Comprehensive legislation aims to modernize governance and public services.",
    category: "Politics",
    author: "Robert Taylor",
    time: "4 hours ago",
    image: politicsImage,
  },
  {
    title: "Election Commission Announces New Voting Measures",
    description: "Enhanced security and accessibility features introduced for upcoming elections.",
    category: "Politics",
    author: "Jennifer Martinez",
    time: "7 hours ago",
    image: politicsImage,
  },
  {
    title: "Policy Debate Focuses on Economic Recovery",
    description: "Officials outline strategies for sustainable growth and job creation.",
    category: "Politics",
    author: "Thomas Brown",
    time: "9 hours ago",
    image: politicsImage,
  },
  {
    title: "International Relations Committee Reviews Treaties",
    description: "Diplomatic efforts strengthen partnerships with neighboring nations.",
    category: "Politics",
    author: "Amanda Garcia",
    time: "10 hours ago",
    image: politicsImage,
  },
];

const sportsArticles = [
  {
    title: "Championship Finals Break Viewership Records",
    description: "Historic match captivates global audience with thrilling overtime finish.",
    category: "Sports",
    author: "James Wilson",
    time: "1 hour ago",
    image: sportsImage,
  },
  {
    title: "Olympic Committee Announces Host City Selection",
    description: "International sports community prepares for next major athletic competition.",
    category: "Sports",
    author: "Maria Rodriguez",
    time: "4 hours ago",
    image: sportsImage,
  },
  {
    title: "Rising Star Athletes Make Professional Debuts",
    description: "Young talents showcase exceptional skills in season opening matches.",
    category: "Sports",
    author: "Chris Thompson",
    time: "6 hours ago",
    image: sportsImage,
  },
  {
    title: "Sports Science Breakthrough Enhances Training",
    description: "New technology helps athletes optimize performance and prevent injuries.",
    category: "Sports",
    author: "Sarah Lee",
    time: "7 hours ago",
    image: sportsImage,
  },
];

const technologyArticles = [
  {
    title: "AI Innovation Transforms Healthcare Diagnostics",
    description: "Machine learning algorithms achieve breakthrough accuracy in medical imaging.",
    category: "Technology",
    author: "Alex Johnson",
    time: "2 hours ago",
    image: technologyImage,
  },
  {
    title: "Renewable Energy Storage Reaches New Efficiency",
    description: "Advanced battery technology promises to revolutionize clean energy adoption.",
    category: "Technology",
    author: "Nina Patel",
    time: "5 hours ago",
    image: technologyImage,
  },
  {
    title: "Cybersecurity Protocols Enhanced Worldwide",
    description: "Global initiative strengthens digital infrastructure against emerging threats.",
    category: "Technology",
    author: "Kevin Zhang",
    time: "8 hours ago",
    image: technologyImage,
  },
  {
    title: "Quantum Computing Achieves Commercial Milestone",
    description: "Revolutionary processors demonstrate practical applications for complex problems.",
    category: "Technology",
    author: "Rachel Green",
    time: "11 hours ago",
    image: technologyImage,
  },
];

const Index = () => {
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
