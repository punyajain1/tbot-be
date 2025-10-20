import { Router, Request, Response } from 'express';
import priceService from '../services/priceService';
import logger from '../utils/logger';

const router = Router();

// Get current price for a symbol
router.get('/:symbol', async (req: Request, res: Response) => {
  try {
    const { symbol } = req.params;
    const priceData = await priceService.getCurrentPrice(symbol.toUpperCase());

    if (!priceData) {
      return res.status(404).json({ error: 'Symbol not found or price unavailable' });
    }

    return res.json({ success: true, data: priceData });
  } catch (error) {
    logger.error('Error fetching price:', error);
    return res.status(500).json({ error: 'Failed to fetch price data' });
  }
});

// Get historical prices
router.get('/:symbol/history', async (req: Request, res: Response) => {
  try {
    const { symbol } = req.params;
    const period = (req.query.period as '1d' | '7d' | '30d') || '7d';

    const historicalData = await priceService.getHistoricalPrices(symbol.toUpperCase(), period);

    return res.json({
      success: true,
      data: {
        symbol: symbol.toUpperCase(),
        period,
        prices: historicalData,
      },
    });
  } catch (error) {
    logger.error('Error fetching historical prices:', error);
    return res.status(500).json({ error: 'Failed to fetch historical data' });
  }
});

// Get all crypto prices
router.get('/category/crypto', async (_req: Request, res: Response) => {
  try {
    const prices = await priceService.getAllCryptoPrices();
    return res.json({ success: true, data: prices });
  } catch (error) {
    logger.error('Error fetching crypto prices:', error);
    return res.status(500).json({ error: 'Failed to fetch crypto prices' });
  }
});

// Get all metal prices
router.get('/category/metals', async (_req: Request, res: Response) => {
  try {
    const prices = await priceService.getAllMetalPrices();
    return res.json({ success: true, data: prices });
  } catch (error) {
    logger.error('Error fetching metal prices:', error);
    return res.status(500).json({ error: 'Failed to fetch metal prices' });
  }
});

export default router;
