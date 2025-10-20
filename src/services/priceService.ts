import prisma from '../db';
import logger from '../utils/logger';
import { cache } from '../utils/cache';
import { ALL_SYMBOLS, CRYPTO_SYMBOLS, METAL_SYMBOLS } from '../utils/constants';
import axios from 'axios';

interface PriceData {
  symbol: string;
  price: number;
  volume?: number;
  changePercent?: number;
  marketCap?: number;
  timestamp: Date;
}

// Build CoinGecko ID mapping from CRYPTO_SYMBOLS
const COINGECKO_MAP: Record<string, string> = {};
CRYPTO_SYMBOLS.forEach(crypto => {
  if ('coinGeckoId' in crypto && crypto.coinGeckoId) {
    COINGECKO_MAP[crypto.symbol] = crypto.coinGeckoId;
  }
});

// Build Binance symbol mapping for crypto (append USDT)
const BINANCE_MAP: Record<string, string> = {};
CRYPTO_SYMBOLS.forEach(crypto => {
  // Most cryptos trade against USDT on Binance
  BINANCE_MAP[crypto.symbol] = `${crypto.symbol}USDT`;
});

// Build Twelve Data mapping for metals
const TWELVE_DATA_MAP: Record<string, string> = {};
METAL_SYMBOLS.forEach(metal => {
  if ('twelveDataSymbol' in metal && metal.twelveDataSymbol) {
    TWELVE_DATA_MAP[metal.symbol] = metal.twelveDataSymbol;
  }
});

const TWELVE_DATA_API_KEY = process.env.TWELVE_DATA_API_KEY || '';

class PriceService {
  private normalizeSymbol(symbol: string): string | null {
    // Return the symbol if it's already one of our internal symbols
    if (ALL_SYMBOLS.some(s => s.symbol === symbol)) {
      return symbol;
    }

    // Convert Yahoo Finance symbols to our internal symbols
    const internalSymbol = ALL_SYMBOLS.find(s => s.yahooSymbol === symbol);
    if (internalSymbol) {
      return internalSymbol.symbol;
    }

    // Symbol not found
    return null;
  }

  async getCurrentPrice(symbol: string): Promise<PriceData | null> {
    // Convert Yahoo Finance symbols to our internal symbols if needed
    const normalizedSymbol = this.normalizeSymbol(symbol);
    if (!normalizedSymbol) {
      logger.warn(`Symbol ${symbol} not supported or recognized`);
      return null;
    }

    const cacheKey = `price:${normalizedSymbol}`;
    const cached = cache.get<PriceData>(cacheKey);
    if (cached) return cached;

    try {
      // Check if it's a cryptocurrency
      if (COINGECKO_MAP[normalizedSymbol]) {
        // Try CoinGecko first for crypto
        const coinGeckoData = await this.fetchFromCoinGecko(normalizedSymbol);
        if (coinGeckoData) {
          cache.set(cacheKey, coinGeckoData, 60); // Cache for 1 minute
          return coinGeckoData;
        }

        // Fallback to Binance if CoinGecko fails
        logger.warn(`CoinGecko failed for ${normalizedSymbol}, trying Binance...`);
        const binanceData = await this.fetchFromBinance(normalizedSymbol);
        if (binanceData) {
          cache.set(cacheKey, binanceData, 60);
          return binanceData;
        }

        // Skip Yahoo Finance for crypto for now due to API issues
        // Final fallback to DB
        logger.warn(`APIs failed for ${normalizedSymbol}, checking database...`);
        const dbData = await this.getPriceFromDB(normalizedSymbol);
        if (dbData) {
          logger.info(`Using cached price from database for ${normalizedSymbol}`);
          cache.set(cacheKey, dbData, 300); // Cache DB data for 5 minutes
          return dbData;
        }

        logger.warn(`No valid price data received for ${normalizedSymbol}`);
        return null;
      }

      // Check if it's a metal - use Twelve Data API
      if (TWELVE_DATA_MAP[normalizedSymbol]) {
        const twelveDataResult = await this.fetchFromTwelveData(normalizedSymbol);
        if (twelveDataResult) {
          cache.set(cacheKey, twelveDataResult, 60);
          return twelveDataResult;
        }

        // Skip Yahoo Finance for metals as well due to API issues
        // Final fallback to DB
        logger.warn(`Twelve Data failed for ${normalizedSymbol}, checking database...`);
        const dbData = await this.getPriceFromDB(normalizedSymbol);
        if (dbData) {
          logger.info(`Using cached price from database for ${normalizedSymbol}`);
          cache.set(cacheKey, dbData, 300);
          return dbData;
        }

        logger.warn(`No valid price data received for ${normalizedSymbol}`);
        return null;
      }

      // For stocks - use database for now due to Yahoo Finance issues
      logger.warn(`Yahoo Finance temporarily disabled for ${normalizedSymbol}, checking database...`);
      const dbData = await this.getPriceFromDB(normalizedSymbol);
      if (dbData) {
        logger.info(`Using cached price from database for ${normalizedSymbol}`);
        cache.set(cacheKey, dbData, 300);
        return dbData;
      }

      logger.warn(`No valid price data received for ${normalizedSymbol}`);
      return null;
    } catch (error) {
      logger.error(`Error fetching price for ${normalizedSymbol}:`, error);
      
      // Try database as final fallback
      const dbData = await this.getPriceFromDB(normalizedSymbol);
      if (dbData) {
        logger.info(`Using cached price from database for ${normalizedSymbol} after error`);
        cache.set(cacheKey, dbData, 300);
        return dbData;
      }
      
      return null;
    }
  }

