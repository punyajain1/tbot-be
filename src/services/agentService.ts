import tradingAgent from '../agents/tradingAgent';
import prisma from '../db';
import priceService from './priceService';
import logger from '../utils/logger';

class AgentService {
  async analyzeSymbol(symbol: string, userId: string = 'default_user'): Promise<any> {
    try {
      // Get user portfolio context
      const portfolio = await prisma.portfolio.findMany({
        where: { userId },
      });

      // Get current price
      const currentPrice = await priceService.getCurrentPrice(symbol);

      // Run agent analysis
      const analysis = await tradingAgent.analyze(symbol, portfolio);

      // Save recommendation to database
      if (currentPrice) {
        await prisma.agentRecommendation.create({
          data: {
            symbol,
            action: analysis.action,
            confidence: analysis.confidence,
            reasoning: analysis.reasoning,
            riskLevel: analysis.riskLevel,
            timeframe: analysis.timeframe,
            priceAtRecommendation: currentPrice.price,
          },
        });
      }

      return {
        symbol,
        currentPrice: currentPrice?.price,
        recommendation: analysis,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      logger.error('Error in analyzeSymbol:', error);
      throw error;
    }
  }

  async chat(message: string, context?: any): Promise<string> {
    try {
      return await tradingAgent.chat(message, context);
    } catch (error) {
      logger.error('Error in chat:', error);
      throw error;
    }
  }

  async getRecentRecommendations(symbol?: string, limit: number = 10): Promise<any[]> {
    const where = symbol ? { symbol: symbol.toUpperCase() } : {};
    
    return prisma.agentRecommendation.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }
}

export default new AgentService();
