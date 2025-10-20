import { Router, Request, Response } from 'express';
import newsService from '../services/newsService';
import sentimentService from '../services/sentimentService';
import logger from '../utils/logger';

const router = Router();

// Get news for specific symbol
router.get('/:symbol', async (req: Request, res: Response) => {
  try {
    const { symbol } = req.params;
    const limit = parseInt(req.query.limit as string) || 10;

    const news = await newsService.getNewsBySymbol(symbol.toUpperCase(), limit);

    return res.json({ success: true, data: news });
  } catch (error) {
    logger.error('Error fetching news:', error);
    return res.status(500).json({ error: 'Failed to fetch news' });
  }
});

// Get news by category
router.get('/category/:category', async (req: Request, res: Response) => {
  try {
    const { category } = req.params;
    const limit = parseInt(req.query.limit as string) || 20;

    if (category !== 'crypto' && category !== 'metals') {
      return res.status(400).json({ error: 'Invalid category. Use crypto or metals' });
    }

    const news = await newsService.getNewsByCategory(category, limit);

    return res.json({ success: true, data: news });
  } catch (error) {
    logger.error('Error fetching category news:', error);
    return res.status(500).json({ error: 'Failed to fetch news' });
  }
});

// Get sentiment analysis for article
router.get('/sentiment/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    await sentimentService.updateNewsSentiment(id);
    
    // Fetch updated article - currently just returning success
    // const article = await newsService.getNewsBySymbol('', 1); // This is a workaround
    
    return res.json({ success: true, message: 'Sentiment updated' });
  } catch (error) {
    logger.error('Error updating sentiment:', error);
    return res.status(500).json({ error: 'Failed to process sentiment' });
  }
});

export default router;
