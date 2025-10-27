export interface NewsArticle {
  id: string;
  title: string;
  description: string;
  content: string;
  category: string;
  author: string;
  authorBio?: string;
  time: string;
  date: string;
  image: string;
  featured?: boolean;
  views: number;
  published: boolean;
}

const STORAGE_KEY = 'ubuntu_news_articles';
const ADMIN_KEY = 'ubuntu_news_admin';

// Default articles
const defaultArticles: NewsArticle[] = [
  {
    id: '1',
    title: 'Global Summit Reaches Historic Climate Agreement',
    description: 'World leaders unite in unprecedented commitment to reduce emissions and combat climate change.',
    content: 'In a groundbreaking moment for international cooperation, world leaders from over 150 countries have reached a historic climate agreement at the Global Summit. The agreement sets ambitious targets for reducing carbon emissions by 50% by 2030 and achieving net-zero emissions by 2050. This landmark decision marks a turning point in the fight against climate change, with developed nations pledging $100 billion annually to support developing countries in their transition to renewable energy.',
    category: 'World',
    author: 'Sarah Johnson',
    authorBio: 'Sarah Johnson is an award-winning environmental journalist with over 15 years of experience covering climate change and international policy.',
    time: '2 hours ago',
    date: new Date().toISOString(),
    image: '/src/assets/world-summit.jpg',
    featured: true,
    views: 15420,
    published: true
  },
  {
    id: '2',
    title: 'AI Revolution: New Technology Transforms Healthcare',
    description: 'Breakthrough artificial intelligence system can detect diseases with 99% accuracy.',
    content: 'Medical researchers have developed a revolutionary AI system that can detect over 50 different diseases with unprecedented accuracy. The technology uses advanced machine learning algorithms to analyze medical imaging, blood work, and patient histories to provide early detection and diagnosis recommendations.',
    category: 'Technology',
    author: 'Michael Chen',
    time: '4 hours ago',
    date: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
    image: '/src/assets/tech-innovation.jpg',
    views: 12890,
    published: true
  },
  {
    id: '3',
    title: 'Olympic Games 2025: Records Shattered in Opening Week',
    description: 'Athletes break multiple world records in stunning displays of human achievement.',
    content: 'The 2025 Olympic Games have kicked off with an explosive first week, featuring record-breaking performances across multiple disciplines. From swimming to track and field, athletes have pushed the boundaries of human capability, setting new benchmarks for excellence.',
    category: 'Sports',
    author: 'Emma Rodriguez',
    time: '6 hours ago',
    date: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
    image: '/src/assets/olympics-sports.jpg',
    views: 18750,
    published: true
  },
  {
    id: '4',
    title: 'Stock Markets Reach All-Time Highs Amid Economic Recovery',
    description: 'Global markets surge as economy shows strong signs of post-pandemic recovery.',
    content: 'Financial markets worldwide are celebrating as major stock indices reach unprecedented levels, driven by strong corporate earnings and positive economic indicators. The recovery has exceeded economists\' expectations, with unemployment falling and consumer confidence rising.',
    category: 'Business',
    author: 'David Williams',
    time: '8 hours ago',
    date: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString(),
    image: '/src/assets/business-finance.jpg',
    views: 9340,
    published: true
  },
  {
    id: '5',
    title: 'Hollywood Stars Unite for Charity Gala',
    description: 'A-list celebrities raise millions for children\'s education at star-studded event.',
    content: 'The entertainment industry\'s biggest names gathered last night for an exclusive charity gala that raised over $50 million for educational programs in underserved communities. The event featured performances from top artists and passionate speeches about the importance of education.',
    category: 'Entertainment',
    author: 'Jessica Martinez',
    time: '10 hours ago',
    date: new Date(Date.now() - 10 * 60 * 60 * 1000).toISOString(),
    image: '/src/assets/entertainment.jpg',
    views: 11250,
    published: true
  },
  {
    id: '6',
    title: 'Renewable Energy Surpasses Fossil Fuels for First Time',
    description: 'Historic milestone as clean energy generation exceeds traditional power sources globally.',
    content: 'In a historic achievement for environmental sustainability, renewable energy sources have surpassed fossil fuels in global electricity generation for the first time. Wind, solar, and hydroelectric power now account for 51% of the world\'s energy production, marking a crucial turning point in the fight against climate change.',
    category: 'Environment',
    author: 'Robert Green',
    time: '12 hours ago',
    date: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(),
    image: '/src/assets/environment.jpg',
    views: 14680,
    published: true
  },
  {
    id: '7',
    title: 'Medical Breakthrough: New Treatment Cures Rare Disease',
    description: 'Innovative gene therapy offers hope to thousands of patients worldwide.',
    content: 'Medical researchers have announced a groundbreaking treatment that successfully cures a rare genetic disorder that has plagued families for generations. The gene therapy approach has shown 100% success rate in clinical trials and is now being fast-tracked for regulatory approval.',
    category: 'Health',
    author: 'Dr. Amanda Lee',
    time: '14 hours ago',
    date: new Date(Date.now() - 14 * 60 * 60 * 1000).toISOString(),
    image: '/src/assets/health-medical.jpg',
    views: 13420,
    published: true
  },
  {
    id: '8',
    title: 'Election 2025: Record Voter Turnout Expected',
    description: 'Political analysts predict highest participation in decades as citizens engage with democratic process.',
    content: 'With election day approaching, early voting numbers suggest record-breaking participation across the country. Political engagement has reached unprecedented levels, with young voters leading the charge in what many are calling a pivotal moment for democracy.',
    category: 'Politics',
    author: 'Thomas Anderson',
    time: '16 hours ago',
    date: new Date(Date.now() - 16 * 60 * 60 * 1000).toISOString(),
    image: '/src/assets/politics-news.jpg',
    views: 16890,
    published: true
  }
];

