import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Header } from '@/components/Header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { newsService, adminAuth, NewsArticle } from '@/services/newsService';
import { 
  Pencil, Trash2, Eye, LogOut, Plus, TrendingUp, Search, 
  Filter, Download, Upload, BarChart3, Users, FileText 
} from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function Admin() {
  const navigate = useNavigate();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState('');
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [filteredArticles, setFilteredArticles] = useState<NewsArticle[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('date');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedArticles, setSelectedArticles] = useState<string[]>([]);
  const [formData, setFormData] = useState<Partial<NewsArticle>>({
    title: '',
    description: '',
    content: '',
    category: 'World',
    author: '',
    authorBio: '',
    image: '',
    published: true,
    featured: false,
    time: 'Just now',
    date: new Date().toISOString()
  });

  useEffect(() => {
    setIsAuthenticated(adminAuth.isAuthenticated());
    loadArticles();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [articles, searchQuery, filterCategory, filterStatus, sortBy]);

  const loadArticles = () => {
    setArticles(newsService.getAllArticles());
  };

  const applyFilters = () => {
    let filtered = [...articles];

    // Search filter
    if (searchQuery) {
      filtered = filtered.filter(article =>
        article.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        article.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        article.author.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Category filter
    if (filterCategory !== 'all') {
      filtered = filtered.filter(article => article.category === filterCategory);
    }

    // Status filter
    if (filterStatus === 'published') {
      filtered = filtered.filter(article => article.published);
    } else if (filterStatus === 'draft') {
      filtered = filtered.filter(article => !article.published);
    } else if (filterStatus === 'featured') {
      filtered = filtered.filter(article => article.featured);
    }

    // Sort
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'views':
          return b.views - a.views;
        case 'title':
          return a.title.localeCompare(b.title);
        case 'date':
        default:
          return new Date(b.date).getTime() - new Date(a.date).getTime();
      }
    });

    setFilteredArticles(filtered);
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (adminAuth.login(password)) {
      setIsAuthenticated(true);
      toast.success('Logged in successfully');
    } else {
      toast.error('Invalid password');
    }
    setPassword('');
  };

  const handleLogout = () => {
    adminAuth.logout();
    setIsAuthenticated(false);
    toast.success('Logged out successfully');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.title || !formData.description || !formData.content) {
      toast.error('Please fill in all required fields');
      return;
    }

    if (editingId) {
      newsService.updateArticle(editingId, formData as NewsArticle);
      toast.success('Article updated successfully');
    } else {
      newsService.createArticle(formData as Omit<NewsArticle, 'id' | 'views'>);
      toast.success('Article created successfully');
    }

    resetForm();
    loadArticles();
  };

  const handleEdit = (article: NewsArticle) => {
    setEditingId(article.id);
    setFormData(article);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this article?')) {
      newsService.deleteArticle(id);
      toast.success('Article deleted successfully');
      loadArticles();
    }
  };

  const handleBulkDelete = () => {
    if (selectedArticles.length === 0) {
      toast.error('No articles selected');
      return;
    }

    if (confirm(`Are you sure you want to delete ${selectedArticles.length} article(s)?`)) {
      selectedArticles.forEach(id => newsService.deleteArticle(id));
      toast.success(`${selectedArticles.length} article(s) deleted successfully`);
      setSelectedArticles([]);
      loadArticles();
    }
  };

  const handleBulkPublish = () => {
    if (selectedArticles.length === 0) {
      toast.error('No articles selected');
      return;
    }

    selectedArticles.forEach(id => {
      newsService.updateArticle(id, { published: true });
    });
    toast.success(`${selectedArticles.length} article(s) published successfully`);
    setSelectedArticles([]);
    loadArticles();
  };

  const handleExportData = () => {
    const dataStr = JSON.stringify(articles, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ubuntu-news-backup-${new Date().toISOString()}.json`;
    link.click();
    toast.success('Data exported successfully');
  };

  const resetForm = () => {
    setEditingId(null);
    setFormData({
      title: '',
      description: '',
      content: '',
      category: 'World',
      author: '',
      authorBio: '',
      image: '',
      published: true,
      featured: false,
      time: 'Just now',
      date: new Date().toISOString()
    });
  };

  const toggleArticleSelection = (id: string) => {
    setSelectedArticles(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto px-4 py-20">
          <Card className="max-w-md mx-auto">
            <CardHeader>
              <CardTitle>Admin Login</CardTitle>
              <CardDescription>Enter your credentials to access the admin panel</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <Label htmlFor="password">Password</Label>
                  <Input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter admin password"
                  />
                  <p className="text-xs text-muted-foreground mt-2">
                    Demo password: admin123
                  </p>
                </div>
                <Button type="submit" className="w-full">
                  Login
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const topArticles = newsService.getTopArticles(5);
  const totalViews = articles.reduce((sum, article) => sum + article.views, 0);
  const publishedCount = articles.filter(a => a.published).length;
  const draftCount = articles.length - publishedCount;

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div>
            <h1 className="text-4xl font-bold">Admin Dashboard</h1>
            <p className="text-muted-foreground mt-1">Manage your news articles and track performance</p>
          </div>
          <div className="flex gap-2">
            <Button onClick={handleExportData} variant="outline">
              <Download className="h-4 w-4 mr-2" />
              Export Data
            </Button>
            <Button onClick={handleLogout} variant="outline">
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>

        {/* Statistics Dashboard */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <FileText className="h-4 w-4 text-primary" />
                Total Articles
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{articles.length}</p>
              <p className="text-xs text-muted-foreground mt-1">All time</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Eye className="h-4 w-4 text-green-600" />
                Published
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-green-600">{publishedCount}</p>
              <p className="text-xs text-muted-foreground mt-1">{draftCount} drafts</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-blue-600" />
                Total Views
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-blue-600">{totalViews.toLocaleString()}</p>
              <p className="text-xs text-muted-foreground mt-1">Lifetime views</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-orange-600" />
                Avg Views
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-orange-600">
                {articles.length > 0 ? Math.round(totalViews / articles.length).toLocaleString() : 0}
              </p>
              <p className="text-xs text-muted-foreground mt-1">Per article</p>
            </CardContent>
          </Card>
        </div>

        {/* Top Articles */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Top Performing Articles
            </CardTitle>
            <CardDescription>Most viewed articles on your platform</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {topArticles.map((article, index) => (
                <div key={article.id} className="flex items-center justify-between border-b pb-3 last:border-0">
                  <div className="flex items-center gap-3 flex-1">
                    <Badge variant={index === 0 ? "default" : "secondary"}>#{index + 1}</Badge>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{article.title}</p>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                        <span className="bg-muted px-2 py-0.5 rounded">{article.category}</span>
                        <span>{article.author}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 ml-4">
                    <Eye className="h-4 w-4 text-muted-foreground" />
                    <span className="font-semibold">{article.views.toLocaleString()}</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Article Form */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {editingId ? <Pencil className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
              {editingId ? 'Edit Article' : 'Create New Article'}
            </CardTitle>
            <CardDescription>
              {editingId ? 'Update the article details below' : 'Fill in the details to create a new article'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="lg:col-span-2">
                  <Label htmlFor="title">Title *</Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="Enter article title"
                  />
                </div>

                <div className="lg:col-span-2">
                  <Label htmlFor="description">Description *</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Brief description of the article"
                    rows={2}
                  />
                </div>

                <div className="lg:col-span-2">
                  <Label htmlFor="content">Content *</Label>
                  <Textarea
                    id="content"
                    value={formData.content}
                    onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                    placeholder="Full article content"
                    rows={8}
                  />
                </div>

                <div>
                  <Label htmlFor="category">Category</Label>
                  <Select 
                    value={formData.category} 
                    onValueChange={(value) => setFormData({ ...formData, category: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="World">World</SelectItem>
                      <SelectItem value="Technology">Technology</SelectItem>
                      <SelectItem value="Sports">Sports</SelectItem>
                      <SelectItem value="Business">Business</SelectItem>
                      <SelectItem value="Entertainment">Entertainment</SelectItem>
                      <SelectItem value="Environment">Environment</SelectItem>
                      <SelectItem value="Health">Health</SelectItem>
                      <SelectItem value="Politics">Politics</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="author">Author</Label>
                  <Input
                    id="author"
                    value={formData.author}
                    onChange={(e) => setFormData({ ...formData, author: e.target.value })}
                    placeholder="Author name"
                  />
                </div>

                <div className="lg:col-span-2">
                  <Label htmlFor="authorBio">Author Bio</Label>
                  <Textarea
                    id="authorBio"
                    value={formData.authorBio}
                    onChange={(e) => setFormData({ ...formData, authorBio: e.target.value })}
                    placeholder="Brief author biography"
                    rows={2}
                  />
                </div>

                <div className="lg:col-span-2">
                  <Label htmlFor="image">Image URL</Label>
                  <Input
                    id="image"
                    value={formData.image}
                    onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                    placeholder="/images/article-image.jpg"
                  />
                  {formData.image && (
                    <div className="mt-2 border rounded-lg overflow-hidden">
                      <img 
                        src={formData.image} 
                        alt="Preview" 
                        className="w-full h-48 object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = 'https://placehold.co/800x400?text=Image+Not+Found';
                        }}
                      />
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-6">
                  <div className="flex items-center gap-2">
                    <Switch
                      id="published"
                      checked={formData.published}
                      onCheckedChange={(checked) => setFormData({ ...formData, published: checked })}
                    />
                    <Label htmlFor="published">Published</Label>
                  </div>

                  <div className="flex items-center gap-2">
                    <Switch
                      id="featured"
                      checked={formData.featured}
                      onCheckedChange={(checked) => setFormData({ ...formData, featured: checked })}
                    />
                    <Label htmlFor="featured">Featured</Label>
                  </div>
                </div>
              </div>

              <div className="flex gap-2 pt-4">
                <Button type="submit">
                  {editingId ? 'Update Article' : 'Create Article'}
                </Button>
                {editingId && (
                  <Button type="button" variant="outline" onClick={resetForm}>
                    Cancel
                  </Button>
                )}
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Articles List with Filters */}
        <Card>
          <CardHeader>
            <CardTitle>All Articles</CardTitle>
            <CardDescription>Manage and organize your published content</CardDescription>
          </CardHeader>
          <CardContent>
            {/* Filters */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
              <div className="md:col-span-2">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search articles..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
              <Select value={filterCategory} onValueChange={setFilterCategory}>
                <SelectTrigger>
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  <SelectItem value="World">World</SelectItem>
                  <SelectItem value="Technology">Technology</SelectItem>
                  <SelectItem value="Sports">Sports</SelectItem>
                  <SelectItem value="Business">Business</SelectItem>
                  <SelectItem value="Entertainment">Entertainment</SelectItem>
                  <SelectItem value="Environment">Environment</SelectItem>
                  <SelectItem value="Health">Health</SelectItem>
                  <SelectItem value="Politics">Politics</SelectItem>
                </SelectContent>
              </Select>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger>
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="published">Published</SelectItem>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="featured">Featured</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Bulk Actions */}
            {selectedArticles.length > 0 && (
              <div className="flex items-center gap-2 mb-4 p-4 bg-muted rounded-lg">
                <span className="text-sm font-medium">{selectedArticles.length} selected</span>
                <Button size="sm" variant="outline" onClick={handleBulkPublish}>
                  Publish Selected
                </Button>
                <Button size="sm" variant="destructive" onClick={handleBulkDelete}>
                  Delete Selected
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setSelectedArticles([])}>
                  Clear Selection
                </Button>
              </div>
            )}

            {/* Sort Options */}
            <div className="flex items-center gap-2 mb-4">
              <span className="text-sm text-muted-foreground">Sort by:</span>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="date">Date (Newest)</SelectItem>
                  <SelectItem value="views">Views (Highest)</SelectItem>
                  <SelectItem value="title">Title (A-Z)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Articles List */}
            <div className="space-y-4">
              {filteredArticles.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No articles found matching your filters</p>
                </div>
              ) : (
                filteredArticles.map((article) => (
                  <div
                    key={article.id}
                    className={`flex items-start gap-4 p-4 border rounded-lg hover:bg-muted/50 transition-colors ${
                      selectedArticles.includes(article.id) ? 'bg-muted border-primary' : ''
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={selectedArticles.includes(article.id)}
                      onChange={() => toggleArticleSelection(article.id)}
                      className="mt-1"
                    />
                    {article.image && (
                      <img
                        src={article.image}
                        alt={article.title}
                        className="w-24 h-24 object-cover rounded"
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = 'none';
                        }}
                      />
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2 flex-wrap">
                        <h3 className="font-semibold">{article.title}</h3>
                        {article.featured && <Badge variant="default">Featured</Badge>}
                        {!article.published && <Badge variant="secondary">Draft</Badge>}
                      </div>
                      <p className="text-sm text-muted-foreground mb-2 line-clamp-2">
                        {article.description}
                      </p>
                      <div className="flex items-center gap-4 text-xs text-muted-foreground flex-wrap">
                        <span className="bg-muted px-2 py-1 rounded">{article.category}</span>
                        <span>{article.author}</span>
                        <span className="flex items-center gap-1">
                          <Eye className="h-3 w-3" />
                          {article.views.toLocaleString()}
                        </span>
                        <span>{new Date(article.date).toLocaleDateString()}</span>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleEdit(article)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => handleDelete(article.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* Storage Info */}
        <Card className="mt-8">
          <CardHeader>
            <CardTitle className="text-sm font-medium">Data Storage Information</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              This application uses <strong>browser localStorage</strong> for data persistence. 
              LocalStorage provides a simple, client-side storage solution similar to SQLite but running in your browser. 
              All data is stored locally on your device and persists between sessions.
            </p>
            <p className="text-sm text-muted-foreground mt-2">
              <strong>Note:</strong> For a production news platform with SQLite or PostgreSQL database, 
              you would need a backend server. This demo uses localStorage to provide full functionality 
              without requiring external infrastructure.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}