  private async fetchFromCoinGecko(symbol: string): Promise<PriceData | null> {
    const coinId = COINGECKO_MAP[symbol];
    if (!coinId) return null;

    try {
      logger.info(`Attempting to fetch ${symbol} from CoinGecko...`);
      const response = await axios.get(
        'https://api.coingecko.com/api/v3/simple/price',
        {
          params: {
            ids: coinId,
            vs_currencies: 'usd',
            include_24hr_change: true,
            include_24hr_vol: true,
            include_market_cap: true,
          },
          timeout: 5000,
        }
      );

      const data = response.data[coinId];
      if (!data || !data.usd) {
        logger.warn(`No price data from CoinGecko for ${symbol}`);
        return null;
      }

      const priceData: PriceData = {
        symbol,
        price: data.usd,
        volume: data.usd_24h_vol,
        changePercent: data.usd_24h_change,
        marketCap: data.usd_market_cap,
        timestamp: new Date(),
      };

      logger.info(`✓ CoinGecko: ${symbol} = $${priceData.price}`);
      return priceData;
    } catch (error: any) {
      if (error.code === 'ECONNABORTED') {
        logger.error(`CoinGecko API timeout for ${symbol}`);
      } else if (error.response?.status === 429) {
        logger.error(`CoinGecko API rate limit exceeded for ${symbol}`);
      } else {
        logger.error(`CoinGecko API error for ${symbol}:`, error.message);
      }
      return null;
    }
  }

  private async fetchFromBinance(symbol: string): Promise<PriceData | null> {
    const binanceSymbol = BINANCE_MAP[symbol];
    if (!binanceSymbol) return null;

    try {
      logger.info(`Attempting to fetch ${symbol} from Binance...`);
      // Fetch current price
      const tickerResponse = await axios.get(
        'https://api.binance.com/api/v3/ticker/24hr',
        {
          params: { symbol: binanceSymbol },
          timeout: 5000,
        }
      );

      const ticker = tickerResponse.data;
      if (!ticker || !ticker.lastPrice) {
        logger.warn(`No price data from Binance for ${symbol}`);
        return null;
      }

      const priceData: PriceData = {
        symbol,
        price: parseFloat(ticker.lastPrice),
        volume: parseFloat(ticker.volume) * parseFloat(ticker.lastPrice), // Convert to USD volume
        changePercent: parseFloat(ticker.priceChangePercent),
        marketCap: undefined, // Binance doesn't provide market cap
        timestamp: new Date(),
      };

      logger.info(`✓ Binance: ${symbol} = $${priceData.price}`);
      return priceData;
    } catch (error: any) {
      if (error.code === 'ECONNABORTED') {
        logger.error(`Binance API timeout for ${symbol}`);
      } else if (error.response?.status === 429) {
        logger.error(`Binance API rate limit exceeded for ${symbol}`);
      } else if (error.response?.status === 400) {
        logger.error(`Binance API invalid symbol: ${symbol} (${binanceSymbol})`);
      } else {
        logger.error(`Binance API error for ${symbol}:`, error.message);
      }
      return null;
    }
  }

  private async fetchFromTwelveData(symbol: string): Promise<PriceData | null> {
    const twelveDataSymbol = TWELVE_DATA_MAP[symbol];
    if (!twelveDataSymbol) return null;

    if (!TWELVE_DATA_API_KEY) {
      logger.warn('Twelve Data API key not configured');
      return null;
    }

    try {
      logger.info(`Attempting to fetch ${symbol} from Twelve Data...`);
      // Fetch real-time quote
      const response = await axios.get(
        'https://api.twelvedata.com/quote',
        {
          params: {
            symbol: twelveDataSymbol,
            apikey: TWELVE_DATA_API_KEY,
          },
          timeout: 5000,
        }
      );

      const data = response.data;
      
      // Check for API errors
      if (data.status === 'error') {
        logger.error(`Twelve Data API error for ${symbol}: ${data.message}`);
        return null;
      }

      if (!data || !data.close) {
        logger.warn(`No price data from Twelve Data for ${symbol}`);
        return null;
      }

      const priceData: PriceData = {
        symbol,
        price: parseFloat(data.close),
        volume: data.volume ? parseFloat(data.volume) : undefined,
        changePercent: data.percent_change ? parseFloat(data.percent_change) : undefined,
        marketCap: undefined,
        timestamp: new Date(),
      };

      logger.info(`✓ Twelve Data: ${symbol} = $${priceData.price}`);
      return priceData;
    } catch (error: any) {
      if (error.code === 'ECONNABORTED') {
        logger.error(`Twelve Data API timeout for ${symbol}`);
      } else if (error.response?.status === 429) {
        logger.error(`Twelve Data API rate limit exceeded for ${symbol}`);
      } else {
        logger.error(`Twelve Data API error for ${symbol}:`, error.message);
      }
      return null;
    }
  }

