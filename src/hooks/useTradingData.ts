import { useState, useEffect, useCallback } from 'react';
import { TradingPair, TradeSignal, ScannerSettings, Alert, TimeframeTrend } from '../types/trading';

// Comprehensive list of trading instruments
const FOREX_MAJORS = ['EURUSD', 'GBPUSD', 'USDJPY', 'USDCHF', 'AUDUSD', 'USDCAD', 'NZDUSD'];
const FOREX_MINORS = ['EURJPY', 'EURGBP', 'EURAUD', 'EURCHF', 'EURCAD', 'EURNZD', 'GBPJPY', 'GBPAUD', 'GBPCHF', 'GBPCAD', 'GBPNZD', 'AUDJPY', 'AUDCHF', 'AUDCAD', 'AUDNZD', 'CADJPY', 'CADCHF', 'CHFJPY', 'NZDJPY', 'NZDCHF', 'NZDCAD'];
const FOREX_EXOTICS = ['USDTRY', 'USDZAR', 'USDMXN', 'USDSEK', 'USDNOK', 'USDPLN', 'USDHUF', 'USDCZK', 'USDDKK', 'EURPLN', 'EURTRY', 'EURHUF', 'EURCZK', 'EURSEK', 'EURNOK', 'GBPPLN', 'GBPTRY', 'GBPSEK', 'GBPNOK'];
const METALS = ['XAUUSD', 'XAGUSD', 'XPTUSD', 'XPDUSD'];
const COMMODITIES = ['USOIL', 'UKOIL', 'NATGAS', 'COPPER'];
const INDICES = ['US30', 'US500', 'NAS100', 'GER40', 'UK100', 'FRA40', 'JPN225', 'AUS200'];
const CRYPTO_MAJORS = ['BTCUSD', 'ETHUSD', 'LTCUSD', 'XRPUSD', 'ADAUSD', 'DOTUSD'];

const TIMEFRAMES = ['M5', 'M15', 'M30', 'H1', 'H4', 'H8'];

// Base prices for different instrument types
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
  const [isScanning, setIsScanning] = useState(true);

  const generateMockPrice = useCallback((symbol: string) => {
    return getBasePrice(symbol);
  }, []);

  const calculateEMA = useCallback((period: number, timeframe: string, symbol: string) => {
    const baseValue = getBasePrice(symbol);
    const timeframeIndex = TIMEFRAMES.indexOf(timeframe);
    const timeframeMultiplier = timeframeIndex * 0.001;
    const periodMultiplier = period * 0.0001;
    const randomFactor = (Math.random() - 0.5) * 0.01;
    return baseValue + timeframeMultiplier + periodMultiplier + randomFactor;
  }, []);

  const calculateRSI = useCallback((timeframe: string, symbol: string) => {
    const baseRSI = 50;
    const timeframeIndex = TIMEFRAMES.indexOf(timeframe);
    const volatility = (Math.random() - 0.5) * 40;
    const trendBias = timeframeIndex * 2;
    return Math.max(0, Math.min(100, baseRSI + volatility + trendBias));
  }, []);

  const getHigherTimeframeBias = useCallback((currentTF: string, symbol: string) => {
    const currentIndex = TIMEFRAMES.indexOf(currentTF);
    const higherTFIndex = Math.min(currentIndex + settings.higherTFMultiplier, TIMEFRAMES.length - 1);
    const higherTF = TIMEFRAMES[higherTFIndex];
    
    const fastEMA = calculateEMA(settings.fastEMA, higherTF, symbol);
    const slowEMA = calculateEMA(settings.slowEMA, higherTF, symbol);
    
    const difference = fastEMA - slowEMA;
    const threshold = getBasePrice(symbol) * 0.001;
    
    if (Math.abs(difference) < threshold) return 'neutral';
    return difference > 0 ? 'bullish' : 'bearish';
  }, [settings.fastEMA, settings.slowEMA, settings.higherTFMultiplier, calculateEMA]);

  const calculateEMAStack = useCallback((timeframe: string, symbol: string) => {
    const emas = [
      calculateEMA(settings.ema1, timeframe, symbol),
      calculateEMA(settings.ema2, timeframe, symbol),
      calculateEMA(settings.ema3, timeframe, symbol),
      calculateEMA(settings.ema4, timeframe, symbol),
      calculateEMA(settings.ema5, timeframe, symbol),
    ];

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

  const generateTimeframeTrend = useCallback((timeframe: string, symbol: string): TimeframeTrend => {
    const fastEMA = calculateEMA(settings.fastEMA, timeframe, symbol);
    const slowEMA = calculateEMA(settings.slowEMA, timeframe, symbol);
    const rsiValue = calculateRSI(timeframe, symbol);
    const higherTFBias = getHigherTimeframeBias(timeframe, symbol);
    const emaStack = calculateEMAStack(timeframe, symbol);
    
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

  const updateTradingData = useCallback(() => {
    const newPairs: TradingPair[] = settings.symbols.map(symbol => {
      const price = generateMockPrice(symbol);
      const change = (Math.random() - 0.5) * (price * 0.02);
      const changePercent = (change / price) * 100;
      
      const trends = settings.timeframes.map(tf => generateTimeframeTrend(tf, symbol));
      const { consensus, strength } = calculateConsensus(trends);
      const emaCrossBoard = analyzeEMACrossBoard(trends);
      const emaStackBoard = analyzeEMAStackBoard(trends);

      return {
        symbol,
        price,
        change,
        changePercent,
        trends,
        consensus,
        consensusStrength: strength,
        emaCrossBoard,
        emaStackBoard,
      };
    });

    setTradingPairs(newPairs);

    // Generate new signals
    const newSignals: TradeSignal[] = [];
    newPairs.forEach(pair => {
      const signal = generateTradeSignal(pair);
      if (signal) {
        newSignals.push(signal);
      }
    });

    setActiveSignals(newSignals);

    // Generate confluence alerts
    if (settings.alertsEnabled) {
      const newAlerts: Alert[] = [];
      newPairs.forEach(pair => {
        const avgConfluence = pair.trends.reduce((sum, t) => sum + t.confluenceScore, 0) / pair.trends.length;
        
        if (avgConfluence >= settings.confluenceThreshold && pair.consensus !== 'neutral') {
          newAlerts.push({
            id: Math.random().toString(36),
            type: 'confluence',
            symbol: pair.symbol,
            message: `High confluence ${pair.consensus.toUpperCase()} signal detected (${(avgConfluence * 100).toFixed(0)}%)`,
            timestamp: new Date(),
            read: false,
            confluenceScore: avgConfluence,
          });
        }
      });
      
      if (newAlerts.length > 0) {
        setAlerts(prev => [...newAlerts, ...prev].slice(0, 50));
      }
    }
  }, [settings, generateMockPrice, generateTimeframeTrend, calculateConsensus, analyzeEMACrossBoard, analyzeEMAStackBoard, generateTradeSignal]);

  useEffect(() => {
    updateTradingData();
    const interval = setInterval(updateTradingData, 5000);
    return () => clearInterval(interval);
  }, [updateTradingData]);

  const markAlertAsRead = useCallback((alertId: string) => {
    setAlerts(prev => prev.map(alert => 
      alert.id === alertId ? { ...alert, read: true } : alert
    ));
  }, []);

  const clearAlerts = useCallback(() => {
    setAlerts([]);
  }, []);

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