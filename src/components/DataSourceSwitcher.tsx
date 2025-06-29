import React from 'react';
import { Database, Wifi, WifiOff, Settings, Clock, AlertTriangle } from 'lucide-react';

interface DataSourceSwitcherProps {
  currentProvider: 'alpha-vantage' | 'twelve-data' | 'demo';
  onProviderChange: (provider: 'alpha-vantage' | 'twelve-data' | 'demo') => void;
  apiStatus: { status: 'ok' | 'error' | 'checking'; message: string };
  twelveDataStatus?: {
    remaining: number;
    total: number;
    resetTime: number;
    canRequest: boolean;
  } | null;
}

export const DataSourceSwitcher: React.FC<DataSourceSwitcherProps> = ({
  currentProvider,
  onProviderChange,
  apiStatus,
  twelveDataStatus,
}) => {
  const getProviderInfo = (provider: string) => {
    switch (provider) {
      case 'alpha-vantage':
        return {
          name: 'Alpha Vantage',
          description: '5 req/min, 500/day',
          icon: <Database className="w-4 h-4" />,
          color: 'text-blue-400',
        };
      case 'twelve-data':
        return {
          name: 'Twelve Data',
          description: '799 req/day limit',
          icon: <Wifi className="w-4 h-4" />,
          color: 'text-green-400',
        };
      case 'demo':
        return {
          name: 'Demo Mode',
          description: 'Simulated market data',
          icon: <WifiOff className="w-4 h-4" />,
          color: 'text-yellow-400',
        };
      default:
        return {
          name: 'Unknown',
          description: '',
          icon: <Settings className="w-4 h-4" />,
          color: 'text-gray-400',
        };
    }
  };

  const providers = ['twelve-data', 'alpha-vantage', 'demo'];

  const formatResetTime = (resetTime: number) => {
    const date = new Date(resetTime);
    const now = new Date();
    const diffHours = Math.ceil((resetTime - now.getTime()) / (1000 * 60 * 60));
    
    if (diffHours <= 1) {
      const diffMinutes = Math.ceil((resetTime - now.getTime()) / (1000 * 60));
      return `${diffMinutes}m`;
    }
    return `${diffHours}h`;
  };

  return (
    <div className="bg-gray-700 rounded-lg p-4">
      <div className="flex items-center mb-3">
        <Database className="w-5 h-5 text-blue-400 mr-2" />
        <h3 className="text-lg font-semibold text-white">Market Data Source</h3>
      </div>
      
      {/* Twelve Data Usage Status */}
      {twelveDataStatus && (
        <div className="mb-4 p-3 bg-gray-600/50 rounded-lg">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center">
              <Clock className="w-4 h-4 text-blue-400 mr-2" />
              <span className="text-sm font-medium text-white">Twelve Data Usage</span>
            </div>
            {!twelveDataStatus.canRequest && (
              <AlertTriangle className="w-4 h-4 text-red-400" />
            )}
          </div>
          
          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-gray-300">Requests Used:</span>
              <span className={`font-medium ${
                twelveDataStatus.remaining < 50 ? 'text-red-400' :
                twelveDataStatus.remaining < 200 ? 'text-yellow-400' : 'text-green-400'
              }`}>
                {twelveDataStatus.total - twelveDataStatus.remaining}/{twelveDataStatus.total}
              </span>
            </div>
            
            <div className="w-full bg-gray-700 rounded-full h-2">
              <div 
                className={`h-2 rounded-full transition-all duration-300 ${
                  twelveDataStatus.remaining < 50 ? 'bg-red-500' :
                  twelveDataStatus.remaining < 200 ? 'bg-yellow-500' : 'bg-green-500'
                }`}
                style={{ 
                  width: `${((twelveDataStatus.total - twelveDataStatus.remaining) / twelveDataStatus.total) * 100}%` 
                }}
              />
            </div>
            
            <div className="flex justify-between text-xs">
              <span className="text-gray-400">Remaining:</span>
              <span className={`font-medium ${
                twelveDataStatus.remaining < 50 ? 'text-red-400' :
                twelveDataStatus.remaining < 200 ? 'text-yellow-400' : 'text-green-400'
              }`}>
                {twelveDataStatus.remaining}
              </span>
            </div>
            
            {!twelveDataStatus.canRequest && (
              <div className="flex justify-between text-xs">
                <span className="text-gray-400">Resets in:</span>
                <span className="text-yellow-400 font-medium">
                  {formatResetTime(twelveDataStatus.resetTime)}
                </span>
              </div>
            )}
          </div>
        </div>
      )}
      
      <div className="space-y-2">
        {providers.map((provider) => {
          const info = getProviderInfo(provider);
          const isActive = currentProvider === provider;
          const isTwelveDataLimited = provider === 'twelve-data' && twelveDataStatus && !twelveDataStatus.canRequest;
          
          return (
            <button
              key={provider}
              onClick={() => onProviderChange(provider as any)}
              disabled={isTwelveDataLimited}
              className={`w-full flex items-center justify-between p-3 rounded-lg border-2 transition-all ${
                isActive
                  ? 'border-blue-500 bg-blue-500/10'
                  : isTwelveDataLimited
                  ? 'border-gray-600 bg-gray-600/20 opacity-50 cursor-not-allowed'
                  : 'border-gray-600 bg-gray-600/30 hover:border-gray-500'
              }`}
            >
              <div className="flex items-center">
                <div className={`${info.color} mr-3`}>
                  {info.icon}
                </div>
                <div className="text-left">
                  <div className="text-white font-medium flex items-center">
                    {info.name}
                    {isTwelveDataLimited && (
                      <AlertTriangle className="w-3 h-3 text-red-400 ml-1" />
                    )}
                  </div>
                  <div className="text-xs text-gray-400">
                    {provider === 'twelve-data' && twelveDataStatus ? 
                      `${twelveDataStatus.remaining}/${twelveDataStatus.total} remaining` : 
                      info.description
                    }
                  </div>
                </div>
              </div>
              
              <div className="flex items-center">
                {isActive && (
                  <div className="flex items-center mr-2">
                    <div className={`w-2 h-2 rounded-full mr-1 ${
                      apiStatus.status === 'ok' ? 'bg-green-400' :
                      apiStatus.status === 'checking' ? 'bg-yellow-400 animate-pulse' :
                      'bg-red-400'
                    }`} />
                    <span className="text-xs text-gray-400">
                      {apiStatus.status === 'ok' ? 'Connected' :
                       apiStatus.status === 'checking' ? 'Connecting...' :
                       'Error'}
                    </span>
                  </div>
                )}
                
                {isActive && (
                  <div className="w-4 h-4 bg-blue-500 rounded-full flex items-center justify-center">
                    <div className="w-2 h-2 bg-white rounded-full" />
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </div>
      
      <div className="mt-4 p-3 bg-gray-600/50 rounded-lg">
        <div className="text-xs text-gray-300">
          <div className="font-medium mb-1">Current Status:</div>
          <div className="flex items-center">
            <div className={`w-2 h-2 rounded-full mr-2 ${
              apiStatus.status === 'ok' ? 'bg-green-400' :
              apiStatus.status === 'checking' ? 'bg-yellow-400 animate-pulse' :
              'bg-red-400'
            }`} />
            {apiStatus.message}
          </div>
        </div>
      </div>
      
      <div className="mt-3 text-xs text-gray-400">
        <p><strong>Twelve Data:</strong> 799 requests/day limit with auto-fallback to demo</p>
        <p><strong>Alpha Vantage:</strong> 5 requests/minute, limited coverage</p>
        <p><strong>Demo Mode:</strong> Unlimited simulated data for testing</p>
      </div>
    </div>
  );
};