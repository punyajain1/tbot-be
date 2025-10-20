import { Router, Request, Response } from 'express';
import prisma from '../db';
import logger from '../utils/logger';

const router = Router();

// Add symbol to watchlist
router.post('/add', async (req: Request, res: Response) => {
  try {
    const { symbol, userId = 'default_user' } = req.body;

    if (!symbol) {
      return res.status(400).json({ error: 'Symbol is required' });
    }

    const watchlistItem = await prisma.watchlist.create({
      data: {
        userId,
        symbol: symbol.toUpperCase(),
      },
    });

    return res.json({ success: true, data: watchlistItem });
  } catch (error: any) {
    if (error.code === 'P2002') {
      return res.status(400).json({ error: 'Symbol already in watchlist' });
    }
    logger.error('Error adding to watchlist:', error);
    return res.status(500).json({ error: 'Failed to add to watchlist' });
  }
});

// Get all watched symbols
router.get('/', async (req: Request, res: Response) => {
  try {
    const userId = (req.query.userId as string) || 'default_user';

    const watchlist = await prisma.watchlist.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });

    return res.json({ success: true, data: watchlist });
  } catch (error) {
    logger.error('Error fetching watchlist:', error);
    return res.status(500).json({ error: 'Failed to fetch watchlist' });
  }
});

// Remove symbol from watchlist
router.delete('/:symbol', async (req: Request, res: Response) => {
  try {
    const { symbol } = req.params;
    const userId = (req.query.userId as string) || 'default_user';

    await prisma.watchlist.delete({
      where: {
        userId_symbol: {
          userId,
          symbol: symbol.toUpperCase(),
        },
      },
    });

    return res.json({ success: true, message: 'Symbol removed from watchlist' });
  } catch (error) {
    logger.error('Error removing from watchlist:', error);
    return res.status(500).json({ error: 'Failed to remove from watchlist' });
  }
});

export default router;