  async getHistoricalPrices(
    symbol: string,
    period: '1d' | '7d' | '30d' = '7d'
  ): Promise<PriceData[]> {
    // Check if it's a cryptocurrency
    if (COINGECKO_MAP[symbol]) {
      return this.getHistoricalFromCoinGecko(symbol, period);
    }

    // Check if it's a metal - use Twelve Data
    if (TWELVE_DATA_MAP[symbol]) {
      const twelveDataResult = await this.getHistoricalFromTwelveData(symbol, period);
      if (twelveDataResult.length > 0) {
        return twelveDataResult;
      }
      // Fallback to database if Twelve Data fails
      logger.warn(`Twelve Data historical failed for ${symbol}, checking database...`);
      const periodMap = { '1d': 1, '7d': 7, '30d': 30 };
      return this.getHistoricalFromDB(symbol, periodMap[period]);
    }

    // For stocks and other assets, use database for now (Yahoo Finance disabled)
    logger.warn(`Yahoo Finance temporarily disabled for historical data of ${symbol}, checking database...`);
    const periodMap = { '1d': 1, '7d': 7, '30d': 30 };
    return this.getHistoricalFromDB(symbol, periodMap[period]);
  }

  private async getHistoricalFromCoinGecko(
    symbol: string,
    period: '1d' | '7d' | '30d'
  ): Promise<PriceData[]> {
    const coinId = COINGECKO_MAP[symbol];
    if (!coinId) return [];

    const periodMap = { '1d': 1, '7d': 7, '30d': 30 };
    const days = periodMap[period];

    try {
      const response = await axios.get(
        `https://api.coingecko.com/api/v3/coins/${coinId}/market_chart`,
        {
          params: {
            vs_currency: 'usd',
            days: days,
            interval: 'daily',
          },
          timeout: 10000,
        }
      );

      const { prices, total_volumes, market_caps } = response.data;

      return prices.map((pricePoint: [number, number], index: number) => ({
        symbol,
        price: pricePoint[1],
        volume: total_volumes[index] ? total_volumes[index][1] : undefined,
        marketCap: market_caps[index] ? market_caps[index][1] : undefined,
        changePercent: undefined,
        timestamp: new Date(pricePoint[0]),
      }));
    } catch (error: any) {
      logger.error(`CoinGecko historical data error for ${symbol}:`, error.message);
      // Fallback to DB
      return this.getHistoricalFromDB(symbol, days);
    }
  }

  private async getHistoricalFromTwelveData(
    symbol: string,
    period: '1d' | '7d' | '30d'
  ): Promise<PriceData[]> {
    const twelveDataSymbol = TWELVE_DATA_MAP[symbol];
    if (!twelveDataSymbol) return [];

    if (!TWELVE_DATA_API_KEY) {
      logger.warn('Twelve Data API key not configured');
      return [];
    }

    const periodMap = { '1d': 1, '7d': 7, '30d': 30 };
    const days = periodMap[period];

    try {
      // Twelve Data time_series endpoint for historical data
      const response = await axios.get(
        'https://api.twelvedata.com/time_series',
        {
          params: {
            symbol: twelveDataSymbol,
            interval: '1day',
            outputsize: days,
            apikey: TWELVE_DATA_API_KEY,
          },
          timeout: 10000,
        }
      );

      const data = response.data;

      // Check for API errors
      if (data.status === 'error') {
        logger.error(`Twelve Data historical error for ${symbol}: ${data.message}`);
        return this.getHistoricalFromDB(symbol, days);
      }

      if (!data.values || !Array.isArray(data.values)) {
        logger.warn(`No historical data from Twelve Data for ${symbol}`);
        return this.getHistoricalFromDB(symbol, days);
      }

      return data.values.map((item: any) => ({
        symbol,
        price: parseFloat(item.close),
        volume: item.volume ? parseFloat(item.volume) : undefined,
        changePercent: undefined,
        marketCap: undefined,
        timestamp: new Date(item.datetime),
      })).reverse(); // Reverse to get chronological order
    } catch (error: any) {
      logger.error(`Twelve Data historical error for ${symbol}:`, error.message);
      return this.getHistoricalFromDB(symbol, days);
    }
  }

