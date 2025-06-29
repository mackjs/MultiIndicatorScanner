interface MarketDataPoint {
  symbol: string;
  price: number;
  change: number;
  changePercent: number;
  timestamp: Date;
  volume?: number;
  high?: number;
  low?: number;
  open?: number;
}

interface TimeSeriesData {
  [timestamp: string]: {
    '1. open': string;
    '2. high': string;
    '3. low': string;
    '4. close': string;
    '5. volume'?: string;
  };
}

interface AlphaVantageResponse {
  'Meta Data': {
    '1. Information': string;
    '2. Symbol': string;
    '3. Last Refreshed': string;
    '4. Interval'?: string;
    '5. Output Size'?: string;
    '6. Time Zone': string;
  };
  'Time Series (1min)'?: TimeSeriesData;
  'Time Series (5min)'?: TimeSeriesData;
  'Time Series (15min)'?: TimeSeriesData;
  'Time Series (30min)'?: TimeSeriesData;
  'Time Series (60min)'?: TimeSeriesData;
  'Time Series (Daily)'?: TimeSeriesData;
  'Realtime Currency Exchange Rate'?: {
    '1. From_Currency Code': string;
    '2. From_Currency Name': string;
    '3. To_Currency Code': string;
    '4. To_Currency Name': string;
    '5. Exchange Rate': string;
    '6. Last Refreshed': string;
    '7. Time Zone': string;
    '8. Bid Price': string;
    '9. Ask Price': string;
  };
}

class MarketDataService {
  private apiKey: string;
  private baseUrl = 'https://www.alphavantage.co/query';
  private cache = new Map<string, { data: any; timestamp: number }>();
  private cacheTimeout = 60000; // 1 minute cache
  private rateLimitDelay = 12000; // 12 seconds between requests (5 requests per minute limit)
  private lastRequestTime = 0;

  constructor() {
    this.apiKey = import.meta.env.VITE_ALPHA_VANTAGE_API_KEY || 'demo';
    if (this.apiKey === 'demo') {
      console.warn('Using demo API key. Please set VITE_ALPHA_VANTAGE_API_KEY for production use.');
    }
  }

  private async rateLimitedFetch(url: string): Promise<Response> {
    const now = Date.now();
    const timeSinceLastRequest = now - this.lastRequestTime;
    
    if (timeSinceLastRequest < this.rateLimitDelay) {
      const waitTime = this.rateLimitDelay - timeSinceLastRequest;
      await new Promise(resolve => setTimeout(resolve, waitTime));
    }
    
    this.lastRequestTime = Date.now();
    return fetch(url);
  }

  private getCacheKey(symbol: string, interval?: string): string {
    return `${symbol}_${interval || 'quote'}`;
  }

  private getFromCache(key: string): any | null {
    const cached = this.cache.get(key);
    if (cached && Date.now() - cached.timestamp < this.cacheTimeout) {
      return cached.data;
    }
    return null;
  }

  private setCache(key: string, data: any): void {
    this.cache.set(key, { data, timestamp: Date.now() });
  }

  private convertAlphaVantageSymbol(symbol: string): { from: string; to: string } {
    // Handle forex pairs
    if (symbol.length === 6) {
      return {
        from: symbol.substring(0, 3),
        to: symbol.substring(3, 6)
      };
    }
    
    // Handle metals and commodities
    const metalMap: Record<string, { from: string; to: string }> = {
      'XAUUSD': { from: 'XAU', to: 'USD' },
      'XAGUSD': { from: 'XAG', to: 'USD' },
      'XPTUSD': { from: 'XPT', to: 'USD' },
      'XPDUSD': { from: 'XPD', to: 'USD' },
    };
    
    return metalMap[symbol] || { from: symbol.substring(0, 3), to: symbol.substring(3, 6) };
  }

  async getQuote(symbol: string): Promise<MarketDataPoint | null> {
    const cacheKey = this.getCacheKey(symbol);
    const cached = this.getFromCache(cacheKey);
    if (cached) return cached;

    try {
      const { from, to } = this.convertAlphaVantageSymbol(symbol);
      const url = `${this.baseUrl}?function=CURRENCY_EXCHANGE_RATE&from_currency=${from}&to_currency=${to}&apikey=${this.apiKey}`;
      
      const response = await this.rateLimitedFetch(url);
      const data: AlphaVantageResponse = await response.json();
      
      if (data['Realtime Currency Exchange Rate']) {
        const rate = data['Realtime Currency Exchange Rate'];
        const price = parseFloat(rate['5. Exchange Rate']);
        const bid = parseFloat(rate['8. Bid Price']);
        const ask = parseFloat(rate['9. Ask Price']);
        
        // Calculate approximate change (this is a limitation of the free API)
        const change = (ask - bid) / 2;
        const changePercent = (change / price) * 100;
        
        const result: MarketDataPoint = {
          symbol,
          price,
          change,
          changePercent,
          timestamp: new Date(rate['6. Last Refreshed']),
        };
        
        this.setCache(cacheKey, result);
        return result;
      }
      
      return null;
    } catch (error) {
      console.error(`Error fetching quote for ${symbol}:`, error);
      return null;
    }
  }

