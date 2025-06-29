import { useState, useEffect, useCallback } from 'react';
import { TradingPair, TradeSignal, ScannerSettings, Alert, TimeframeTrend } from '../types/trading';
import { marketDataService, MarketDataPoint } from '../services/marketDataService';

// Comprehensive list of trading instruments
const FOREX_MAJORS = ['EURUSD', 'GBPUSD', 'USDJPY', 'USDCHF', 'AUDUSD', 'USDCAD', 'NZDUSD'];
const FOREX_MINORS = ['EURJPY', 'EURGBP', 'EURAUD', 'EURCHF', 'EURCAD', 'EURNZD', 'GBPJPY', 'GBPAUD', 'GBPCHF', 'GBPCAD', 'GBPNZD', 'AUDJPY', 'AUDCHF', 'AUDCAD', 'AUDNZD', 'CADJPY', 'CADCHF', 'CHFJPY', 'NZDJPY', 'NZDCHF', 'NZDCAD'];
const FOREX_EXOTICS = ['USDTRY', 'USDZAR', 'USDMXN', 'USDSEK', 'USDNOK', 'USDPLN', 'USDHUF', 'USDCZK', 'USDDKK', 'EURPLN', 'EURTRY', 'EURHUF', 'EURCZK', 'EURSEK', 'EURNOK', 'GBPPLN', 'GBPTRY', 'GBPSEK', 'GBPNOK'];
const METALS = ['XAUUSD', 'XAGUSD', 'XPTUSD', 'XPDUSD'];
const COMMODITIES = ['USOIL', 'UKOIL', 'NATGAS', 'COPPER'];
const INDICES = ['US30', 'US500', 'NAS100', 'GER40', 'UK100', 'FRA40', 'JPN225', 'AUS200'];
const CRYPTO_MAJORS = ['BTCUSD', 'ETHUSD', 'LTCUSD', 'XRPUSD', 'ADAUSD', 'DOTUSD'];

const TIMEFRAMES = ['M5', 'M15', 'M30', 'H1', 'H4', 'H8'];

// Scanning configuration for Twelve Data
const TWELVE_DATA_DAILY_SCANS = 150;
const SCAN_STORAGE_KEY = 'trading_scan_data';
const SIGNALS_STORAGE_KEY = 'trading_signals_data';

interface ScanTracker {
  count: number;
  date: string;
  resetTime: number;
  lastScanTime: number;
}

interface StoredSignal extends TradeSignal {
  scanId: string;
  expiresAt: Date;
}

// Fallback to mock data for symbols not supported by APIs
const getBasePrice = (symbol: string): number => {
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
};

