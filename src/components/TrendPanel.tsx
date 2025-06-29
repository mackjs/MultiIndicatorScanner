import React from 'react';
import { TradingPair } from '../types/trading';
import { TrendingUp, TrendingDown, Minus, Target, Layers, BarChart3 } from 'lucide-react';

interface TrendPanelProps {
  pair: TradingPair;
  isActive?: boolean;
  onClick?: () => void;
}

export const TrendPanel: React.FC<TrendPanelProps> = ({ pair, isActive, onClick }) => {
  const getTrendIcon = (direction: string) => {
    switch (direction) {
      case 'bullish':
        return <TrendingUp className="w-4 h-4 text-green-400" />;
      case 'bearish':
        return <TrendingDown className="w-4 h-4 text-red-400" />;
      default:
        return <Minus className="w-4 h-4 text-gray-400" />;
    }
  };

  const getTrendColor = (direction: string) => {
    switch (direction) {
      case 'bullish':
        return 'text-green-400';
      case 'bearish':
        return 'text-red-400';
      default:
        return 'text-gray-400';
    }
  };

  const getConsensusColor = (consensus: string) => {
    switch (consensus) {
      case 'bullish':
        return 'border-green-500 bg-green-500/10';
      case 'bearish':
        return 'border-red-500 bg-red-500/10';
      default:
        return 'border-gray-600 bg-gray-800/50';
    }
  };

  const getInstrumentType = (symbol: string) => {
    if (symbol.startsWith('XAU')) return '🥇';
    if (symbol.startsWith('XAG')) return '🥈';
    if (symbol.startsWith('XPT') || symbol.startsWith('XPD')) return '⚪';
    if (symbol.includes('OIL') || symbol === 'NATGAS') return '🛢️';
    if (symbol === 'COPPER') return '🔶';
    if (symbol.startsWith('US') || symbol.includes('100') || symbol.includes('40')) return '📈';
    if (symbol.startsWith('BTC') || symbol.startsWith('ETH')) return '₿';
    return '💱';
  };

  const formatPrice = (price: number, symbol: string) => {
    if (symbol.startsWith('XAU') || symbol.startsWith('XAG') || symbol.startsWith('XPT') || symbol.startsWith('XPD')) {
      return price.toFixed(2);
    }
    if (symbol.includes('OIL') || symbol === 'NATGAS' || symbol === 'COPPER') {
      return price.toFixed(2);
    }
    if (symbol.startsWith('US') || symbol.includes('100') || symbol.includes('40') || symbol.includes('225')) {
      return price.toFixed(0);
    }
    if (symbol.startsWith('BTC') || symbol.startsWith('ETH')) {
      return price.toFixed(0);
    }
    if (symbol.includes('JPY')) {
      return price.toFixed(3);
    }
    return price.toFixed(5);
  };

  const avgConfluence = pair.trends.reduce((sum, t) => sum + t.confluenceScore, 0) / pair.trends.length;

  return (
    <div 
      className={`bg-gray-800 rounded-lg p-4 border-2 transition-all duration-200 cursor-pointer hover:bg-gray-750 ${
        isActive ? 'ring-2 ring-blue-500' : ''
      } ${getConsensusColor(pair.consensus)}`}
      onClick={onClick}
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center">
          <span className="text-lg mr-2">{getInstrumentType(pair.symbol)}</span>
          <div>
            <h3 className="text-lg font-bold text-white">{pair.symbol}</h3>
            <p className="text-sm text-gray-300">{formatPrice(pair.price, pair.symbol)}</p>
          </div>
        </div>
        <div className="text-right">
          <p className={`text-sm font-semibold ${pair.change >= 0 ? 'text-green-400' : 'text-red-400'}`}>
            {pair.change >= 0 ? '+' : ''}{pair.changePercent.toFixed(2)}%
          </p>
          <div className={`text-xs px-2 py-1 rounded font-medium ${
            pair.consensus === 'bullish' ? 'bg-green-500/20 text-green-400' :
            pair.consensus === 'bearish' ? 'bg-red-500/20 text-red-400' :
            'bg-gray-600/50 text-gray-400'
          }`}>
            {pair.consensus.toUpperCase()}
          </div>
        </div>
      </div>

      {/* Analysis Boards */}
      <div className="grid grid-cols-2 gap-2 mb-3">
        {/* EMA Cross Board */}
        <div className="bg-gray-700/50 rounded p-2">
          <div className="flex items-center justify-between mb-1">
            <div className="flex items-center">
              <Target className="w-3 h-3 text-blue-400 mr-1" />
              <span className="text-xs text-gray-400 font-medium">EMA Cross</span>
            </div>
            {pair.emaCrossBoard.rsiConfirmation && (
              <div className="w-2 h-2 bg-green-400 rounded-full"></div>
            )}
          </div>
          <div className="flex items-center justify-between">
            {getTrendIcon(pair.emaCrossBoard.signal)}
            <span className={`text-xs font-bold ${getTrendColor(pair.emaCrossBoard.signal)}`}>
              {(pair.emaCrossBoard.strength * 100).toFixed(0)}%
            </span>
          </div>
          <div className="text-xs text-gray-500 mt-1">
            HTF: {pair.emaCrossBoard.higherTFBias.charAt(0).toUpperCase()}
          </div>
        </div>

        {/* EMA Stack Board */}
        <div className="bg-gray-700/50 rounded p-2">
          <div className="flex items-center justify-between mb-1">
            <div className="flex items-center">
              <Layers className="w-3 h-3 text-purple-400 mr-1" />
              <span className="text-xs text-gray-400 font-medium">EMA Stack</span>
            </div>
            <div className={`text-xs px-1 rounded ${
              pair.emaStackBoard.stackQuality === 'strong' ? 'bg-green-500/20 text-green-400' :
              pair.emaStackBoard.stackQuality === 'moderate' ? 'bg-yellow-500/20 text-yellow-400' :
              'bg-red-500/20 text-red-400'
            }`}>
              {pair.emaStackBoard.stackQuality.charAt(0).toUpperCase()}
            </div>
          </div>
          <div className="flex items-center justify-between">
            {getTrendIcon(pair.emaStackBoard.signal)}
            <span className={`text-xs font-bold ${getTrendColor(pair.emaStackBoard.signal)}`}>
              {(pair.emaStackBoard.alignment * 100).toFixed(0)}%
            </span>
          </div>
          <div className="text-xs text-gray-500 mt-1">
            {pair.emaStackBoard.momentum.charAt(0).toUpperCase()}{pair.emaStackBoard.momentum.slice(1)}
          </div>
        </div>
      </div>

      {/* Timeframe Grid */}
      <div className="grid grid-cols-3 gap-1 mb-3">
        {pair.trends.map((trend, index) => (
          <div key={trend.timeframe} className="flex items-center justify-between text-xs bg-gray-700/30 rounded p-1">
            <span className="text-gray-400 font-medium">{trend.timeframe}</span>
            <div className="flex items-center">
              {getTrendIcon(trend.direction)}
              <span className={`ml-1 font-bold text-xs ${getTrendColor(trend.direction)}`}>
                {(trend.confluenceScore * 100).toFixed(0)}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Confluence Score */}
      {pair.consensus !== 'neutral' && (
        <div className="bg-gray-700 rounded p-2 text-xs">
          <div className="flex justify-between items-center mb-1">
            <div className="flex items-center">
              <BarChart3 className="w-3 h-3 text-blue-400 mr-1" />
              <span className="text-gray-400">Confluence:</span>
            </div>
            <span className={`font-bold ${
              avgConfluence > 0.7 ? 'text-green-400' :
              avgConfluence > 0.5 ? 'text-yellow-400' : 'text-red-400'
            }`}>
              {(avgConfluence * 100).toFixed(0)}%
            </span>
          </div>
          <div className="w-full bg-gray-600 rounded-full h-2">
            <div 
              className={`h-2 rounded-full transition-all duration-300 ${
                avgConfluence > 0.7 ? 'bg-gradient-to-r from-green-600 to-green-400' :
                avgConfluence > 0.5 ? 'bg-gradient-to-r from-yellow-600 to-yellow-400' :
                'bg-gradient-to-r from-red-600 to-red-400'
              }`}
              style={{ width: `${avgConfluence * 100}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
};