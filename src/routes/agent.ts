import { Router, Request, Response } from 'express';
import agentService from '../services/agentService';
import logger from '../utils/logger';

const router = Router();

// Analyze symbol and get recommendation
router.post('/analyze', async (req: Request, res: Response) => {
  try {
    const { symbol, userId = 'default_user' } = req.body;

    if (!symbol) {
      return res.status(400).json({ error: 'Symbol is required' });
    }

    const analysis = await agentService.analyzeSymbol(symbol.toUpperCase(), userId);

    return res.json({ success: true, data: analysis });
  } catch (error) {
    logger.error('Error in agent analysis:', error);
    return res.status(500).json({ error: 'Analysis failed' });
  }
});

// Chat with agent
router.post('/chat', async (req: Request, res: Response) => {
  try {
    const { message, context } = req.body;

    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }

    const response = await agentService.chat(message, context);

    return res.json({ success: true, data: { response } });
  } catch (error) {
    logger.error('Error in agent chat:', error);
    return res.status(500).json({ error: 'Chat failed' });
  }
});

// Get recent recommendations
router.get('/recommendations', async (req: Request, res: Response) => {
  try {
    const symbol = req.query.symbol as string;
    const limit = parseInt(req.query.limit as string) || 10;

    const recommendations = await agentService.getRecentRecommendations(
      symbol?.toUpperCase(),
      limit
    );

    return res.json({ success: true, data: recommendations });
  } catch (error) {
    logger.error('Error fetching recommendations:', error);
    return res.status(500).json({ error: 'Failed to fetch recommendations' });
  }
});

export default router;