  async getTimeSeriesData(symbol: string, interval: '1min' | '5min' | '15min' | '30min' | '60min' | 'daily' = '5min'): Promise<any[]> {
    const cacheKey = this.getCacheKey(symbol, interval);
    const cached = this.getFromCache(cacheKey);
    if (cached) return cached;

    try {
      const { from, to } = this.convertAlphaVantageSymbol(symbol);
      let functionName = 'FX_INTRADAY';
      
      if (interval === 'daily') {
        functionName = 'FX_DAILY';
      }
      
      const url = interval === 'daily' 
        ? `${this.baseUrl}?function=${functionName}&from_symbol=${from}&to_symbol=${to}&apikey=${this.apiKey}`
        : `${this.baseUrl}?function=${functionName}&from_symbol=${from}&to_symbol=${to}&interval=${interval}&apikey=${this.apiKey}`;
      
      const response = await this.rateLimitedFetch(url);
      const data: AlphaVantageResponse = await response.json();
      
      const timeSeriesKey = `Time Series (${interval})` as keyof AlphaVantageResponse;
      const timeSeries = data[timeSeriesKey] as TimeSeriesData;
      
      if (timeSeries) {
        const result = Object.entries(timeSeries)
          .map(([timestamp, values]) => ({
            timestamp: new Date(timestamp),
            open: parseFloat(values['1. open']),
            high: parseFloat(values['2. high']),
            low: parseFloat(values['3. low']),
            close: parseFloat(values['4. close']),
            volume: values['5. volume'] ? parseFloat(values['5. volume']) : undefined,
          }))
          .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
          .slice(0, 100); // Keep last 100 data points
        
        this.setCache(cacheKey, result);
        return result;
      }
      
      return [];
    } catch (error) {
      console.error(`Error fetching time series for ${symbol}:`, error);
      return [];
    }
  }

  async getMultipleQuotes(symbols: string[]): Promise<MarketDataPoint[]> {
    const results: MarketDataPoint[] = [];
    
    // Process symbols in batches to respect rate limits
    for (let i = 0; i < symbols.length; i += 5) {
      const batch = symbols.slice(i, i + 5);
      const batchPromises = batch.map(symbol => this.getQuote(symbol));
      const batchResults = await Promise.all(batchPromises);
      
      batchResults.forEach(result => {
        if (result) results.push(result);
      });
      
      // Wait between batches to respect rate limits
      if (i + 5 < symbols.length) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }
    
    return results;
  }

  // Calculate technical indicators from time series data
  calculateEMA(data: number[], period: number): number[] {
    if (data.length < period) return [];
    
    const multiplier = 2 / (period + 1);
    const ema: number[] = [];
    
    // Start with SMA for the first value
    let sum = 0;
    for (let i = 0; i < period; i++) {
      sum += data[i];
    }
    ema[period - 1] = sum / period;
    
    // Calculate EMA for the rest
    for (let i = period; i < data.length; i++) {
      ema[i] = (data[i] * multiplier) + (ema[i - 1] * (1 - multiplier));
    }
    
    return ema;
  }

  calculateRSI(data: number[], period: number = 14): number[] {
    if (data.length < period + 1) return [];
    
    const rsi: number[] = [];
    let gains = 0;
    let losses = 0;
    
    // Calculate initial average gain and loss
    for (let i = 1; i <= period; i++) {
      const change = data[i] - data[i - 1];
      if (change > 0) gains += change;
      else losses -= change;
    }
    
    let avgGain = gains / period;
    let avgLoss = losses / period;
    
    // Calculate RSI
    for (let i = period; i < data.length; i++) {
      const change = data[i] - data[i - 1];
      const gain = change > 0 ? change : 0;
      const loss = change < 0 ? -change : 0;
      
      avgGain = (avgGain * (period - 1) + gain) / period;
      avgLoss = (avgLoss * (period - 1) + loss) / period;
      
      const rs = avgGain / avgLoss;
      rsi[i] = 100 - (100 / (1 + rs));
    }
    
    return rsi;
  }

  // Get supported symbols
  getSupportedSymbols(): string[] {
    return [
      // Forex Majors
      'EURUSD', 'GBPUSD', 'USDJPY', 'USDCHF', 'AUDUSD', 'USDCAD', 'NZDUSD',
      // Forex Minors
      'EURJPY', 'EURGBP', 'EURAUD', 'EURCHF', 'EURCAD', 'EURNZD',
      'GBPJPY', 'GBPAUD', 'GBPCHF', 'GBPCAD', 'GBPNZD',
      'AUDJPY', 'AUDCHF', 'AUDCAD', 'AUDNZD',
      'CADJPY', 'CADCHF', 'CHFJPY', 'NZDJPY', 'NZDCHF', 'NZDCAD',
      // Metals (limited support in free tier)
      'XAUUSD', 'XAGUSD',
    ];
  }

  // Check API status
  async checkApiStatus(): Promise<{ status: 'ok' | 'error'; message: string }> {
    try {
      const testQuote = await this.getQuote('EURUSD');
      if (testQuote) {
        return { status: 'ok', message: 'API connection successful' };
      } else {
        return { status: 'error', message: 'No data received from API' };
      }
    } catch (error) {
      return { 
        status: 'error', 
        message: `API connection failed: ${error instanceof Error ? error.message : 'Unknown error'}` 
      };
    }
  }
}

export const marketDataService = new MarketDataService();
export type { MarketDataPoint };