export const useTradingData = () => {
  const [settings, setSettings] = useState<ScannerSettings>({
    fastEMA: 50,
    slowEMA: 200,
    // Multiple EMA Stack
    ema1: 8,
    ema2: 21,
    ema3: 55,
    ema4: 89,
    ema5: 144,
    // RSI settings
    rsiPeriod: 14,
    rsiOverbought: 70,
    rsiOversold: 30,
    // Higher TF settings
    higherTFMultiplier: 4,
    riskPercent: 1,
    accountBalance: 10000,
    timeframes: TIMEFRAMES,
    symbols: FOREX_MAJORS,
    alertsEnabled: true,
    autoTradeEnabled: false,
    primaryBoard: 'combined',
    confluenceThreshold: 0.7,
  });

  const [tradingPairs, setTradingPairs] = useState<TradingPair[]>([]);
  const [activeSignals, setActiveSignals] = useState<TradeSignal[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [marketDataCache, setMarketDataCache] = useState<Map<string, MarketDataPoint>>(new Map());
  const [apiStatus, setApiStatus] = useState<{ status: 'ok' | 'error' | 'checking'; message: string }>({
    status: 'checking',
    message: 'Connecting to Twelve Data...'
  });
  const [dataProvider, setDataProvider] = useState<'alpha-vantage' | 'twelve-data' | 'demo'>('twelve-data');
  const [twelveDataStatus, setTwelveDataStatus] = useState<{
    remaining: number;
    total: number;
    resetTime: number;
    canRequest: boolean;
  } | null>(null);
  const [scanTracker, setScanTracker] = useState<ScanTracker | null>(null);
  const [nextScanTime, setNextScanTime] = useState<Date | null>(null);

  // Initialize scan tracking
  useEffect(() => {
    const initializeScanTracker = () => {
      const today = new Date().toDateString();
      const stored = localStorage.getItem(SCAN_STORAGE_KEY);
      
      let tracker: ScanTracker;
      
      if (stored) {
        try {
          const parsed: ScanTracker = JSON.parse(stored);
          
          // Reset if it's a new day
          if (parsed.date !== today) {
            tracker = {
              count: 0,
              date: today,
              resetTime: getNextResetTime(),
              lastScanTime: 0
            };
          } else {
            tracker = parsed;
          }
        } catch (error) {
          console.warn('Failed to parse stored scan tracker, resetting:', error);
          tracker = {
            count: 0,
            date: today,
            resetTime: getNextResetTime(),
            lastScanTime: 0
          };
        }
      } else {
        tracker = {
          count: 0,
          date: today,
          resetTime: getNextResetTime(),
          lastScanTime: 0
        };
      }
      
      setScanTracker(tracker);
      saveScanTracker(tracker);
      
      // Calculate next scan time
      if (tracker.count < TWELVE_DATA_DAILY_SCANS) {
        const scanInterval = (24 * 60 * 60 * 1000) / TWELVE_DATA_DAILY_SCANS; // Distribute scans evenly over 24 hours
        const nextScan = new Date(tracker.lastScanTime + scanInterval);
        setNextScanTime(nextScan);
      }
    };

    initializeScanTracker();
  }, []);

  const getNextResetTime = (): number => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);
    return tomorrow.getTime();
  };

  const saveScanTracker = (tracker: ScanTracker) => {
    try {
      localStorage.setItem(SCAN_STORAGE_KEY, JSON.stringify(tracker));
    } catch (error) {
      console.warn('Failed to save scan tracker:', error);
    }
  };

  const canPerformScan = (): boolean => {
    if (!scanTracker) return false;
    if (dataProvider !== 'twelve-data') return true; // No limits for other providers
    
    const today = new Date().toDateString();
    
    // Reset if it's a new day
    if (scanTracker.date !== today) {
      return true;
    }
    
    return scanTracker.count < TWELVE_DATA_DAILY_SCANS;
  };

  const getTimeUntilNextScan = (): number => {
    if (!scanTracker || !nextScanTime) return 0;
    return Math.max(0, nextScanTime.getTime() - Date.now());
  };

  const loadStoredSignals = (): StoredSignal[] => {
    try {
      const stored = localStorage.getItem(SIGNALS_STORAGE_KEY);
      if (stored) {
        const signals: StoredSignal[] = JSON.parse(stored);
        // Filter out expired signals
        const validSignals = signals.filter(signal => new Date(signal.expiresAt) > new Date());
        
        // Save back only valid signals
        if (validSignals.length !== signals.length) {
          saveStoredSignals(validSignals);
        }
        
        return validSignals;
      }
    } catch (error) {
      console.warn('Failed to load stored signals:', error);
    }
    return [];
  };

  const saveStoredSignals = (signals: StoredSignal[]) => {
    try {
      localStorage.setItem(SIGNALS_STORAGE_KEY, JSON.stringify(signals));
    } catch (error) {
      console.warn('Failed to save signals:', error);
    }
  };

  // Initialize with Twelve Data as default provider
  useEffect(() => {
    marketDataService.setProvider('twelve-data');
  }, []);

  // Update Twelve Data status periodically
  useEffect(() => {
    const updateTwelveDataStatus = () => {
      const status = marketDataService.getTwelveDataRequestStatus();
      setTwelveDataStatus(status);
    };

    updateTwelveDataStatus();
    const interval = setInterval(updateTwelveDataStatus, 30000); // Update every 30 seconds
    return () => clearInterval(interval);
  }, []);

  // Load stored signals on mount
  useEffect(() => {
    const storedSignals = loadStoredSignals();
    if (storedSignals.length > 0) {
      setActiveSignals(storedSignals.map(s => ({
        symbol: s.symbol,
        direction: s.direction,
        entry: s.entry,
        stopLoss: s.stopLoss,
        takeProfit1: s.takeProfit1,
        takeProfit2: s.takeProfit2,
        takeProfit3: s.takeProfit3,
        riskRewardRatio: s.riskRewardRatio,
        lotSize: s.lotSize,
        timestamp: new Date(s.timestamp),
        confluenceScore: s.confluenceScore,
        signalQuality: s.signalQuality,
        analysisBoard: s.analysisBoard,
      })));
      
      setAlerts(prev => [{
        id: Math.random().toString(36),
        type: 'consensus',
        symbol: 'SYSTEM',
        message: `Loaded ${storedSignals.length} stored signals from previous scans`,
        timestamp: new Date(),
        read: false,
      }, ...prev].slice(0, 50));
    }
  }, []);

  // Check API status on mount and when provider changes
  useEffect(() => {
    const checkApi = async () => {
      setApiStatus({ status: 'checking', message: 'Connecting to data provider...' });
      const status = await marketDataService.checkApiStatus();
      setApiStatus(status);
      
      // Update Twelve Data status after API check
      if (dataProvider === 'twelve-data') {
        const tdStatus = marketDataService.getTwelveDataRequestStatus();
        setTwelveDataStatus(tdStatus);
      }
    };
    checkApi();
  }, [dataProvider]);

  const handleProviderChange = useCallback((provider: 'alpha-vantage' | 'twelve-data' | 'demo') => {
    setDataProvider(provider);
    marketDataService.setProvider(provider);
    
    // Clear cache when switching providers
    setMarketDataCache(new Map());
    
    // Add alert about provider change
    const providerNames = {
      'alpha-vantage': 'Alpha Vantage',
      'twelve-data': 'Twelve Data',
      'demo': 'Demo Mode'
    };
    
    setAlerts(prev => [{
      id: Math.random().toString(36),
      type: 'consensus',
      symbol: 'SYSTEM',
      message: `Switched to ${providerNames[provider]} data source`,
      timestamp: new Date(),
      read: false,
    }, ...prev].slice(0, 50));
  }, []);

  const getMarketData = useCallback(async (symbol: string): Promise<MarketDataPoint> => {
    // Check cache first
    const cached = marketDataCache.get(symbol);
    if (cached && Date.now() - cached.timestamp.getTime() < 300000) { // 5 minute cache for stored data
      return cached;
    }

    try {
      // Try to get real market data
      const realData = await marketDataService.getQuote(symbol);
      if (realData) {
        setMarketDataCache(prev => new Map(prev.set(symbol, realData)));
        return realData;
      }
    } catch (error) {
      console.warn(`Failed to fetch data for ${symbol}, using fallback:`, error);
    }

    // Fallback to mock data
    const mockPrice = getBasePrice(symbol);
    const mockData: MarketDataPoint = {
      symbol,
      price: mockPrice,
      change: (Math.random() - 0.5) * (mockPrice * 0.02),
      changePercent: (Math.random() - 0.5) * 2,
      timestamp: new Date(),
    };
    
    return mockData;
  }, [marketDataCache]);

  const calculateEMA = useCallback(async (period: number, timeframe: string, symbol: string) => {
    try {
      // Map our timeframes to API intervals
      const intervalMap: Record<string, string> = {
        'M5': '5min',
        'M15': '15min',
        'M30': '30min',
        'H1': '60min',
        'H4': 'daily', // Approximate with daily data
        'H8': 'daily', // Approximate with daily data
      };

      const interval = intervalMap[timeframe] || '5min';
      const timeSeriesData = await marketDataService.getTimeSeriesData(symbol, interval);
      
      if (timeSeriesData.length > 0) {
        const closePrices = timeSeriesData.map(d => d.close);
        const emaValues = marketDataService.calculateEMA(closePrices, period);
        return emaValues[emaValues.length - 1] || getBasePrice(symbol);
      }
    } catch (error) {
      console.warn(`EMA calculation failed for ${symbol}, using fallback:`, error);
    }

    // Fallback calculation
    const baseValue = getBasePrice(symbol);
    const timeframeIndex = TIMEFRAMES.indexOf(timeframe);
    const timeframeMultiplier = timeframeIndex * 0.001;
    const periodMultiplier = period * 0.0001;
    const randomFactor = (Math.random() - 0.5) * 0.01;
    return baseValue + timeframeMultiplier + periodMultiplier + randomFactor;
  }, []);

  const calculateRSI = useCallback(async (timeframe: string, symbol: string) => {
    try {
      const intervalMap: Record<string, string> = {
        'M5': '5min',
        'M15': '15min',
        'M30': '30min',
        'H1': '60min',
        'H4': 'daily',
        'H8': 'daily',
      };

      const interval = intervalMap[timeframe] || '5min';
      const timeSeriesData = await marketDataService.getTimeSeriesData(symbol, interval);
      
      if (timeSeriesData.length > 0) {
        const closePrices = timeSeriesData.map(d => d.close);
        const rsiValues = marketDataService.calculateRSI(closePrices, settings.rsiPeriod);
        return rsiValues[rsiValues.length - 1] || 50;
      }
    } catch (error) {
      console.warn(`RSI calculation failed for ${symbol}, using fallback:`, error);
    }

    // Fallback calculation
    const baseRSI = 50;
    const timeframeIndex = TIMEFRAMES.indexOf(timeframe);
    const volatility = (Math.random() - 0.5) * 40;
    const trendBias = timeframeIndex * 2;
    return Math.max(0, Math.min(100, baseRSI + volatility + trendBias));
  }, [settings.rsiPeriod]);

  const getHigherTimeframeBias = useCallback(async (currentTF: string, symbol: string) => {
    const currentIndex = TIMEFRAMES.indexOf(currentTF);
    const higherTFIndex = Math.min(currentIndex + settings.higherTFMultiplier, TIMEFRAMES.length - 1);
    const higherTF = TIMEFRAMES[higherTFIndex];
    
    const fastEMA = await calculateEMA(settings.fastEMA, higherTF, symbol);
    const slowEMA = await calculateEMA(settings.slowEMA, higherTF, symbol);
    
    const difference = fastEMA - slowEMA;
    const threshold = getBasePrice(symbol) * 0.001;
    
    if (Math.abs(difference) < threshold) return 'neutral';
    return difference > 0 ? 'bullish' : 'bearish';
  }, [settings.fastEMA, settings.slowEMA, settings.higherTFMultiplier, calculateEMA]);

  const calculateEMAStack = useCallback(async (timeframe: string, symbol: string) => {
    const emas = await Promise.all([
      calculateEMA(settings.ema1, timeframe, symbol),
      calculateEMA(settings.ema2, timeframe, symbol),
      calculateEMA(settings.ema3, timeframe, symbol),
      calculateEMA(settings.ema4, timeframe, symbol),
      calculateEMA(settings.ema5, timeframe, symbol),
    ]);

    // Check if EMAs are properly stacked
    let bullishStack = true;
    let bearishStack = true;
    
    for (let i = 0; i < emas.length - 1; i++) {
      if (emas[i] <= emas[i + 1]) bullishStack = false;
      if (emas[i] >= emas[i + 1]) bearishStack = false;
    }

    // Calculate alignment score (0-1)
    let alignmentScore = 0;
    const totalComparisons = emas.length - 1;
    
    for (let i = 0; i < emas.length - 1; i++) {
      const diff = Math.abs(emas[i] - emas[i + 1]);
      const basePrice = getBasePrice(symbol);
      const normalizedDiff = diff / (basePrice * 0.01);
      alignmentScore += Math.min(1, normalizedDiff);
    }
    alignmentScore = alignmentScore / totalComparisons;

    let direction: 'bullish' | 'bearish' | 'neutral' = 'neutral';
    if (bullishStack) direction = 'bullish';
    else if (bearishStack) direction = 'bearish';

    return {
      direction,
      alignment: alignmentScore,
      emas,
    };
  }, [settings.ema1, settings.ema2, settings.ema3, settings.ema4, settings.ema5, calculateEMA]);

  const generateTimeframeTrend = useCallback(async (timeframe: string, symbol: string): Promise<TimeframeTrend> => {
    const [fastEMA, slowEMA, rsiValue, higherTFBias, emaStack] = await Promise.all([
      calculateEMA(settings.fastEMA, timeframe, symbol),
      calculateEMA(settings.slowEMA, timeframe, symbol),
      calculateRSI(timeframe, symbol),
      getHigherTimeframeBias(timeframe, symbol),
      calculateEMAStack(timeframe, symbol),
    ]);
    
    // EMA Cross Analysis
    const emaDifference = fastEMA - slowEMA;
    const threshold = getBasePrice(symbol) * 0.001;
    let emaCross: 'bullish' | 'bearish' | 'neutral' = 'neutral';
    
    if (Math.abs(emaDifference) > threshold) {
      emaCross = emaDifference > 0 ? 'bullish' : 'bearish';
    }

    // RSI Filter
    let rsiFilter: 'bullish' | 'bearish' | 'neutral' = 'neutral';
    if (rsiValue > settings.rsiOversold && rsiValue < settings.rsiOverbought) {
      rsiFilter = emaCross; // RSI confirms if not in extreme zones
    } else if (rsiValue <= settings.rsiOversold) {
      rsiFilter = 'bullish'; // Oversold, potential bullish reversal
    } else if (rsiValue >= settings.rsiOverbought) {
      rsiFilter = 'bearish'; // Overbought, potential bearish reversal
    }

    // Calculate confluence score
    let confluenceScore = 0;
    const factors = [emaCross, higherTFBias, rsiFilter, emaStack.direction];
    const bullishCount = factors.filter(f => f === 'bullish').length;
    const bearishCount = factors.filter(f => f === 'bearish').length;
    
    if (bullishCount >= 3) confluenceScore = bullishCount / 4;
    else if (bearishCount >= 3) confluenceScore = bearishCount / 4;

    // Overall direction based on confluence
    let direction: 'bullish' | 'bearish' | 'neutral' = 'neutral';
    if (confluenceScore >= settings.confluenceThreshold) {
      direction = bullishCount > bearishCount ? 'bullish' : 'bearish';
    }

    return {
      timeframe,
      direction,
      fastEMA,
      slowEMA,
      strength: Math.abs(emaDifference) * (symbol.includes('JPY') ? 100 : 10000),
      emaCross,
      higherTFBias,
      rsiFilter,
      emaStack: emaStack.direction,
      rsiValue,
      emaStackAlignment: emaStack.alignment,
      confluenceScore,
    };
  }, [settings, calculateEMA, calculateRSI, getHigherTimeframeBias, calculateEMAStack]);

  const calculateConsensus = useCallback((trends: TimeframeTrend[]) => {
    const bullishCount = trends.filter(t => t.direction === 'bullish').length;
    const bearishCount = trends.filter(t => t.direction === 'bearish').length;
    const totalCount = trends.length;

    let consensus: 'bullish' | 'bearish' | 'neutral' = 'neutral';
    let strength = 0;

    if (bullishCount >= Math.ceil(totalCount * 0.6)) {
      consensus = 'bullish';
      strength = bullishCount / totalCount;
    } else if (bearishCount >= Math.ceil(totalCount * 0.6)) {
      consensus = 'bearish';
      strength = bearishCount / totalCount;
    }

    return { consensus, strength };
  }, []);

  const analyzeEMACrossBoard = useCallback((trends: TimeframeTrend[]) => {
    const emaCrossSignals = trends.map(t => t.emaCross);
    const higherTFBiases = trends.map(t => t.higherTFBias);
    const rsiConfirmations = trends.filter(t => t.rsiFilter === t.emaCross).length;
    
    const bullishCross = emaCrossSignals.filter(s => s === 'bullish').length;
    const bearishCross = emaCrossSignals.filter(s => s === 'bearish').length;
    const bullishBias = higherTFBiases.filter(b => b === 'bullish').length;
    const bearishBias = higherTFBiases.filter(b => b === 'bearish').length;
    
    let signal: 'bullish' | 'bearish' | 'neutral' = 'neutral';
    let strength = 0;
    
    if (bullishCross >= 4 && bullishBias >= 3) {
      signal = 'bullish';
      strength = (bullishCross + bullishBias) / (trends.length * 2);
    } else if (bearishCross >= 4 && bearishBias >= 3) {
      signal = 'bearish';
      strength = (bearishCross + bearishBias) / (trends.length * 2);
    }

    return {
      signal,
      strength,
      higherTFBias: bullishBias > bearishBias ? 'bullish' : bearishBias > bullishBias ? 'bearish' : 'neutral',
      rsiConfirmation: rsiConfirmations >= trends.length * 0.6,
    };
  }, []);

  const analyzeEMAStackBoard = useCallback((trends: TimeframeTrend[]) => {
    const stackSignals = trends.map(t => t.emaStack);
    const alignments = trends.map(t => t.emaStackAlignment);
    
    const bullishStack = stackSignals.filter(s => s === 'bullish').length;
    const bearishStack = stackSignals.filter(s => s === 'bearish').length;
    const avgAlignment = alignments.reduce((a, b) => a + b, 0) / alignments.length;
    
    let signal: 'bullish' | 'bearish' | 'neutral' = 'neutral';
    let stackQuality: 'strong' | 'moderate' | 'weak' = 'weak';
    
    if (bullishStack >= 4) {
      signal = 'bullish';
    } else if (bearishStack >= 4) {
      signal = 'bearish';
    }
    
    if (avgAlignment > 0.7) stackQuality = 'strong';
    else if (avgAlignment > 0.4) stackQuality = 'moderate';

    return {
      signal,
      alignment: avgAlignment,
      stackQuality,
      momentum: avgAlignment > 0.6 ? 'increasing' : avgAlignment < 0.3 ? 'decreasing' : 'stable',
    };
  }, []);

  const generateTradeSignal = useCallback((pair: TradingPair): TradeSignal | null => {
    if (pair.consensus === 'neutral') return null;

    const avgConfluence = pair.trends.reduce((sum, t) => sum + t.confluenceScore, 0) / pair.trends.length;
    if (avgConfluence < settings.confluenceThreshold) return null;

    const entry = pair.price;
    const basePrice = getBasePrice(pair.symbol);
    const atrValue = basePrice * (pair.symbol.startsWith('XAU') ? 0.01 : 
                                 pair.symbol.startsWith('XAG') ? 0.02 :
                                 pair.symbol.includes('OIL') ? 0.02 :
                                 pair.symbol.startsWith('BTC') ? 0.03 :
                                 0.001);
    
    const direction = pair.consensus === 'bullish' ? 'buy' : 'sell';
    
    const stopLoss = direction === 'buy' 
      ? entry - (atrValue * 2)
      : entry + (atrValue * 2);
    
    const riskAmount = Math.abs(entry - stopLoss);
    const takeProfit1 = direction === 'buy' 
      ? entry + riskAmount
      : entry - riskAmount;
    const takeProfit2 = direction === 'buy' 
      ? entry + (riskAmount * 2)
      : entry - (riskAmount * 2);
    const takeProfit3 = direction === 'buy' 
      ? entry + (riskAmount * 3)
      : entry - (riskAmount * 3);

    const riskAmountMoney = settings.accountBalance * (settings.riskPercent / 100);
    
    let contractSize = 100000;
    if (pair.symbol.startsWith('XAU')) contractSize = 100;
    if (pair.symbol.startsWith('XAG')) contractSize = 5000;
    if (pair.symbol.includes('OIL')) contractSize = 1000;
    if (pair.symbol.startsWith('BTC')) contractSize = 1;
    
    const lotSize = Math.round((riskAmountMoney / (riskAmount * contractSize)) * 100) / 100;

    // Determine analysis board and signal quality
    let analysisBoard: 'ema-cross' | 'ema-stack' | 'combined' = 'combined';
    let signalQuality: 'high' | 'medium' | 'low' = 'medium';
    
    if (pair.emaCrossBoard.signal === pair.consensus && pair.emaCrossBoard.rsiConfirmation) {
      analysisBoard = 'ema-cross';
      signalQuality = 'high';
    } else if (pair.emaStackBoard.signal === pair.consensus && pair.emaStackBoard.stackQuality === 'strong') {
      analysisBoard = 'ema-stack';
      signalQuality = 'high';
    }
    
    if (avgConfluence > 0.8) signalQuality = 'high';
    else if (avgConfluence < 0.6) signalQuality = 'low';

    return {
      symbol: pair.symbol,
      direction,
      entry,
      stopLoss,
      takeProfit1,
      takeProfit2,
      takeProfit3,
      riskRewardRatio: 1,
      lotSize: Math.max(0.01, lotSize),
      timestamp: new Date(),
      confluenceScore: avgConfluence,
      signalQuality,
      analysisBoard,
    };
  }, [settings.accountBalance, settings.riskPercent, settings.confluenceThreshold]);

  const updateTradingData = useCallback(async () => {
    if (!canPerformScan()) {
      console.log('Scan limit reached for today, using stored data');
      return;
    }

    setIsScanning(true);
    
    try {
      // Update scan tracker
      if (scanTracker && dataProvider === 'twelve-data') {
        const now = Date.now();
        const updatedTracker = {
          ...scanTracker,
          count: scanTracker.count + 1,
          lastScanTime: now
        };
        setScanTracker(updatedTracker);
        saveScanTracker(updatedTracker);
        
        // Calculate next scan time
        const scanInterval = (24 * 60 * 60 * 1000) / TWELVE_DATA_DAILY_SCANS;
        setNextScanTime(new Date(now + scanInterval));
      }

      // Check if we can make requests (for Twelve Data)
      if (dataProvider === 'twelve-data') {
        const tdStatus = marketDataService.getTwelveDataRequestStatus();
        if (tdStatus && !tdStatus.canRequest) {
          // Auto-switch to demo mode if limit reached
          console.log('Twelve Data limit reached, switching to demo mode');
          setDataProvider('demo');
          marketDataService.setProvider('demo');
          
          setAlerts(prev => [{
            id: Math.random().toString(36),
            type: 'consensus',
            symbol: 'SYSTEM',
            message: 'Twelve Data daily limit reached. Auto-switched to Demo Mode.',
            timestamp: new Date(),
            read: false,
          }, ...prev].slice(0, 50));
        }
      }

      // Get market data for all symbols
      const marketDataPromises = settings.symbols.map(symbol => getMarketData(symbol));
      const marketDataResults = await Promise.all(marketDataPromises);
      
      // Process each symbol
      const newPairs: TradingPair[] = [];
      
      for (let i = 0; i < settings.symbols.length; i++) {
        const symbol = settings.symbols[i];
        const marketData = marketDataResults[i];
        
        if (!marketData) continue;
        
        // Generate trends for all timeframes
        const trendPromises = settings.timeframes.map(tf => generateTimeframeTrend(tf, symbol));
        const trends = await Promise.all(trendPromises);
        
        const { consensus, strength } = calculateConsensus(trends);
        const emaCrossBoard = analyzeEMACrossBoard(trends);
        const emaStackBoard = analyzeEMAStackBoard(trends);

        newPairs.push({
          symbol,
          price: marketData.price,
          change: marketData.change,
          changePercent: marketData.changePercent,
          trends,
          consensus,
          consensusStrength: strength,
          emaCrossBoard,
          emaStackBoard,
        });
      }

      setTradingPairs(newPairs);

      // Generate new signals
      const newSignals: TradeSignal[] = [];
      const scanId = Math.random().toString(36);
      const signalExpiryTime = new Date(Date.now() + (24 * 60 * 60 * 1000)); // 24 hours
      
      newPairs.forEach(pair => {
        const signal = generateTradeSignal(pair);
        if (signal) {
          newSignals.push(signal);
        }
      });

      // Merge with existing stored signals
      const existingStoredSignals = loadStoredSignals();
      const newStoredSignals: StoredSignal[] = [
        ...existingStoredSignals,
        ...newSignals.map(signal => ({
          ...signal,
          scanId,
          expiresAt: signalExpiryTime
        }))
      ];

      // Keep only the most recent 100 signals to prevent storage bloat
      const trimmedSignals = newStoredSignals
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
        .slice(0, 100);

      saveStoredSignals(trimmedSignals);
      setActiveSignals(trimmedSignals.map(s => ({
        symbol: s.symbol,
        direction: s.direction,
        entry: s.entry,
        stopLoss: s.stopLoss,
        takeProfit1: s.takeProfit1,
        takeProfit2: s.takeProfit2,
        takeProfit3: s.takeProfit3,
        riskRewardRatio: s.riskRewardRatio,
        lotSize: s.lotSize,
        timestamp: new Date(s.timestamp),
        confluenceScore: s.confluenceScore,
        signalQuality: s.signalQuality,
        analysisBoard: s.analysisBoard,
      })));

      // Generate confluence alerts for new signals only
      if (settings.alertsEnabled && newSignals.length > 0) {
        const newAlerts: Alert[] = [];
        newSignals.forEach(signal => {
          const dataSourceName = dataProvider === 'demo' ? 'Demo' : 
                                dataProvider === 'twelve-data' ? 'Twelve Data' : 'Alpha Vantage';
          
          newAlerts.push({
            id: Math.random().toString(36),
            type: 'confluence',
            symbol: signal.symbol,
            message: `NEW ${signal.signalQuality.toUpperCase()} quality ${signal.direction.toUpperCase()} signal (${(signal.confluenceScore * 100).toFixed(0)}% confluence) - ${dataSourceName} data`,
            timestamp: new Date(),
            read: false,
            confluenceScore: signal.confluenceScore,
          });
        });
        
        if (newAlerts.length > 0) {
          setAlerts(prev => [...newAlerts, ...prev].slice(0, 50));
        }
      }

      // Add scan completion alert
      if (dataProvider === 'twelve-data' && scanTracker) {
        const remaining = TWELVE_DATA_DAILY_SCANS - (scanTracker.count + 1);
        setAlerts(prev => [{
          id: Math.random().toString(36),
          type: 'consensus',
          symbol: 'SYSTEM',
          message: `Scan completed. ${newSignals.length} new signals found. ${remaining} scans remaining today.`,
          timestamp: new Date(),
          read: false,
        }, ...prev].slice(0, 50));
      }

    } catch (error) {
      console.error('Error updating trading data:', error);
      setApiStatus({ status: 'error', message: 'Failed to update market data' });
    } finally {
      setIsScanning(false);
    }
  }, [settings, getMarketData, generateTimeframeTrend, calculateConsensus, analyzeEMACrossBoard, analyzeEMAStackBoard, generateTradeSignal, dataProvider, scanTracker, canPerformScan]);

  // Scheduled scanning based on limits
  useEffect(() => {
    if (dataProvider !== 'twelve-data') {
      // For other providers, scan every 30 seconds
      const interval = setInterval(updateTradingData, 30000);
      return () => clearInterval(interval);
    } else {
      // For Twelve Data, use controlled scanning
      const checkScanTime = () => {
        const timeUntilNext = getTimeUntilNextScan();
        if (timeUntilNext <= 0 && canPerformScan()) {
          updateTradingData();
        }
      };

      // Check every minute if it's time to scan
      const interval = setInterval(checkScanTime, 60000);
      
      // Initial scan if possible
      if (canPerformScan()) {
        updateTradingData();
      }

      return () => clearInterval(interval);
    }
  }, [updateTradingData, dataProvider, nextScanTime]);

  const markAlertAsRead = useCallback((alertId: string) => {
    setAlerts(prev => prev.map(alert => 
      alert.id === alertId ? { ...alert, read: true } : alert
    ));
  }, []);

  const clearAlerts = useCallback(() => {
    setAlerts([]);
  }, []);

  const getScanStatus = () => {
    if (dataProvider !== 'twelve-data') {
      return {
        scansRemaining: 'Unlimited',
        nextScanIn: 'Every 30 seconds',
        totalScansToday: 'Unlimited'
      };
    }

    if (!scanTracker) {
      return {
        scansRemaining: TWELVE_DATA_DAILY_SCANS,
        nextScanIn: 'Ready',
        totalScansToday: 0
      };
    }

    const remaining = TWELVE_DATA_DAILY_SCANS - scanTracker.count;
    const timeUntilNext = getTimeUntilNextScan();
    
    return {
      scansRemaining: remaining,
      nextScanIn: timeUntilNext > 0 ? `${Math.ceil(timeUntilNext / 60000)} minutes` : 'Ready',
      totalScansToday: scanTracker.count
    };
  };

  return {
    settings,
    setSettings,
    tradingPairs,
    activeSignals,
    alerts,
    isScanning,
    markAlertAsRead,
    clearAlerts,
    updateTradingData,
    apiStatus,
    dataProvider,
    onProviderChange: handleProviderChange,
    twelveDataStatus,
    scanStatus: getScanStatus(),
    symbolCategories: {
      'Forex Majors': FOREX_MAJORS,
      'Forex Minors': FOREX_MINORS,
      'Forex Exotics': FOREX_EXOTICS,
      'Metals': METALS,
      'Commodities': COMMODITIES,
      'Indices': INDICES,
      'Crypto': CRYPTO_MAJORS,
    },
  };
};