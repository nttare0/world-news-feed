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

// Default articles with current 2025 news topics
const defaultArticles: NewsArticle[] = [
  {
    id: '1',
    title: 'Global Summit Reaches Historic Climate Agreement',
    description: 'World leaders unite in unprecedented commitment to reduce emissions and combat climate change.',
    content: 'In a groundbreaking moment for international cooperation, world leaders from over 150 countries have reached a historic climate agreement at the Global Summit. The agreement sets ambitious targets for reducing carbon emissions by 50% by 2030 and achieving net-zero emissions by 2050. This landmark decision marks a turning point in the fight against climate change, with developed nations pledging $100 billion annually to support developing countries in their transition to renewable energy. The summit also established new frameworks for carbon trading and renewable energy investment.',
    category: 'World',
    author: 'Sarah Johnson',
    authorBio: 'Sarah Johnson is an award-winning environmental journalist with over 15 years of experience covering climate change and international policy.',
    time: '2 hours ago',
    date: new Date().toISOString(),
    image: '/images/world-summit.jpg',
    featured: true,
    views: 15420,
    published: true
  },
  {
    id: '2',
    title: 'AI Revolution: New Technology Transforms Healthcare Diagnostics',
    description: 'Breakthrough artificial intelligence system can detect diseases with 99% accuracy, revolutionizing medical care.',
    content: 'Medical researchers have developed a revolutionary AI system that can detect over 50 different diseases with unprecedented accuracy. The technology uses advanced machine learning algorithms to analyze medical imaging, blood work, and patient histories to provide early detection and diagnosis recommendations. Clinical trials show the system outperforms traditional diagnostic methods in speed and accuracy, potentially saving thousands of lives through early intervention.',
    category: 'Technology',
    author: 'Dr. Michael Chen',
    authorBio: 'Dr. Michael Chen is a leading expert in medical AI and has published over 100 papers on machine learning in healthcare.',
    time: '4 hours ago',
    date: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
    image: '/images/tech-ai-healthcare.jpg',
    views: 12890,
    published: true
  },
  {
    id: '3',
    title: 'Olympic Games 2025: Records Shattered in Opening Week',
    description: 'Athletes break multiple world records in stunning displays of human achievement and determination.',
    content: 'The 2025 Olympic Games have kicked off with an explosive first week, featuring record-breaking performances across multiple disciplines. From swimming to track and field, athletes have pushed the boundaries of human capability, setting new benchmarks for excellence. The games have also showcased remarkable technological innovations in sports equipment and training methods that are helping athletes achieve new heights.',
    category: 'Sports',
    author: 'Emma Rodriguez',
    authorBio: 'Emma Rodriguez is a veteran sports journalist covering Olympic games and international athletics for 20 years.',
    time: '6 hours ago',
    date: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
    image: '/images/olympics-2025.jpg',
    views: 18750,
    published: true
  },
  {
    id: '4',
    title: 'Stock Markets Reach All-Time Highs Amid Economic Recovery',
    description: 'Global markets surge as economy shows strong signs of post-pandemic recovery and sustained growth.',
    content: 'Financial markets worldwide are celebrating as major stock indices reach unprecedented levels, driven by strong corporate earnings and positive economic indicators. The recovery has exceeded economists\' expectations, with unemployment falling to historic lows and consumer confidence rising. Tech stocks led the rally, with AI and renewable energy companies showing particularly strong performance.',
    category: 'Business',
    author: 'David Williams',
    authorBio: 'David Williams is a financial analyst and business reporter specializing in market trends and economic policy.',
    time: '8 hours ago',
    date: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString(),
    image: '/images/stock-market.jpg',
    views: 9340,
    published: true
  },
  {
    id: '5',
    title: 'Hollywood Stars Unite for Charity Gala',
    description: 'A-list celebrities raise millions for children\'s education at star-studded fundraising event.',
    content: 'The entertainment industry\'s biggest names gathered last night for an exclusive charity gala that raised over $50 million for educational programs in underserved communities. The event featured performances from top artists and passionate speeches about the importance of education. Several major studios also announced new scholarship programs and educational initiatives.',
    category: 'Entertainment',
    author: 'Jessica Martinez',
    authorBio: 'Jessica Martinez covers entertainment news and celebrity culture for major media outlets worldwide.',
    time: '10 hours ago',
    date: new Date(Date.now() - 10 * 60 * 60 * 1000).toISOString(),
    image: '/images/entertainment-gala.jpg',
    views: 11250,
    published: true
  },
  {
    id: '6',
    title: 'Renewable Energy Surpasses Fossil Fuels for First Time',
    description: 'Historic milestone as clean energy generation exceeds traditional power sources globally.',
    content: 'In a historic achievement for environmental sustainability, renewable energy sources have surpassed fossil fuels in global electricity generation for the first time. Wind, solar, and hydroelectric power now account for 51% of the world\'s energy production, marking a crucial turning point in the fight against climate change. This transition is expected to accelerate with new battery storage technologies and government incentives.',
    category: 'Environment',
    author: 'Robert Green',
    authorBio: 'Robert Green is an environmental correspondent covering clean energy and sustainability initiatives.',
    time: '12 hours ago',
    date: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(),
    image: '/images/renewable-energy.jpg',
    views: 14680,
    published: true
  },
  {
    id: '7',
    title: 'Medical Breakthrough: New Gene Therapy Cures Rare Disease',
    description: 'Innovative gene therapy offers hope to thousands of patients worldwide with 100% success rate.',
    content: 'Medical researchers have announced a groundbreaking treatment that successfully cures a rare genetic disorder that has plagued families for generations. The gene therapy approach has shown 100% success rate in clinical trials and is now being fast-tracked for regulatory approval. This breakthrough opens doors for treating other genetic disorders using similar techniques.',
    category: 'Health',
    author: 'Dr. Amanda Lee',
    authorBio: 'Dr. Amanda Lee is a medical researcher and science writer specializing in genetic medicine and breakthrough treatments.',
    time: '14 hours ago',
    date: new Date(Date.now() - 14 * 60 * 60 * 1000).toISOString(),
    image: '/images/medical-breakthrough.jpg',
    views: 13420,
    published: true
  },
  {
    id: '8',
    title: 'Election 2025: Record Voter Turnout Expected',
    description: 'Political analysts predict highest participation in decades as citizens engage with democratic process.',
    content: 'With election day approaching, early voting numbers suggest record-breaking participation across the country. Political engagement has reached unprecedented levels, with young voters leading the charge in what many are calling a pivotal moment for democracy. New digital voting technologies are also making participation more accessible than ever.',
    category: 'Politics',
    author: 'Thomas Anderson',
    authorBio: 'Thomas Anderson is a political correspondent covering elections and government policy for over 15 years.',
    time: '16 hours ago',
    date: new Date(Date.now() - 16 * 60 * 60 * 1000).toISOString(),
    image: '/images/election-2025.jpg',
    views: 16890,
    published: true
  },
  {
    id: '9',
    title: 'Quantum Computing Breakthrough Promises Revolutionary Applications',
    description: 'Scientists achieve quantum supremacy milestone that could transform computing forever.',
    content: 'Researchers have achieved a major breakthrough in quantum computing, demonstrating quantum supremacy in solving complex problems that would take traditional computers thousands of years. This advancement promises revolutionary applications in drug discovery, cryptography, and artificial intelligence. Major tech companies are now racing to commercialize quantum technology.',
    category: 'Technology',
    author: 'Dr. Lisa Wang',
    authorBio: 'Dr. Lisa Wang is a quantum physicist and technology writer explaining cutting-edge science to the public.',
    time: '18 hours ago',
    date: new Date(Date.now() - 18 * 60 * 60 * 1000).toISOString(),
    image: '/images/quantum-computing.jpg',
    views: 10230,
    published: true
  },
  {
    id: '10',
    title: 'Mars Mission: NASA Announces Manned Mission Timeline',
    description: 'Space agency reveals ambitious plans to send humans to Mars by 2030 with new propulsion technology.',
    content: 'NASA has announced detailed plans for the first manned mission to Mars, scheduled for 2030. The mission will utilize breakthrough propulsion technology and life support systems developed over the past decade. This historic endeavor represents humanity\'s greatest space exploration achievement and could establish the foundation for permanent human presence on Mars.',
    category: 'World',
    author: 'Commander James Mitchell',
    authorBio: 'Commander James Mitchell is a former astronaut and aerospace correspondent covering space exploration.',
    time: '20 hours ago',
    date: new Date(Date.now() - 20 * 60 * 60 * 1000).toISOString(),
    image: '/images/space-mission.jpg',
    views: 19450,
    published: true
  },
  {
    id: '11',
    title: 'Cybersecurity Alert: Major Firms Strengthen Digital Defenses',
    description: 'Global corporations invest billions in security infrastructure following recent cyber threats.',
    content: 'In response to escalating cyber threats, major corporations worldwide are investing record amounts in cybersecurity infrastructure. New AI-powered defense systems are being deployed to protect critical data and systems. Industry leaders emphasize that cybersecurity is now a top priority as digital transformation accelerates across all sectors.',
    category: 'Technology',
    author: 'Marcus Johnson',
    authorBio: 'Marcus Johnson is a cybersecurity expert and journalist covering digital security and privacy issues.',
    time: '22 hours ago',
    date: new Date(Date.now() - 22 * 60 * 60 * 1000).toISOString(),
    image: '/images/cybersecurity.jpg',
    views: 8920,
    published: true
  },
  {
    id: '12',
    title: 'Electric Vehicle Sales Surge to Record Highs in 2025',
    description: 'EV adoption accelerates globally as prices drop and charging infrastructure expands rapidly.',
    content: 'Electric vehicle sales have reached unprecedented levels in 2025, with EVs now accounting for over 40% of new car sales globally. Declining battery costs and expanded charging infrastructure have made electric vehicles more accessible than ever. Major automakers are announcing the phase-out of gasoline vehicles, signaling a complete industry transformation.',
    category: 'Business',
    author: 'Rachel Thompson',
    authorBio: 'Rachel Thompson covers automotive industry trends and sustainable transportation solutions.',
    time: '1 day ago',
    date: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    image: '/images/electric-vehicles.jpg',
    views: 12670,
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
