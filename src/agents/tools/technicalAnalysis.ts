import { DynamicStructuredTool } from '@langchain/core/tools';
import { z } from 'zod';
import priceService from '../../services/priceService';

export const technicalAnalysisTool = new DynamicStructuredTool({
  name: 'technical_analysis',
  description: 'Performs technical analysis including RSI and moving averages',
  schema: z.object({
    symbol: z.string().describe('The symbol to analyze'),
    period: z.enum(['7d', '30d']).describe('Time period for analysis'),
  }),
  func: async ({ symbol, period }) => {
    const historicalData = await priceService.getHistoricalPrices(symbol.toUpperCase(), period);
    
    if (!historicalData || historicalData.length < 14) {
      return `Insufficient data for technical analysis of ${symbol}`;
    }

    const prices = historicalData.map((d) => d.price);
    
    // Calculate Simple Moving Average (SMA)
    const sma = calculateSMA(prices, Math.min(14, prices.length));
    
    // Calculate RSI (Relative Strength Index)
    const rsi = calculateRSI(prices, 14);
    
    // Determine trend
    const recentPrices = prices.slice(-5);
    const isUptrend = recentPrices.every((price, i) => 
      i === 0 || price >= recentPrices[i - 1]
    );
    const isDowntrend = recentPrices.every((price, i) => 
      i === 0 || price <= recentPrices[i - 1]
    );
    
    let trend = 'sideways';
    if (isUptrend) trend = 'uptrend';
    if (isDowntrend) trend = 'downtrend';
    
    // RSI interpretation
    let rsiSignal = 'neutral';
    if (rsi < 30) rsiSignal = 'oversold (potential buy)';
    if (rsi > 70) rsiSignal = 'overbought (potential sell)';
    
    return JSON.stringify({
      symbol,
      sma14: sma.toFixed(2),
      rsi: rsi.toFixed(2),
      rsiSignal,
      trend,
      currentPrice: prices[prices.length - 1],
      priceVsSMA: prices[prices.length - 1] > sma ? 'above' : 'below',
    });
  },
});

// Calculate Simple Moving Average
function calculateSMA(prices: number[], period: number): number {
  const relevantPrices = prices.slice(-period);
  return relevantPrices.reduce((sum, price) => sum + price, 0) / relevantPrices.length;
}

// Calculate RSI
function calculateRSI(prices: number[], period: number = 14): number {
  if (prices.length < period + 1) return 50; // Not enough data

  const changes = [];
  for (let i = 1; i < prices.length; i++) {
    changes.push(prices[i] - prices[i - 1]);
  }

  const gains = changes.map((change) => (change > 0 ? change : 0));
  const losses = changes.map((change) => (change < 0 ? -change : 0));

  const avgGain = gains.slice(-period).reduce((sum, gain) => sum + gain, 0) / period;
  const avgLoss = losses.slice(-period).reduce((sum, loss) => sum + loss, 0) / period;

  if (avgLoss === 0) return 100;

  const rs = avgGain / avgLoss;
  const rsi = 100 - 100 / (1 + rs);

  return rsi;
}
