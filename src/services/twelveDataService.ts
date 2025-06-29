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

interface TwelveDataQuoteResponse {
  symbol: string;
  name: string;
  exchange: string;
  mic_code: string;
  currency: string;
  datetime: string;
  timestamp: number;
  open: string;
  high: string;
  low: string;
  close: string;
  volume: string;
  previous_close: string;
  change: string;
  percent_change: string;
  average_volume: string;
  is_market_open: boolean;
}

interface TwelveDataTimeSeriesResponse {
  meta: {
    symbol: string;
    interval: string;
    currency: string;
    exchange_timezone: string;
    exchange: string;
    mic_code: string;
    type: string;
  };
  values: Array<{
    datetime: string;
    open: string;
    high: string;
    low: string;
    close: string;
    volume?: string;
  }>;
  status: string;
}

interface RequestTracker {
  count: number;
  date: string;
  resetTime: number;
}

class TwelveDataService {
  private apiKey: string;
  private baseUrl = 'https://api.twelvedata.com';
  private cache = new Map<string, { data: any; timestamp: number }>();
  private cacheTimeout = 300000; // 5 minute cache (increased from 1 minute)
  private rateLimitDelay = 1000; // 1 second between requests
  private lastRequestTime = 0;
  
  // Daily request limiting
  private readonly DAILY_LIMIT = 799;
  private requestTracker: RequestTracker;
  private readonly STORAGE_KEY = 'twelve_data_requests';

  constructor() {
    this.apiKey = import.meta.env.VITE_TWELVE_DATA_API_KEY || 'demo';
    if (this.apiKey === 'demo') {
      console.warn('Using demo API key for Twelve Data. Please set VITE_TWELVE_DATA_API_KEY for production use.');
    }
    
    // Initialize request tracking
    this.initializeRequestTracker();
  }

  private initializeRequestTracker(): void {
    const today = new Date().toDateString();
    const stored = localStorage.getItem(this.STORAGE_KEY);
    
    if (stored) {
      try {
        const parsed: RequestTracker = JSON.parse(stored);
        
        // Reset if it's a new day
        if (parsed.date !== today) {
          this.requestTracker = {
            count: 0,
            date: today,
            resetTime: this.getNextResetTime()
          };
        } else {
          this.requestTracker = parsed;
        }
      } catch (error) {
        console.warn('Failed to parse stored request tracker, resetting:', error);
        this.requestTracker = {
          count: 0,
          date: today,
          resetTime: this.getNextResetTime()
        };
      }
    } else {
      this.requestTracker = {
        count: 0,
        date: today,
        resetTime: this.getNextResetTime()
      };
    }
    
    this.saveRequestTracker();
  }

