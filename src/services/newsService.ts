import axios from 'axios';
import prisma from '../db';
import logger from '../utils/logger';
import { CRYPTO_SYMBOLS, METAL_SYMBOLS, STOCK_SYMBOLS } from '../utils/constants';

interface NewsArticleData {
  title: string;
  description?: string;
  content?: string;
  url: string;
  source: string;
  publishedAt: Date;
  symbols: string[];
}

class NewsService {
  private apiKey: string;
  private baseUrl = 'https://newsapi.org/v2';

  constructor() {
    this.apiKey = process.env.NEWSAPI_KEY || '';
  }

  // Fetch crypto news
  async fetchCryptoNews(): Promise<NewsArticleData[]> {
    const cryptoNames = CRYPTO_SYMBOLS.map((s) => s.name).join(' OR ');
    const query = `(${cryptoNames}) OR cryptocurrency OR crypto`;

    return this.fetchNews(query, 'crypto');
  }

  // Fetch metals news
  async fetchMetalsNews(): Promise<NewsArticleData[]> {
    const query = 'gold OR silver OR platinum OR palladium OR precious metals';
    return this.fetchNews(query, 'metals');
  }

  // Fetch news for a specific symbol (crypto, metal, or stock)
  async fetchNewsForSymbol(
    symbol: string,
    assetType?: 'crypto' | 'metal' | 'stock'
  ): Promise<{ count: number; message: string }> {
    try {
      // Auto-detect asset type if not provided
      let detectedType = assetType;
      let searchQuery = '';

      if (!detectedType) {
        const cryptoSymbol = CRYPTO_SYMBOLS.find((s) => s.symbol === symbol);
        const metalSymbol = METAL_SYMBOLS.find((s) => s.symbol === symbol);
        const stockSymbol = STOCK_SYMBOLS.find((s) => s.symbol === symbol);

        if (cryptoSymbol) {
          detectedType = 'crypto';
        } else if (metalSymbol) {
          detectedType = 'metal';
        } else if (stockSymbol) {
          detectedType = 'stock';
        } else {
          // Default to stock for unknown symbols
          detectedType = 'stock';
        }
      }

      // Build search query based on asset type
      if (detectedType === 'crypto') {
        const cryptoSymbol = CRYPTO_SYMBOLS.find((s) => s.symbol === symbol);
        searchQuery = cryptoSymbol
          ? `${cryptoSymbol.name} OR ${symbol} cryptocurrency`
          : `${symbol} cryptocurrency`;
      } else if (detectedType === 'metal') {
        const metalSymbol = METAL_SYMBOLS.find((s) => s.symbol === symbol);
        searchQuery = metalSymbol
          ? `${metalSymbol.name} precious metal OR ${metalSymbol.name} price`
          : `${symbol} precious metal`;
      } else {
        // Stock
        const stockSymbol = STOCK_SYMBOLS.find((s) => s.symbol === symbol);
        searchQuery = stockSymbol
          ? `${stockSymbol.name} OR ${symbol} stock`
          : `${symbol} stock OR ${symbol} shares OR ${symbol} company`;
      }

      logger.info(`Fetching news for ${symbol} (${detectedType}): ${searchQuery}`);

      const articles = await this.fetchNews(searchQuery, detectedType);
      
      // Tag articles with the symbol
      const taggedArticles = articles.map((article) => ({
        ...article,
        symbols: Array.from(new Set([symbol, ...article.symbols])),
      }));

      // Save articles to database
      await Promise.all(taggedArticles.map((news) => this.saveNews(news)));

      return {
        count: taggedArticles.length,
        message: `Successfully fetched ${taggedArticles.length} articles for ${symbol} (${detectedType})`,
      };
    } catch (error) {
      logger.error(`Error fetching news for symbol ${symbol}:`, error);
      return {
        count: 0,
        message: `Failed to fetch news for ${symbol}`,
      };
    }
  }

  // Generic news fetcher
  private async fetchNews(query: string, category: string): Promise<NewsArticleData[]> {
    try {
      const response = await axios.get(`${this.baseUrl}/everything`, {
        params: {
          q: query,
          apiKey: this.apiKey,
          language: 'en',
          sortBy: 'publishedAt',
          pageSize: 20,
        },
      });

      const articles = response.data.articles || [];
      return articles.map((article: any) => ({
        title: article.title,
        description: article.description,
        content: article.content,
        url: article.url,
        source: article.source.name,
        publishedAt: new Date(article.publishedAt),
        symbols: this.extractSymbols(article.title + ' ' + (article.description || ''), category),
      }));
    } catch (error) {
      logger.error(`Error fetching ${category} news:`, error);
      return [];
    }
  }

  // Extract relevant symbols from text
  private extractSymbols(text: string, category: string): string[] {
    const symbols: string[] = [];
    const lowerText = text.toLowerCase();

    if (category === 'crypto') {
      CRYPTO_SYMBOLS.forEach((s) => {
        if (lowerText.includes(s.name.toLowerCase()) || lowerText.includes(s.symbol.toLowerCase())) {
          symbols.push(s.symbol);
        }
      });
    } else if (category === 'metal') {
      METAL_SYMBOLS.forEach((s) => {
        if (lowerText.includes(s.name.toLowerCase())) {
          symbols.push(s.symbol);
        }
      });
    } else if (category === 'stock') {
      // For stocks, we'll extract symbols that appear in the text
      // This is a basic implementation - you might want to enhance this
      const words = text.split(/\s+/);
      words.forEach((word) => {
        const cleanWord = word.replace(/[^a-z0-9]/gi, '').toUpperCase();
        if (cleanWord.length >= 1 && cleanWord.length <= 5 && /^[A-Z]+$/.test(cleanWord)) {
          symbols.push(cleanWord);
        }
      });
    }

    return [...new Set(symbols)]; // Remove duplicates
  }

  // Save news to database
  async saveNews(newsData: NewsArticleData): Promise<void> {
    try {
      await prisma.newsArticle.create({
        data: {
          title: newsData.title,
          description: newsData.description,
          content: newsData.content,
          url: newsData.url,
          source: newsData.source,
          publishedAt: newsData.publishedAt,
          symbols: newsData.symbols,
        },
      });
    } catch (error: any) {
      // Ignore duplicate errors
      if (!error.message?.includes('Unique constraint')) {
        logger.error('Error saving news:', error);
      }
    }
  }

  // Get news for specific symbol
  async getNewsBySymbol(symbol: string, limit: number = 10): Promise<any[]> {
    return prisma.newsArticle.findMany({
      where: {
        symbols: {
          has: symbol,
        },
      },
      orderBy: { publishedAt: 'desc' },
      take: limit,
    });
  }

  // Get news by category
  async getNewsByCategory(category: 'crypto' | 'metals', limit: number = 20): Promise<any[]> {
    const symbols = category === 'crypto'
      ? CRYPTO_SYMBOLS.map((s) => s.symbol)
      : METAL_SYMBOLS.map((s) => s.symbol);

    return prisma.newsArticle.findMany({
      where: {
        symbols: {
          hasSome: symbols,
        },
      },
      orderBy: { publishedAt: 'desc' },
      take: limit,
    });
  }

  // Update all news (for background job)
  async updateAllNews(): Promise<void> {
    logger.info('Fetching latest news...');
    const cryptoNews = await this.fetchCryptoNews();
    const metalsNews = await this.fetchMetalsNews();

    const allNews = [...cryptoNews, ...metalsNews];
    await Promise.all(allNews.map((news) => this.saveNews(news)));
    logger.info(`Fetched ${allNews.length} news articles`);
  }
}

export default new NewsService();
