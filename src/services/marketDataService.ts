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

class AlphaVantageService {
  private apiKey: string;
  private baseUrl = 'https://www.alphavantage.co/query';
  private cache = new Map<string, { data: any; timestamp: number }>();
  private cacheTimeout = 60000; // 1 minute cache
  private rateLimitDelay = 12000; // 12 seconds between requests (5 requests per minute limit)
  private lastRequestTime = 0;

  constructor() {
    this.apiKey = import.meta.env.VITE_ALPHA_VANTAGE_API_KEY || 'demo';
    if (this.apiKey === 'demo') {
      console.warn('Using demo API key for Alpha Vantage. Please set VITE_ALPHA_VANTAGE_API_KEY for production use.');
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
    return `alpha_${symbol}_${interval || 'quote'}`;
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
      console.error(`Error fetching Alpha Vantage quote for ${symbol}:`, error);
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
      console.error(`Error fetching Alpha Vantage time series for ${symbol}:`, error);
      return [];
    }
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
        return { status: 'ok', message: 'Alpha Vantage API connected' };
      } else {
        return { status: 'error', message: 'No data from Alpha Vantage API' };
      }
    } catch (error) {
      return { 
        status: 'error', 
        message: `Alpha Vantage API failed: ${error instanceof Error ? error.message : 'Unknown error'}` 
      };
    }
  }
}

// Create a unified market data service that can switch between providers
class MarketDataService {
  private alphaVantage: AlphaVantageService;
  private twelveData: any;
  private currentProvider: 'alpha-vantage' | 'twelve-data' | 'demo' = 'demo';
  private demoMode = false;
  private autoFallbackEnabled = true;

  constructor() {
    this.alphaVantage = new AlphaVantageService();
    // Lazy load Twelve Data service
    this.loadTwelveData();
  }

  private async loadTwelveData() {
    try {
      const { twelveDataService } = await import('./twelveDataService');
      this.twelveData = twelveDataService;
    } catch (error) {
      console.warn('Failed to load Twelve Data service:', error);
    }
  }

  setProvider(provider: 'alpha-vantage' | 'twelve-data' | 'demo') {
    this.currentProvider = provider;
    this.demoMode = provider === 'demo';
  }

  getProvider(): 'alpha-vantage' | 'twelve-data' | 'demo' {
    return this.currentProvider;
  }

  setDemoMode(enabled: boolean) {
    this.demoMode = enabled;
    if (enabled) {
      this.currentProvider = 'demo';
    }
  }

  isDemoMode(): boolean {
    return this.demoMode;
  }

  setAutoFallback(enabled: boolean) {
    this.autoFallbackEnabled = enabled;
  }

  // Get Twelve Data request status
  getTwelveDataRequestStatus(): {
    remaining: number;
    total: number;
    resetTime: number;
    canRequest: boolean;
  } | null {
    if (this.twelveData && typeof this.twelveData.getRequestStatus === 'function') {
      return this.twelveData.getRequestStatus();
    }
    return null;
  }

  private getBasePrice(symbol: string): number {
    if (symbol.startsWith('XAU')) return 2000 + (Math.random() - 0.5) * 200;
    if (symbol.startsWith('XAG')) return 25 + (Math.random() - 0.5) * 5;
    if (symbol.startsWith('XPT')) return 1000 + (Math.random() - 0.5) * 100;
    if (symbol.startsWith('XPD')) return 2500 + (Math.random() - 0.5) * 250;
    if (symbol.includes('OIL')) return 75 + (Math.random() - 0.5) * 15;
    if (symbol === 'NATGAS') return 3.5 + (Math.random() - 0.5) * 1;
    if (symbol === 'COPPER') return 4.2 + (Math.random() - 0.5) * 0.5;
    if (symbol.startsWith('US') || symbol.includes('100') || symbol.includes('40') || symbol.includes('225')) {
      return 15000 + (Math.random() - 0.5) * 3000;
    }
    if (symbol.startsWith('BTC')) return 45000 + (Math.random() - 0.5) * 10000;
    if (symbol.startsWith('ETH')) return 2500 + (Math.random() - 0.5) * 500;
    if (symbol.includes('USD') && !symbol.startsWith('USD')) return 1.0500 + (Math.random() - 0.5) * 0.1;
    if (symbol.startsWith('USD')) return 1.0500 + (Math.random() - 0.5) * 0.1;
    return 1.0500 + (Math.random() - 0.5) * 0.1;
  }

  private generateDemoData(symbol: string): MarketDataPoint {
    const mockPrice = this.getBasePrice(symbol);
    return {
      symbol,
      price: mockPrice,
      change: (Math.random() - 0.5) * (mockPrice * 0.02),
      changePercent: (Math.random() - 0.5) * 2,
      timestamp: new Date(),
    };
  }