// Initialize storage with default articles if empty
const initializeStorage = () => {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultArticles));
  }
};

// Admin authentication (simple client-side for demo)
export const adminAuth = {
  login: (password: string): boolean => {
    const correctPassword = 'admin123'; // In production, use proper authentication
    if (password === correctPassword) {
      localStorage.setItem(ADMIN_KEY, 'true');
      return true;
    }
    return false;
  },
  
  logout: () => {
    localStorage.removeItem(ADMIN_KEY);
  },
  
  isAuthenticated: (): boolean => {
    return localStorage.getItem(ADMIN_KEY) === 'true';
  }
};

// CRUD operations
export const newsService = {
  // Get all articles
  getAllArticles: (): NewsArticle[] => {
    initializeStorage();
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  },

  // Get published articles only
  getPublishedArticles: (): NewsArticle[] => {
    return newsService.getAllArticles().filter(article => article.published);
  },

  // Get article by ID
  getArticleById: (id: string): NewsArticle | undefined => {
    const articles = newsService.getAllArticles();
    return articles.find(article => article.id === id);
  },

  // Get articles by category
  getArticlesByCategory: (category: string): NewsArticle[] => {
    return newsService.getPublishedArticles().filter(
      article => article.category.toLowerCase() === category.toLowerCase()
    );
  },

  // Get featured articles
  getFeaturedArticles: (): NewsArticle[] => {
    return newsService.getPublishedArticles().filter(article => article.featured);
  },

  // Get top articles by views
  getTopArticles: (limit: number = 5): NewsArticle[] => {
    return newsService.getPublishedArticles()
      .sort((a, b) => b.views - a.views)
      .slice(0, limit);
  },

  // Create new article
  createArticle: (article: Omit<NewsArticle, 'id' | 'views'>): NewsArticle => {
    const articles = newsService.getAllArticles();
    const newArticle: NewsArticle = {
      ...article,
      id: Date.now().toString(),
      views: 0
    };
    articles.push(newArticle);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(articles));
    return newArticle;
  },

  // Update article
  updateArticle: (id: string, updates: Partial<NewsArticle>): NewsArticle | null => {
    const articles = newsService.getAllArticles();
    const index = articles.findIndex(article => article.id === id);
    if (index !== -1) {
      articles[index] = { ...articles[index], ...updates };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(articles));
      return articles[index];
    }
    return null;
  },

  // Delete article
  deleteArticle: (id: string): boolean => {
    const articles = newsService.getAllArticles();
    const filtered = articles.filter(article => article.id !== id);
    if (filtered.length < articles.length) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
      return true;
    }
    return false;
  },

  // Increment views
  incrementViews: (id: string): void => {
    const article = newsService.getArticleById(id);
    if (article) {
      newsService.updateArticle(id, { views: article.views + 1 });
    }
  }
};
