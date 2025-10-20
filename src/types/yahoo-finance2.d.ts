declare module 'yahoo-finance2' {
  export interface QuoteResult {
    regularMarketPrice?: number;
    regularMarketVolume?: number;
    regularMarketChangePercent?: number;
    marketCap?: number;
    symbol?: string;
    longName?: string;
    shortName?: string;
    regularMarketChange?: number;
    regularMarketOpen?: number;
    regularMarketDayHigh?: number;
    regularMarketDayLow?: number;
    regularMarketPreviousClose?: number;
    [key: string]: any;
  }

  export interface HistoricalResult {
    date: Date;
    open: number;
    high: number;
    low: number;
    close: number;
    volume: number;
    adjClose?: number;
  }

  export interface ChartOptions {
    period1: Date | string | number;
    period2?: Date | string | number;
    interval?: '1m' | '2m' | '5m' | '15m' | '30m' | '60m' | '90m' | '1h' | '1d' | '5d' | '1wk' | '1mo' | '3mo';
  }

  export function quote(symbol: string, queryOptions?: any, moduleOptions?: any): Promise<QuoteResult>;
  export function historical(symbol: string, queryOptions?: ChartOptions, moduleOptions?: any): Promise<HistoricalResult[]>;
  export function search(query: string, queryOptions?: any, moduleOptions?: any): Promise<any>;
  
  const yahooFinance: {
    quote: typeof quote;
    historical: typeof historical;
    search: typeof search;
    [key: string]: any;
  };

  export default yahooFinance;
}