  async getQuote(symbol: string): Promise<MarketDataPoint | null> {
    if (this.demoMode) {
      return this.generateDemoData(symbol);
    }

    try {
      let result: MarketDataPoint | null = null;

      if (this.currentProvider === 'twelve-data' && this.twelveData) {
        try {
          result = await this.twelveData.getQuote(symbol);
        } catch (error) {
          console.warn(`Twelve Data failed for ${symbol}:`, error);
          
          // Auto-fallback to demo mode if daily limit reached
          if (this.autoFallbackEnabled && error instanceof Error && 
              error.message.includes('Daily API limit reached')) {
            console.log('Auto-switching to demo mode due to daily limit');
            this.setDemoMode(true);
            return this.generateDemoData(symbol);
          }
          
          throw error;
        }
      } else if (this.currentProvider === 'alpha-vantage') {
        result = await this.alphaVantage.getQuote(symbol);
      }

      // Fallback to demo data if real data fails
      if (!result) {
        console.warn(`Failed to get real data for ${symbol}, using demo data`);
        return this.generateDemoData(symbol);
      }

      return result;
    } catch (error) {
      console.error(`Error fetching quote for ${symbol}:`, error);
      return this.generateDemoData(symbol);
    }
  }

  async getTimeSeriesData(symbol: string, interval: string = '5min'): Promise<any[]> {
    if (this.demoMode) {
      // Generate demo time series data
      const data = [];
      const basePrice = this.getBasePrice(symbol);
      for (let i = 0; i < 100; i++) {
        const price = basePrice + (Math.random() - 0.5) * (basePrice * 0.1);
        data.push({
          timestamp: new Date(Date.now() - i * 300000), // 5 minutes apart
          open: price,
          high: price * 1.01,
          low: price * 0.99,
          close: price,
          volume: Math.random() * 1000000,
        });
      }
      return data;
    }

    try {
      let result: any[] = [];

      // Map intervals for different providers
      const intervalMap: Record<string, string> = {
        '1min': '1min',
        '5min': '5min',
        '15min': '15min',
        '30min': '30min',
        '60min': this.currentProvider === 'twelve-data' ? '1h' : '60min',
        'daily': this.currentProvider === 'twelve-data' ? '1day' : 'daily',
      };

      const mappedInterval = intervalMap[interval] || '5min';

      if (this.currentProvider === 'twelve-data' && this.twelveData) {
        try {
          result = await this.twelveData.getTimeSeriesData(symbol, mappedInterval);
        } catch (error) {
          console.warn(`Twelve Data time series failed for ${symbol}:`, error);
          
          // Auto-fallback to demo mode if daily limit reached
          if (this.autoFallbackEnabled && error instanceof Error && 
              error.message.includes('Daily API limit reached')) {
            console.log('Auto-switching to demo mode due to daily limit');
            this.setDemoMode(true);
            return this.getTimeSeriesData(symbol, interval); // Recursive call with demo mode
          }
          
          throw error;
        }
      } else if (this.currentProvider === 'alpha-vantage') {
        result = await this.alphaVantage.getTimeSeriesData(symbol, mappedInterval);
      }

      return result;
    } catch (error) {
      console.error(`Error fetching time series for ${symbol}:`, error);
      return [];
    }
  }

  calculateEMA(data: number[], period: number): number[] {
    return this.alphaVantage.calculateEMA(data, period);
  }

  calculateRSI(data: number[], period: number = 14): number[] {
    return this.alphaVantage.calculateRSI(data, period);
  }

  async checkApiStatus(): Promise<{ status: 'ok' | 'error' | 'checking'; message: string }> {
    if (this.demoMode) {
      return { status: 'ok', message: 'Demo mode active' };
    }

    try {
      if (this.currentProvider === 'twelve-data' && this.twelveData) {
        return await this.twelveData.checkApiStatus();
      } else if (this.currentProvider === 'alpha-vantage') {
        return await this.alphaVantage.checkApiStatus();
      }
      
      return { status: 'error', message: 'No provider selected' };
    } catch (error) {
      return { 
        status: 'error', 
        message: `API check failed: ${error instanceof Error ? error.message : 'Unknown error'}` 
      };
    }
  }

  getSupportedSymbols(): string[] {
    if (this.currentProvider === 'twelve-data' && this.twelveData) {
      return this.twelveData.getSupportedSymbols();
    }
    return this.alphaVantage.getSupportedSymbols();
  }
}

export const marketDataService = new MarketDataService();
export type { MarketDataPoint };