  private async getHistoricalFromDB(symbol: string, days: number): Promise<PriceData[]> {
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const prices = await prisma.price.findMany({
      where: { symbol, timestamp: { gte: startDate } },
      orderBy: { timestamp: 'asc' },
    });

    return prices.map((p) => ({
      symbol: p.symbol,
      price: p.price,
      volume: p.volume ?? undefined,
      changePercent: p.changePercent ?? undefined,
      marketCap: p.marketCap ?? undefined,
      timestamp: p.timestamp,
    }));
  }

  async getMultiplePrices(symbols: string[]): Promise<Record<string, PriceData | null>> {
    const results: Record<string, PriceData | null> = {};
    await Promise.all(
      symbols.map(async (symbol) => {
        results[symbol] = await this.getCurrentPrice(symbol);
      })
    );
    return results;
  }

  async getPriceFromDB(symbol: string): Promise<PriceData | null> {
    const price = await prisma.price.findFirst({
      where: { symbol },
      orderBy: { timestamp: 'desc' },
    });

    if (!price) return null;

    return {
      symbol: price.symbol,
      price: price.price,
      volume: price.volume ?? undefined,
      changePercent: price.changePercent ?? undefined,
      marketCap: price.marketCap ?? undefined,
      timestamp: price.timestamp,
    };
  }

  async savePriceToDb(priceData: PriceData): Promise<void> {
    try {
      // Validate that we have a valid price before saving
      if (!priceData || typeof priceData.price !== 'number' || priceData.price <= 0) {
        logger.warn(`Invalid price data for ${priceData?.symbol || 'unknown'}: ${priceData?.price}`);
        return;
      }

      await prisma.price.create({
        data: {
          symbol: priceData.symbol,
          price: priceData.price,
          volume: priceData.volume || null,
          changePercent: priceData.changePercent || null,
          marketCap: priceData.marketCap || null,
          timestamp: priceData.timestamp,
        },
      });
      
      logger.info(`Saved price data for ${priceData.symbol}: $${priceData.price}`);
    } catch (error) {
      logger.error('Error saving price to DB:', error);
    }
  }

  async getAllCryptoPrices(): Promise<PriceData[]> {
    const cryptoSymbols = CRYPTO_SYMBOLS.map(c => c.symbol);
    const prices = await Promise.all(
      cryptoSymbols.map(async (symbol) => {
        const priceData = await this.getCurrentPrice(symbol);
        return priceData;
      })
    );
    return prices.filter((p): p is PriceData => p !== null);
  }

  async getAllMetalPrices(): Promise<PriceData[]> {
    const metalSymbols = METAL_SYMBOLS.map(m => m.symbol);
    const prices = await Promise.all(
      metalSymbols.map(async (symbol) => {
        const priceData = await this.getCurrentPrice(symbol);
        return priceData;
      })
    );
    return prices.filter((p): p is PriceData => p !== null);
  }

  async updateAllPrices(): Promise<void> {
    logger.info('Updating all prices...');
    
    // Process symbols in batches to avoid overwhelming APIs
    const batchSize = 10;
    const results: Array<{symbol: string, success: boolean, price: number | null}> = [];
    
    for (let i = 0; i < ALL_SYMBOLS.length; i += batchSize) {
      const batch = ALL_SYMBOLS.slice(i, i + batchSize);
      
      const batchResults = await Promise.all(
        batch.map(async (symbolObj) => {
          try {
            const priceData = await this.getCurrentPrice(symbolObj.symbol);
            if (priceData && priceData.price > 0) {
              await this.savePriceToDb(priceData);
              return { symbol: symbolObj.symbol, success: true, price: priceData.price };
            } else {
              return { symbol: symbolObj.symbol, success: false, price: null };
            }
          } catch (error) {
            logger.error(`Failed to update ${symbolObj.symbol}:`, error);
            return { symbol: symbolObj.symbol, success: false, price: null };
          }
        })
      );
      
      results.push(...batchResults);
      
      // Add a small delay between batches to be respectful to APIs
      if (i + batchSize < ALL_SYMBOLS.length) {
        await new Promise(resolve => setTimeout(resolve, 1000)); // 1 second delay
      }
    }

    const successCount = results.filter((r) => r.success).length;
    const successfulResults = results.filter((r) => r.success);
    
    logger.info(`Updated ${successCount}/${ALL_SYMBOLS.length} prices`);
    if (successfulResults.length > 0) {
      logger.info(`Successfully updated: ${successfulResults.map(r => `${r.symbol}($${r.price})`).join(', ')}`);
    }
  }
}

export default new PriceService();
