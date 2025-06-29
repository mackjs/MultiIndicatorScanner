export interface TimeframeTrend {
  timeframe: string;
  direction: 'bullish' | 'bearish' | 'neutral';
  fastEMA: number;
  slowEMA: number;
  strength: number;
  // Enhanced trend analysis
  emaCross: 'bullish' | 'bearish' | 'neutral';
  higherTFBias: 'bullish' | 'bearish' | 'neutral';
  rsiFilter: 'bullish' | 'bearish' | 'neutral';
  emaStack: 'bullish' | 'bearish' | 'neutral';
  rsiValue: number;
  emaStackAlignment: number; // 0-1 score
  confluenceScore: number; // Overall confluence score
}

export interface TradingPair {
  symbol: string;
  price: number;
  change: number;
  changePercent: number;
  trends: TimeframeTrend[];
  consensus: 'bullish' | 'bearish' | 'neutral';
  consensusStrength: number;
  // Enhanced analysis boards
  emaCrossBoard: {
    signal: 'bullish' | 'bearish' | 'neutral';
    strength: number;
    higherTFBias: 'bullish' | 'bearish' | 'neutral';
    rsiConfirmation: boolean;
  };
  emaStackBoard: {
    signal: 'bullish' | 'bearish' | 'neutral';
    alignment: number;
    stackQuality: 'strong' | 'moderate' | 'weak';
    momentum: 'increasing' | 'decreasing' | 'stable';
  };
}

export interface TradeSignal {
  symbol: string;
  direction: 'buy' | 'sell';
  entry: number;
  stopLoss: number;
  takeProfit1: number;
  takeProfit2: number;
  takeProfit3: number;
  riskRewardRatio: number;
  lotSize: number;
  timestamp: Date;
  // Enhanced signal quality
  confluenceScore: number;
  signalQuality: 'high' | 'medium' | 'low';
  analysisBoard: 'ema-cross' | 'ema-stack' | 'combined';
}

export interface ScannerSettings {
  fastEMA: number;
  slowEMA: number;
  // Multiple EMA Stack settings
  ema1: number;
  ema2: number;
  ema3: number;
  ema4: number;
  ema5: number;
  // RSI settings
  rsiPeriod: number;
  rsiOverbought: number;
  rsiOversold: number;
  // Higher TF settings
  higherTFMultiplier: number;
  riskPercent: number;
  accountBalance: number;
  timeframes: string[];
  symbols: string[];
  alertsEnabled: boolean;
  autoTradeEnabled: boolean;
  // Analysis board preferences
  primaryBoard: 'ema-cross' | 'ema-stack' | 'combined';
  confluenceThreshold: number;
}

export interface Alert {
  id: string;
  type: 'consensus' | 'entry' | 'exit' | 'confluence';
  symbol: string;
  message: string;
  timestamp: Date;
  read: boolean;
  confluenceScore?: number;
}