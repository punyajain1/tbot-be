import cron from 'node-cron';
import priceService from '../services/priceService';
import newsService from '../services/newsService';
import sentimentService from '../services/sentimentService';
import logger from '../utils/logger';

class JobScheduler {
  init(): void {
    // Update crypto prices every 5 minutes (much more reasonable for API limits)
    cron.schedule('*/5 * * * *', async () => {
      try {
        await priceService.updateAllPrices();
      } catch (error) {
        logger.error('Price update job failed:', error);
      }
    });

    // Update news every 5 minutes
    cron.schedule('*/5 * * * *', async () => {
      try {
        await newsService.updateAllNews();
      } catch (error) {
        logger.error('News update job failed:', error);
      }
    });

    // Process pending sentiments every 2 minutes
    cron.schedule('*/2 * * * *', async () => {
      try {
        await sentimentService.processAllPendingSentiments();
      } catch (error) {
        logger.error('Sentiment processing job failed:', error);
      }
    });

    logger.info('Background jobs scheduled successfully');
  }
}

export default new JobScheduler();
