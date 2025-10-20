import axios from 'axios';
import prisma from '../db';
import logger from '../utils/logger';
import { cache } from '../utils/cache';

interface SentimentResult {
  label: string;
  score: number;
}

class SentimentService {
  private apiKey: string;
  private apiUrl = 'https://api-inference.huggingface.co/models/ProsusAI/finbert';

  constructor() {
    this.apiKey = process.env.HUGGINGFACE_API_KEY || '';
  }

  // Analyze sentiment using Hugging Face
  async analyzeSentiment(text: string): Promise<SentimentResult | null> {
    const cacheKey = `sentiment:${text.substring(0, 50)}`;
    const cached = cache.get<SentimentResult>(cacheKey);
    if (cached) return cached;

    try {
      const response = await axios.post(
        this.apiUrl,
        { inputs: text },
        {
          headers: {
            Authorization: `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json',
          },
        }
      );

      const results = response.data[0];
      if (!results || results.length === 0) return null;

      // Get the highest confidence result
      const sentiment = results.reduce((prev: any, current: any) =>
        current.score > prev.score ? current : prev
      );

      const result: SentimentResult = {
        label: sentiment.label.toLowerCase(),
        score: sentiment.score,
      };

      cache.set(cacheKey, result, 86400); // Cache for 24 hours
      return result;
    } catch (error) {
      logger.error('Error analyzing sentiment:', error);
      return null;
    }
  }

  // Update sentiment for news article
  async updateNewsSentiment(newsId: string): Promise<void> {
    try {
      const article = await prisma.newsArticle.findUnique({
        where: { id: newsId },
      });

      if (!article) return;

      const text = `${article.title}. ${article.description || ''}`;
      const sentiment = await this.analyzeSentiment(text);

      if (sentiment) {
        await prisma.newsArticle.update({
          where: { id: newsId },
          data: {
            sentimentLabel: sentiment.label,
            sentimentScore: sentiment.score,
          },
        });
      }
    } catch (error) {
      logger.error('Error updating news sentiment:', error);
    }
  }

  // Process all pending sentiments
  async processAllPendingSentiments(): Promise<void> {
    logger.info('Processing pending sentiments...');
    const articles = await prisma.newsArticle.findMany({
      where: {
        sentimentLabel: null,
      },
      take: 10, // Process 10 at a time to avoid rate limits
    });

    for (const article of articles) {
      await this.updateNewsSentiment(article.id);
      // Small delay to avoid rate limiting
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }

    logger.info(`Processed sentiments for ${articles.length} articles`);
  }

  // Get sentiment summary for symbol
  async getSentimentSummary(symbol: string): Promise<any> {
    const articles = await prisma.newsArticle.findMany({
      where: {
        symbols: { has: symbol },
        sentimentLabel: { not: null },
      },
      orderBy: { publishedAt: 'desc' },
      take: 20,
    });

    const sentimentCounts = {
      positive: 0,
      negative: 0,
      neutral: 0,
    };

    let avgScore = 0;

    articles.forEach((article) => {
      if (article.sentimentLabel) {
        sentimentCounts[article.sentimentLabel as keyof typeof sentimentCounts]++;
        avgScore += article.sentimentScore || 0;
      }
    });

    return {
      total: articles.length,
      counts: sentimentCounts,
      averageScore: articles.length > 0 ? avgScore / articles.length : 0,
      recentArticles: articles.slice(0, 5).map((a) => ({
        title: a.title,
        sentiment: a.sentimentLabel,
        score: a.sentimentScore,
        publishedAt: a.publishedAt,
      })),
    };
  }
}

export default new SentimentService();
