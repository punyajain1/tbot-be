import { Router, Request, Response } from 'express';
import prisma from '../db';
import priceService from '../services/priceService';
import logger from '../utils/logger';

const router = Router();

// Add holding to portfolio
router.post('/add', async (req: Request, res: Response) => {
  try {
    const { symbol, quantity, avgPrice, userId = 'default_user' } = req.body;

    if (!symbol || !quantity || !avgPrice) {
      return res.status(400).json({ error: 'Symbol, quantity, and avgPrice are required' });
    }

    // Check if holding exists
    const existing = await prisma.portfolio.findUnique({
      where: {
        userId_symbol: {
          userId,
          symbol: symbol.toUpperCase(),
        },
      },
    });

    let holding;
    if (existing) {
      // Update existing holding (average price calculation)
      const totalQty = existing.quantity + quantity;
      const newAvgPrice = 
        (existing.quantity * existing.avgPrice + quantity * avgPrice) / totalQty;

      holding = await prisma.portfolio.update({
        where: { id: existing.id },
        data: {
          quantity: totalQty,
          avgPrice: newAvgPrice,
        },
      });
    } else {
      // Create new holding
      holding = await prisma.portfolio.create({
        data: {
          userId,
          symbol: symbol.toUpperCase(),
          quantity,
          avgPrice,
        },
      });
    }

    return res.json({ success: true, data: holding });
  } catch (error) {
    logger.error('Error adding to portfolio:', error);
    return res.status(500).json({ error: 'Failed to add to portfolio' });
  }
});

// Get all holdings with current values
router.get('/', async (req: Request, res: Response) => {
  try {
    const userId = (req.query.userId as string) || 'default_user';

    const holdings = await prisma.portfolio.findMany({
      where: { userId },
    });

    // Get current prices for all holdings
    const enrichedHoldings = await Promise.all(
      holdings.map(async (holding) => {
        const currentPrice = await priceService.getCurrentPrice(holding.symbol);
        const currentValue = currentPrice ? holding.quantity * currentPrice.price : 0;
        const totalCost = holding.quantity * holding.avgPrice;
        const profitLoss = currentValue - totalCost;
        const profitLossPercent = (profitLoss / totalCost) * 100;

        return {
          ...holding,
          currentPrice: currentPrice?.price || 0,
          currentValue,
          totalCost,
          profitLoss,
          profitLossPercent,
        };
      })
    );

    const totalValue = enrichedHoldings.reduce((sum, h) => sum + h.currentValue, 0);
    const totalCost = enrichedHoldings.reduce((sum, h) => sum + h.totalCost, 0);
    const totalProfitLoss = totalValue - totalCost;

    return res.json({
      success: true,
      data: {
        holdings: enrichedHoldings,
        summary: {
          totalHoldings: holdings.length,
          totalValue,
          totalCost,
          totalProfitLoss,
          totalProfitLossPercent: (totalProfitLoss / totalCost) * 100,
        },
      },
    });
  } catch (error) {
    logger.error('Error fetching portfolio:', error);
    return res.status(500).json({ error: 'Failed to fetch portfolio' });
  }
});

// Remove holding from portfolio
router.delete('/:symbol', async (req: Request, res: Response) => {
  try {
    const { symbol } = req.params;
    const userId = (req.query.userId as string) || 'default_user';

    await prisma.portfolio.delete({
      where: {
        userId_symbol: {
          userId,
          symbol: symbol.toUpperCase(),
        },
      },
    });

    return res.json({ success: true, message: 'Holding removed from portfolio' });
  } catch (error) {
    logger.error('Error removing from portfolio:', error);
    return res.status(500).json({ error: 'Failed to remove from portfolio' });
  }
});

export default router;
