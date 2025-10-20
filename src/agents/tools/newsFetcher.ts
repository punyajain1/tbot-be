import { DynamicStructuredTool } from '@langchain/core/tools';
import { z } from 'zod';
import newsService from '../../services/newsService';
import sentimentService from '../../services/sentimentService';

export const newsFetcherTool = new DynamicStructuredTool({
  name: 'news_fetcher',
  description: 'Fetches recent and top news articles for any cryptocurrency, metal, or stock symbol with sentiment analysis. Returns the top 10 most recent articles by default.',
  schema: z.object({
    symbol: z.string().describe('The symbol to fetch news for (e.g., BTC for Bitcoin, ETH for Ethereum, XAU for Gold, AAPL for Apple stock, TSLA for Tesla stock)'),
    limit: z.number().optional().describe('Number of top recent articles to fetch (default: 10, max: 50)'),
  }),
  func: async ({ symbol, limit = 10 }) => {
    // Ensure limit is between 1 and 50
    const articleLimit = Math.min(Math.max(limit, 1), 50);
    
    const news = await newsService.getNewsBySymbol(symbol.toUpperCase(), articleLimit);
    
    if (!news || news.length === 0) {
      return `No recent news found for ${symbol}. Try fetching news for this symbol first by using the update_news tool.`;
    }

    const articles = news.map((article) => ({
      title: article.title,
      source: article.source,
      sentiment: article.sentimentLabel || 'unknown',
      sentimentScore: article.sentimentScore,
      publishedAt: article.publishedAt,
      url: article.url,
    }));

    return JSON.stringify({
      symbol: symbol.toUpperCase(),
      totalArticles: articles.length,
      articles,
      summary: `Found ${articles.length} recent news articles for ${symbol.toUpperCase()}`,
    }, null, 2);
  },
});

export const sentimentAnalysisTool = new DynamicStructuredTool({
  name: 'sentiment_analyzer',
  description: 'Analyzes overall sentiment for any cryptocurrency, metal, or stock symbol based on recent news articles',
  schema: z.object({
    symbol: z.string().describe('The symbol to analyze sentiment for (e.g., BTC, ETH, XAU, AAPL, TSLA)'),
  }),
  func: async ({ symbol }) => {
    const summary = await sentimentService.getSentimentSummary(symbol.toUpperCase());
    return JSON.stringify(summary, null, 2);
  },
});

export const updateNewsTool = new DynamicStructuredTool({
  name: 'update_news',
  description: 'Fetches and updates the latest news for a specific symbol (crypto, metal, or stock). Use this before fetching news if no articles are found.',
  schema: z.object({
    symbol: z.string().describe('The symbol to fetch news for (e.g., BTC, ETH, XAU, AAPL, TSLA)'),
    assetType: z.enum(['crypto', 'metal', 'stock']).optional().describe('The type of asset (crypto, metal, or stock). If not provided, it will be auto-detected.'),
  }),
  func: async ({ symbol, assetType }) => {
    const result = await newsService.fetchNewsForSymbol(symbol.toUpperCase(), assetType);
    return JSON.stringify({
      symbol: symbol.toUpperCase(),
      articlesFetched: result.count,
      message: result.message,
    }, null, 2);
  },
});
