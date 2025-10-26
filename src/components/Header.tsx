import { Menu, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Header = () => {
  return (
    <header className="border-b bg-card sticky top-0 z-50">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-8">
            <h1 className="text-2xl font-bold text-primary">GlobalNews</h1>
            <nav className="hidden md:flex items-center gap-6">
              <a href="#" className="text-sm font-medium hover:text-primary transition-colors">World</a>
              <a href="#" className="text-sm font-medium hover:text-primary transition-colors">Politics</a>
              <a href="#" className="text-sm font-medium hover:text-primary transition-colors">Sports</a>
              <a href="#" className="text-sm font-medium hover:text-primary transition-colors">Technology</a>
              <a href="#" className="text-sm font-medium hover:text-primary transition-colors">Business</a>
            </nav>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-2">
              <Input 
                type="search" 
                placeholder="Search news..." 
                className="w-48 lg:w-64"
              />
              <Button size="icon" variant="ghost">
                <Search className="h-4 w-4" />
              </Button>
            </div>
            <Button size="icon" variant="ghost" className="md:hidden">
              <Menu className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
};