  private getNextResetTime(): number {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);
    return tomorrow.getTime();
  }

  private saveRequestTracker(): void {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.requestTracker));
    } catch (error) {
      console.warn('Failed to save request tracker:', error);
    }
  }

  private incrementRequestCount(): void {
    const today = new Date().toDateString();
    
    // Reset if it's a new day
    if (this.requestTracker.date !== today) {
      this.requestTracker = {
        count: 1,
        date: today,
        resetTime: this.getNextResetTime()
      };
    } else {
      this.requestTracker.count++;
    }
    
    this.saveRequestTracker();
  }

  private canMakeRequest(): boolean {
    const today = new Date().toDateString();
    
    // Reset if it's a new day
    if (this.requestTracker.date !== today) {
      this.requestTracker = {
        count: 0,
        date: today,
        resetTime: this.getNextResetTime()
      };
      this.saveRequestTracker();
      return true;
    }
    
    return this.requestTracker.count < this.DAILY_LIMIT;
  }

  public getRequestStatus(): {
    remaining: number;
    total: number;
    resetTime: number;
    canRequest: boolean;
  } {
    return {
      remaining: Math.max(0, this.DAILY_LIMIT - this.requestTracker.count),
      total: this.DAILY_LIMIT,
      resetTime: this.requestTracker.resetTime,
      canRequest: this.canMakeRequest()
    };
  }

  private async rateLimitedFetch(url: string): Promise<Response | null> {
    // Check daily limit first
    if (!this.canMakeRequest()) {
      const resetTime = new Date(this.requestTracker.resetTime);
      console.warn(`Twelve Data daily limit reached (${this.DAILY_LIMIT} requests). Resets at: ${resetTime.toLocaleString()}`);
      throw new Error(`Daily API limit reached. Resets at ${resetTime.toLocaleTimeString()}`);
    }

    const now = Date.now();
    const timeSinceLastRequest = now - this.lastRequestTime;
    
    if (timeSinceLastRequest < this.rateLimitDelay) {
      const waitTime = this.rateLimitDelay - timeSinceLastRequest;
      await new Promise(resolve => setTimeout(resolve, waitTime));
    }
    
    this.lastRequestTime = Date.now();
    
    // Increment request count before making the request
    this.incrementRequestCount();
    
    return fetch(url);
  }

  private getCacheKey(symbol: string, interval?: string): string {
    return `twelve_${symbol}_${interval || 'quote'}`;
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

  private convertSymbolFormat(symbol: string): string {
    // Twelve Data uses different symbol formats
    const symbolMap: Record<string, string> = {
      'XAUUSD': 'XAU/USD',
      'XAGUSD': 'XAG/USD',
      'XPTUSD': 'XPT/USD',
      'XPDUSD': 'XPD/USD',
      'USOIL': 'WTI/USD',
      'UKOIL': 'BRENT/USD',
      'NATGAS': 'NG/USD',
      'COPPER': 'HG/USD',
      'US30': 'DJI',
      'US500': 'SPX',
      'NAS100': 'IXIC',
      'GER40': 'DAX',
      'UK100': 'UKX',
      'FRA40': 'CAC',
      'JPN225': 'N225',
      'AUS200': 'AXJO',
      'BTCUSD': 'BTC/USD',
      'ETHUSD': 'ETH/USD',
      'LTCUSD': 'LTC/USD',
      'XRPUSD': 'XRP/USD',
      'ADAUSD': 'ADA/USD',
      'DOTUSD': 'DOT/USD',
    };

    // Handle forex pairs (EURUSD -> EUR/USD)
    if (symbol.length === 6 && !symbolMap[symbol]) {
      return `${symbol.substring(0, 3)}/${symbol.substring(3, 6)}`;
    }

    return symbolMap[symbol] || symbol;
  }

  async getQuote(symbol: string): Promise<MarketDataPoint | null> {
    const cacheKey = this.getCacheKey(symbol);
    const cached = this.getFromCache(cacheKey);
    if (cached) return cached;

    try {
      const twelveDataSymbol = this.convertSymbolFormat(symbol);
      const url = `${this.baseUrl}/quote?symbol=${twelveDataSymbol}&apikey=${this.apiKey}`;
      
      const response = await this.rateLimitedFetch(url);
      if (!response) return null;
      
      const data: TwelveDataQuoteResponse = await response.json();
      
      if (data.close && !data.close.includes('API')) {
        const price = parseFloat(data.close);
        const change = parseFloat(data.change);
        const changePercent = parseFloat(data.percent_change);
        
        const result: MarketDataPoint = {
          symbol,
          price,
          change,
          changePercent,
          timestamp: new Date(data.datetime),
          volume: data.volume ? parseFloat(data.volume) : undefined,
          high: parseFloat(data.high),
          low: parseFloat(data.low),
          open: parseFloat(data.open),
        };
        
        this.setCache(cacheKey, result);
        return result;
      }
      
      return null;
    } catch (error) {
      console.error(`Error fetching Twelve Data quote for ${symbol}:`, error);
      throw error; // Re-throw to allow fallback handling
    }
  }

  async getTimeSeriesData(symbol: string, interval: '1min' | '5min' | '15min' | '30min' | '1h' | '1day' = '5min'): Promise<any[]> {
    const cacheKey = this.getCacheKey(symbol, interval);
    const cached = this.getFromCache(cacheKey);
    if (cached) return cached;

    try {
      const twelveDataSymbol = this.convertSymbolFormat(symbol);
      const url = `${this.baseUrl}/time_series?symbol=${twelveDataSymbol}&interval=${interval}&outputsize=100&apikey=${this.apiKey}`;
      
      const response = await this.rateLimitedFetch(url);
      if (!response) return [];
      
      const data: TwelveDataTimeSeriesResponse = await response.json();
      
      if (data.values && Array.isArray(data.values)) {
        const result = data.values
          .map(value => ({
            timestamp: new Date(value.datetime),
            open: parseFloat(value.open),
            high: parseFloat(value.high),
            low: parseFloat(value.low),
            close: parseFloat(value.close),
            volume: value.volume ? parseFloat(value.volume) : undefined,
          }))
          .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
        
        this.setCache(cacheKey, result);
        return result;
      }
      
      return [];
    } catch (error) {
      console.error(`Error fetching Twelve Data time series for ${symbol}:`, error);
      throw error; // Re-throw to allow fallback handling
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
      // Forex
      'EURUSD', 'GBPUSD', 'USDJPY', 'USDCHF', 'AUDUSD', 'USDCAD', 'NZDUSD',
      'EURJPY', 'EURGBP', 'EURAUD', 'EURCHF', 'EURCAD', 'EURNZD',
      'GBPJPY', 'GBPAUD', 'GBPCHF', 'GBPCAD', 'GBPNZD',
      'AUDJPY', 'AUDCHF', 'AUDCAD', 'AUDNZD',
      'CADJPY', 'CADCHF', 'CHFJPY', 'NZDJPY', 'NZDCHF', 'NZDCAD',
      // Metals
      'XAUUSD', 'XAGUSD', 'XPTUSD', 'XPDUSD',
      // Commodities
      'USOIL', 'UKOIL', 'NATGAS', 'COPPER',
      // Indices
      'US30', 'US500', 'NAS100', 'GER40', 'UK100', 'FRA40', 'JPN225', 'AUS200',
      // Crypto
      'BTCUSD', 'ETHUSD', 'LTCUSD', 'XRPUSD', 'ADAUSD', 'DOTUSD',
    ];
  }

  // Check API status
  async checkApiStatus(): Promise<{ status: 'ok' | 'error'; message: string }> {
    try {
      const requestStatus = this.getRequestStatus();
      
      if (!requestStatus.canRequest) {
        const resetTime = new Date(requestStatus.resetTime);
        return { 
          status: 'error', 
          message: `Daily limit reached (${requestStatus.total}). Resets at ${resetTime.toLocaleTimeString()}` 
        };
      }

      const testQuote = await this.getQuote('EURUSD');
      if (testQuote) {
        return { 
          status: 'ok', 
          message: `Twelve Data connected (${requestStatus.remaining}/${requestStatus.total} requests remaining)` 
        };
      } else {
        return { status: 'error', message: 'No data from Twelve Data API' };
      }
    } catch (error) {
      const requestStatus = this.getRequestStatus();
      if (error instanceof Error && error.message.includes('Daily API limit reached')) {
        return { 
          status: 'error', 
          message: `Daily limit reached (${requestStatus.total}). Auto-switching to demo mode.` 
        };
      }
      
      return { 
        status: 'error', 
        message: `Twelve Data API failed: ${error instanceof Error ? error.message : 'Unknown error'}` 
      };
    }
  }
}

export const twelveDataService = new TwelveDataService();
export type { MarketDataPoint };