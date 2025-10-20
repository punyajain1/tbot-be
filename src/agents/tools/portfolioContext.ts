import { DynamicStructuredTool } from '@langchain/core/tools';
import { z } from 'zod';
import prisma from '../../db';

export const portfolioContextTool = new DynamicStructuredTool({
  name: 'portfolio_context',
  description: 'Gets user portfolio holdings and positions for context',
  schema: z.object({
    userId: z.string().optional().describe('User ID (defaults to default_user)'),
  }),
  func: async ({ userId = 'default_user' }) => {
    const holdings = await prisma.portfolio.findMany({
      where: { userId },
    });

    if (!holdings || holdings.length === 0) {
      return 'User has no holdings in portfolio';
    }

    const portfolioData = holdings.map((holding) => ({
      symbol: holding.symbol,
      quantity: holding.quantity,
      avgPrice: holding.avgPrice,
      totalInvested: holding.quantity * holding.avgPrice,
    }));

    const totalInvested = portfolioData.reduce((sum, h) => sum + h.totalInvested, 0);

    return JSON.stringify({
      holdings: portfolioData,
      totalHoldings: holdings.length,
      totalInvested: totalInvested.toFixed(2),
    });
  },
});
