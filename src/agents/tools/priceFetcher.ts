import { DynamicStructuredTool } from '@langchain/core/tools';
import { z } from 'zod';
import priceService from '../../services/priceService';

export const priceFetcherTool = new DynamicStructuredTool({
  name: 'price_fetcher',
  description: 'Fetches current price and market data for a single specific symbol (BTC, ETH, SOL, etc.). Only fetches the requested symbol.',
  schema: z.object({
    symbol: z.string().describe('The symbol to fetch price for (e.g., BTC, ETH, XAU)'),
  }),
  func: async ({ symbol }) => {
    try {
      const priceData = await priceService.getCurrentPrice(symbol.toUpperCase());
      if (!priceData) {
        return `Unable to fetch price data for ${symbol}`;
      }
      return JSON.stringify({
        symbol: priceData.symbol,
        price: priceData.price,
        change: priceData.changePercent,
        volume: priceData.volume,
        marketCap: priceData.marketCap,
      });
    } catch (error: any) {
      return `Error fetching price for ${symbol}: ${error.message}`;
    }
  },
});

export const historicalPriceTool = new DynamicStructuredTool({
  name: 'historical_price_fetcher',
  description: 'Fetches historical price data for trend analysis',
  schema: z.object({
    symbol: z.string().describe('The symbol to fetch historical data for'),
    period: z.enum(['1d', '7d', '30d']).describe('Time period for historical data'),
  }),
  func: async ({ symbol, period }) => {
    const data = await priceService.getHistoricalPrices(symbol.toUpperCase(), period);
    if (!data || data.length === 0) {
      return `No historical data available for ${symbol}`;
    }

    const prices = data.map((d) => d.price);
    const avgPrice = prices.reduce((a, b) => a + b, 0) / prices.length;
    const currentPrice = prices[prices.length - 1];
    const firstPrice = prices[0];
    const trend = ((currentPrice - firstPrice) / firstPrice) * 100;

    return JSON.stringify({
      symbol,
      period,
      dataPoints: data.length,
      currentPrice,
      averagePrice: avgPrice,
      trend: `${trend > 0 ? '+' : ''}${trend.toFixed(2)}%`,
      prices: prices.slice(-5), // Last 5 prices
    });
  },
});
