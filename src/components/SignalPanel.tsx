import React from 'react';
import { TradeSignal } from '../types/trading';
import { ArrowUp, ArrowDown, Target, Shield, DollarSign, BarChart3, Star, Layers } from 'lucide-react';

interface SignalPanelProps {
  signals: TradeSignal[];
  onExecuteTrade?: (signal: TradeSignal) => void;
}

export const SignalPanel: React.FC<SignalPanelProps> = ({ signals, onExecuteTrade }) => {
  if (signals.length === 0) {
    return (
      <div className="bg-gray-800 rounded-lg p-6 text-center">
        <div className="text-gray-400 mb-2">
          <Target className="w-12 h-12 mx-auto mb-2" />
          <p>No high-confluence signals</p>
          <p className="text-sm">Waiting for multi-indicator alignment...</p>
        </div>
      </div>
    );
  }

  const getSignalQualityColor = (quality: string) => {
    switch (quality) {
      case 'high':
        return 'text-green-400 bg-green-500/20';
      case 'medium':
        return 'text-yellow-400 bg-yellow-500/20';
      default:
        return 'text-red-400 bg-red-500/20';
    }
  };

  const getAnalysisBoardIcon = (board: string) => {
    switch (board) {
      case 'ema-cross':
        return <Target className="w-4 h-4" />;
      case 'ema-stack':
        return <Layers className="w-4 h-4" />;
      default:
        return <BarChart3 className="w-4 h-4" />;
    }
  };

  const getAnalysisBoardName = (board: string) => {
    switch (board) {
      case 'ema-cross':
        return 'EMA Cross + HTF + RSI';
      case 'ema-stack':
        return 'EMA Stack Analysis';
      default:
        return 'Combined Analysis';
    }
  };

  return (
    <div className="space-y-4">
      {signals
        .sort((a, b) => b.confluenceScore - a.confluenceScore)
        .map((signal, index) => (
        <div 
          key={`${signal.symbol}-${index}`}
          className={`bg-gray-800 rounded-lg p-4 border-l-4 ${
            signal.direction === 'buy' ? 'border-green-500' : 'border-red-500'
          }`}
        >
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center">
              <div className={`p-2 rounded-full mr-3 ${
                signal.direction === 'buy' ? 'bg-green-500/20' : 'bg-red-500/20'
              }`}>
                {signal.direction === 'buy' ? 
                  <ArrowUp className="w-5 h-5 text-green-400" /> : 
                  <ArrowDown className="w-5 h-5 text-red-400" />
                }
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">{signal.symbol}</h3>
                <p className={`text-sm font-medium ${
                  signal.direction === 'buy' ? 'text-green-400' : 'text-red-400'
                }`}>
                  {signal.direction.toUpperCase()} Signal
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-white font-bold">{signal.entry.toFixed(5)}</p>
              <p className="text-xs text-gray-400">Entry Price</p>
            </div>
          </div>

          {/* Signal Quality and Analysis Board */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-3">
              <div className={`flex items-center px-2 py-1 rounded text-xs font-medium ${getSignalQualityColor(signal.signalQuality)}`}>
                <Star className="w-3 h-3 mr-1" />
                {signal.signalQuality.toUpperCase()} QUALITY
              </div>
              <div className="flex items-center text-xs text-gray-400">
                {getAnalysisBoardIcon(signal.analysisBoard)}
                <span className="ml-1">{getAnalysisBoardName(signal.analysisBoard)}</span>
              </div>
            </div>
            <div className="flex items-center">
              <BarChart3 className="w-4 h-4 text-blue-400 mr-1" />
              <span className={`text-sm font-bold ${
                signal.confluenceScore > 0.8 ? 'text-green-400' :
                signal.confluenceScore > 0.6 ? 'text-yellow-400' : 'text-red-400'
              }`}>
                {(signal.confluenceScore * 100).toFixed(0)}% Confluence
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-4">
            <div className="bg-gray-700 rounded p-3">
              <div className="flex items-center mb-2">
                <Shield className="w-4 h-4 text-red-400 mr-2" />
                <span className="text-sm text-gray-300">Stop Loss</span>
              </div>
              <p className="text-white font-bold">{signal.stopLoss.toFixed(5)}</p>
              <p className="text-xs text-gray-400">
                Risk: {Math.abs(signal.entry - signal.stopLoss).toFixed(5)} pips
              </p>
            </div>

            <div className="bg-gray-700 rounded p-3">
              <div className="flex items-center mb-2">
                <DollarSign className="w-4 h-4 text-blue-400 mr-2" />
                <span className="text-sm text-gray-300">Position Size</span>
              </div>
              <p className="text-white font-bold">{signal.lotSize} lots</p>
              <p className="text-xs text-gray-400">
                R:R {signal.riskRewardRatio}:1
              </p>
            </div>
          </div>

          <div className="space-y-2 mb-4">
            <div className="flex justify-between items-center text-sm">
              <span className="text-green-400">TP1 (1R)</span>
              <span className="text-white font-medium">{signal.takeProfit1.toFixed(5)}</span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-green-400">TP2 (2R)</span>
              <span className="text-white font-medium">{signal.takeProfit2.toFixed(5)}</span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-green-400">TP3 (3R)</span>
              <span className="text-white font-medium">{signal.takeProfit3.toFixed(5)}</span>
            </div>
          </div>

          <div className="flex space-x-2">
            <button 
              onClick={() => onExecuteTrade?.(signal)}
              className={`flex-1 py-2 px-4 rounded font-medium transition-colors ${
                signal.signalQuality === 'high'
                  ? signal.direction === 'buy' 
                    ? 'bg-green-600 hover:bg-green-700 text-white' 
                    : 'bg-red-600 hover:bg-red-700 text-white'
                  : 'bg-gray-600 hover:bg-gray-700 text-white'
              }`}
            >
              Execute Trade
              {signal.signalQuality === 'high' && (
                <Star className="w-4 h-4 ml-1 inline" />
              )}
            </button>
            <button className="px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded font-medium transition-colors">
              Analyze
            </button>
          </div>

          <div className="mt-2 text-xs text-gray-400 flex justify-between">
            <span>Generated: {signal.timestamp.toLocaleTimeString()}</span>
            <span>Confluence: {(signal.confluenceScore * 100).toFixed(0)}%</span>
          </div>
        </div>
      ))}
    </div>
  );
};