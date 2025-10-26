import { Menu, Search, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Link } from "react-router-dom";

export const Header = () => {
  return (
    <header className="border-b bg-card sticky top-0 z-50 shadow-sm">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-8">
            <Link to="/">
              <h1 className="text-2xl font-bold text-primary cursor-pointer hover:opacity-80 transition-opacity">
                Ubuntu News
              </h1>
            </Link>
            <nav className="hidden md:flex items-center gap-6">
              <Link to="/" className="text-sm font-medium hover:text-primary transition-colors">
                Home
              </Link>
              <Link to="/latest" className="text-sm font-medium hover:text-primary transition-colors">
                Latest
              </Link>
              <a href="#world" className="text-sm font-medium hover:text-primary transition-colors">
                World
              </a>
              <a href="#politics" className="text-sm font-medium hover:text-primary transition-colors">
                Politics
              </a>
              <a href="#sports" className="text-sm font-medium hover:text-primary transition-colors">
                Sports
              </a>
              <a href="#technology" className="text-sm font-medium hover:text-primary transition-colors">
                Technology
              </a>
              <a href="#video" className="text-sm font-medium hover:text-primary transition-colors flex items-center gap-1">
                <Video className="h-3 w-3" />
                Video
              </a>
              <a href="https://mark210.netlify.app/mark210" target="_blank" rel="noopener noreferrer" className="text-sm font-medium hover:text-primary transition-colors">
                Visit Mark
              </a>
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
