import React, { useState } from 'react';
import { useTradingData } from './hooks/useTradingData';
import { TrendPanel } from './components/TrendPanel';
import { SignalPanel } from './components/SignalPanel';
import { SettingsPanel } from './components/SettingsPanel';
import { AlertsPanel } from './components/AlertsPanel';
import { ScannerStatus } from './components/ScannerStatus';
import { ApiStatusIndicator } from './components/ApiStatusIndicator';
import { TradeSignal } from './types/trading';
import { BarChart3, Settings, Bell, TrendingUp, Activity, Filter, Target, Layers, Database, Clock } from 'lucide-react';

function App() {
  const {
    settings,
    setSettings,
    tradingPairs,
    activeSignals,
    alerts,
    isScanning,
    markAlertAsRead,
    clearAlerts,
    symbolCategories,
    apiStatus,
    dataProvider,
    onProviderChange,
    twelveDataStatus,
    scanStatus,
  } = useTradingData();

  const [activeTab, setActiveTab] = useState<'scanner' | 'signals' | 'settings' | 'alerts'>('scanner');
  const [selectedPair, setSelectedPair] = useState<string | null>(null);
  const [filterCategory, setFilterCategory] = useState<string>('All');

  const handleExecuteTrade = (signal: TradeSignal) => {
    console.log('Executing trade:', signal);
    const dataSourceName = dataProvider === 'demo' ? 'Demo' : 
                           dataProvider === 'twelve-data' ? 'Twelve Data' : 'Alpha Vantage';
    alert(`${signal.signalQuality.toUpperCase()} QUALITY Trade executed for ${signal.symbol}: ${signal.direction.toUpperCase()} at ${signal.entry.toFixed(5)} (${(signal.confluenceScore * 100).toFixed(0)}% confluence) - ${dataSourceName} data`);
  };

  const unreadAlertsCount = alerts.filter(alert => !alert.read).length;
  const highQualitySignals = activeSignals.filter(s => s.signalQuality === 'high').length;

  // Filter trading pairs by category
  const filteredPairs = filterCategory === 'All' 
    ? tradingPairs 
    : tradingPairs.filter(pair => {
        const categorySymbols = symbolCategories[filterCategory] || [];
        return categorySymbols.includes(pair.symbol);
      });

  // Get categories with active pairs
  const activeCategories = ['All', ...Object.keys(symbolCategories).filter(category => {
    const categorySymbols = symbolCategories[category] || [];
    return categorySymbols.some(symbol => tradingPairs.some(pair => pair.symbol === symbol));
  })];

  const getDataSourceInfo = () => {
    switch (dataProvider) {
      case 'twelve-data':
        return { name: 'Twelve Data', color: 'text-green-400' };
      case 'alpha-vantage':
        return { name: 'Alpha Vantage', color: 'text-blue-400' };
      default:
        return { name: 'Demo Mode', color: 'text-yellow-400' };
    }
  };

  const dataSourceInfo = getDataSourceInfo();

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      {/* Header */}
      <header className="bg-gray-800 border-b border-gray-700 p-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center">
            <div className="bg-blue-600 p-2 rounded-lg mr-3">
              <BarChart3 className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">MT5 Advanced Multi-Indicator Scanner</h1>
              <p className="text-sm text-gray-400">EMA Cross + HTF Bias + RSI Filter • Multiple EMA Stack Analysis • Optimized API Usage</p>
            </div>
          </div>
          
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2 bg-gray-700 rounded-lg p-2">
              <Database className={`w-4 h-4 ${dataSourceInfo.color}`} />
              <div className="text-xs">
                <div className={`font-medium ${dataSourceInfo.color}`}>
                  {dataSourceInfo.name}
                </div>
                <div className="text-gray-400">
                  {apiStatus.status === 'ok' ? 'Connected' : 
                   apiStatus.status === 'checking' ? 'Connecting...' : 'Error'}
                </div>
              </div>
            </div>
            
            {/* Twelve Data Usage Indicator */}
            {dataProvider === 'twelve-data' && twelveDataStatus && (
              <div className="flex items-center space-x-2 bg-gray-700 rounded-lg p-2">
                <div className="text-xs">
                  <div className={`font-medium ${
                    twelveDataStatus.remaining < 50 ? 'text-red-400' :
                    twelveDataStatus.remaining < 200 ? 'text-yellow-400' : 'text-green-400'
                  }`}>
                    {twelveDataStatus.remaining}/{twelveDataStatus.total}
                  </div>
                  <div className="text-gray-400">API Requests</div>
                </div>
              </div>
            )}

            {/* Scan Status Indicator */}
            {dataProvider === 'twelve-data' && scanStatus && (
              <div className="flex items-center space-x-2 bg-gray-700 rounded-lg p-2">
                <Clock className="w-4 h-4 text-purple-400" />
                <div className="text-xs">
                  <div className={`font-medium ${
                    typeof scanStatus.scansRemaining === 'number' && scanStatus.scansRemaining < 20 ? 'text-red-400' :
                    typeof scanStatus.scansRemaining === 'number' && scanStatus.scansRemaining < 50 ? 'text-yellow-400' : 'text-green-400'
                  }`}>
                    {scanStatus.scansRemaining}
                  </div>
                  <div className="text-gray-400">Scans Left</div>
                </div>
              </div>
            )}
            
            <ApiStatusIndicator status={apiStatus} />
            <div className="flex items-center space-x-2 bg-gray-700 rounded-lg p-2">
              <Activity className={`w-4 h-4 ${isScanning ? 'text-green-400 animate-pulse' : 'text-red-400'}`} />
              <span className="text-sm font-medium">
                {isScanning ? 'Scanning' : 'Standby'}
              </span>
            </div>
            <div className="text-right">
              <p className="text-sm text-gray-400">Active Instruments</p>
              <p className="text-lg font-bold text-blue-400">{tradingPairs.length}</p>
            </div>
            <div className="text-right">
              <p className="text-sm text-gray-400">Stored Signals</p>
              <p className="text-lg font-bold text-green-400">{activeSignals.length}</p>
            </div>
          </div>
        </div>
      </header>

      {/* Navigation */}
      <nav className="bg-gray-800 border-b border-gray-700">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex space-x-8">
            {[
              { id: 'scanner', label: 'Multi-Indicator Scanner', icon: TrendingUp },
              { id: 'signals', label: 'Stored Signals', icon: Activity },
              { id: 'settings', label: 'Advanced Settings', icon: Settings },
              { id: 'alerts', label: 'Alerts', icon: Bell },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id as any)}
                className={`flex items-center px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === id
                    ? 'border-blue-500 text-blue-400'
                    : 'border-transparent text-gray-300 hover:text-white hover:border-gray-300'
                }`}
              >
                <Icon className="w-4 h-4 mr-2" />
                {label}
                {id === 'alerts' && unreadAlertsCount > 0 && (
                  <span className="bg-red-500 text-white text-xs px-2 py-1 rounded-full ml-2">
                    {unreadAlertsCount}
                  </span>
                )}
                {id === 'signals' && activeSignals.length > 0 && (
                  <span className={`text-white text-xs px-2 py-1 rounded-full ml-2 ${
                    highQualitySignals > 0 ? 'bg-green-500' : 'bg-yellow-500'
                  }`}>
                    {activeSignals.length}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto p-6">
        {activeTab === 'scanner' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <div className="mb-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-bold">Multi-Indicator Analysis Dashboard</h2>
                  <div className="flex items-center space-x-4">
                    <div className="flex items-center space-x-2 text-sm text-gray-400">
                      <Target className="w-4 h-4 text-green-400" />
                      <span>EMA Cross Board</span>
                      <Layers className="w-4 h-4 text-purple-400 ml-3" />
                      <span>EMA Stack Board</span>
                      <Database className={`w-4 h-4 ${dataSourceInfo.color} ml-3`} />
                      <span className={dataSourceInfo.color}>
                        {dataSourceInfo.name}
                      </span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Filter className="w-4 h-4 text-gray-400" />
                      <select
                        value={filterCategory}
                        onChange={(e) => setFilterCategory(e.target.value)}
                        className="bg-gray-700 border border-gray-600 rounded px-3 py-1 text-white text-sm focus:outline-none focus:border-blue-500"
                      >
                        {activeCategories.map(category => (
                          <option key={category} value={category}>
                            {category} {category !== 'All' && `(${(symbolCategories[category] || []).filter(s => tradingPairs.some(p => p.symbol === s)).length})`}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {filteredPairs.map((pair) => (
                    <TrendPanel
                      key={pair.symbol}
                      pair={pair}
                      isActive={selectedPair === pair.symbol}
                      onClick={() => setSelectedPair(
                        selectedPair === pair.symbol ? null : pair.symbol
                      )}
                    />
                  ))}
                </div>
                {filteredPairs.length === 0 && (
                  <div className="text-center py-8 text-gray-400">
                    <p>No instruments found in this category</p>
                    <p className="text-sm">Try selecting a different filter or check your settings</p>
                  </div>
                )}
              </div>
            </div>
            <div className="space-y-6">
              <ScannerStatus
                isScanning={isScanning}
                lastUpdate={new Date()}
                activeSymbols={tradingPairs.length}
                activeSignals={activeSignals.length}
                scanStatus={scanStatus}
                dataProvider={dataProvider}
              />
              {selectedPair && (
                <div className="bg-gray-800 rounded-lg p-4">
                  <h3 className="text-lg font-bold mb-3">
                    {selectedPair} Advanced Analysis
                  </h3>
                  {(() => {
                    const pair = tradingPairs.find(p => p.symbol === selectedPair);
                    return pair ? (
                      <div className="space-y-4">
                        <div className="flex justify-between">
                          <span className="text-gray-400">Current Price:</span>
                          <span className="text-white font-medium">
                            {pair.symbol.startsWith('XAU') || pair.symbol.startsWith('XAG') || pair.symbol.includes('OIL') ? 
                              pair.price.toFixed(2) :
                              pair.symbol.startsWith('US') || pair.symbol.includes('100') ? 
                              pair.price.toFixed(0) :
                              pair.symbol.includes('JPY') ? 
                              pair.price.toFixed(3) :
                              pair.price.toFixed(5)
                            }
                          </span>
                        </div>
                        
                        {/* Analysis Boards Detail */}
                        <div className="border-t border-gray-600 pt-3">
                          <h4 className="text-sm font-bold text-green-400 mb-2 flex items-center">
                            <Target className="w-4 h-4 mr-1" />
                            EMA Cross + HTF + RSI Board
                          </h4>
                          <div className="space-y-1 text-xs">
                            <div className="flex justify-between">
                              <span className="text-gray-400">Signal:</span>
                              <span className={`font-medium ${
                                pair.emaCrossBoard.signal === 'bullish' ? 'text-green-400' :
                                pair.emaCrossBoard.signal === 'bearish' ? 'text-red-400' : 'text-gray-400'
                              }`}>
                                {pair.emaCrossBoard.signal.toUpperCase()}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-400">HTF Bias:</span>
                              <span className={`font-medium ${
                                pair.emaCrossBoard.higherTFBias === 'bullish' ? 'text-green-400' :
                                pair.emaCrossBoard.higherTFBias === 'bearish' ? 'text-red-400' : 'text-gray-400'
                              }`}>
                                {pair.emaCrossBoard.higherTFBias.toUpperCase()}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-400">RSI Confirmation:</span>
                              <span className={`font-medium ${pair.emaCrossBoard.rsiConfirmation ? 'text-green-400' : 'text-red-400'}`}>
                                {pair.emaCrossBoard.rsiConfirmation ? 'YES' : 'NO'}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="border-t border-gray-600 pt-3">
                          <h4 className="text-sm font-bold text-purple-400 mb-2 flex items-center">
                            <Layers className="w-4 h-4 mr-1" />
                            EMA Stack Board
                          </h4>
                          <div className="space-y-1 text-xs">
                            <div className="flex justify-between">
                              <span className="text-gray-400">Stack Signal:</span>
                              <span className={`font-medium ${
                                pair.emaStackBoard.signal === 'bullish' ? 'text-green-400' :
                                pair.emaStackBoard.signal === 'bearish' ? 'text-red-400' : 'text-gray-400'
                              }`}>
                                {pair.emaStackBoard.signal.toUpperCase()}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-400">Stack Quality:</span>
                              <span className={`font-medium ${
                                pair.emaStackBoard.stackQuality === 'strong' ? 'text-green-400' :
                                pair.emaStackBoard.stackQuality === 'moderate' ? 'text-yellow-400' : 'text-red-400'
                              }`}>
                                {pair.emaStackBoard.stackQuality.toUpperCase()}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-400">Momentum:</span>
                              <span className="text-white font-medium">
                                {pair.emaStackBoard.momentum.toUpperCase()}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="border-t border-gray-600 pt-3">
                          <h4 className="text-sm font-bold text-blue-400 mb-2">Timeframe Confluence</h4>
                          <div className="space-y-1">
                            {pair.trends.map(trend => (
                              <div key={trend.timeframe} className="flex justify-between text-xs">
                                <span className="text-gray-400">{trend.timeframe}:</span>
                                <span className={`font-medium ${
                                  trend.confluenceScore > 0.7 ? 'text-green-400' :
                                  trend.confluenceScore > 0.5 ? 'text-yellow-400' : 'text-red-400'
                                }`}>
                                  {(trend.confluenceScore * 100).toFixed(0)}%
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    ) : null;
                  })()}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'signals' && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold">Stored Trading Signals</h2>
              <div className="flex items-center space-x-4 text-sm">
                <div className="flex items-center">
                  <div className="w-3 h-3 bg-green-500 rounded-full mr-2"></div>
                  <span className="text-gray-400">High Quality ({highQualitySignals})</span>
                </div>
                <div className="flex items-center">
                  <div className="w-3 h-3 bg-yellow-500 rounded-full mr-2"></div>
                  <span className="text-gray-400">Medium Quality ({activeSignals.filter(s => s.signalQuality === 'medium').length})</span>
                </div>
                <div className="flex items-center">
                  <div className="w-3 h-3 bg-red-500 rounded-full mr-2"></div>
                  <span className="text-gray-400">Low Quality ({activeSignals.filter(s => s.signalQuality === 'low').length})</span>
                </div>
                <div className="flex items-center">
                  <Database className={`w-4 h-4 ${dataSourceInfo.color} mr-2`} />
                  <span className={`text-sm ${dataSourceInfo.color}`}>
                    {dataSourceInfo.name}
                  </span>
                </div>
              </div>
            </div>
            
            {dataProvider === 'twelve-data' && (
              <div className="mb-4 p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                <div className="flex items-center text-blue-400 mb-1">
                  <Clock className="w-4 h-4 mr-2" />
                  <span className="font-medium">Optimized Scanning Mode</span>
                </div>
                <p className="text-sm text-gray-300">
                  Signals are preserved between scans to maximize API efficiency. 
                  New signals are added during scheduled scans while maintaining signal history.
                </p>
              </div>
            )}
            
            <SignalPanel 
              signals={activeSignals} 
              onExecuteTrade={handleExecuteTrade}
            />
          </div>
        )}

        {activeTab === 'settings' && (
          <div>
            <SettingsPanel
              settings={settings}
              onSettingsChange={setSettings}
              onSave={() => alert('Advanced settings saved successfully!')}
              symbolCategories={symbolCategories}
              dataProvider={dataProvider}
              onProviderChange={onProviderChange}
              apiStatus={apiStatus}
              twelveDataStatus={twelveDataStatus}
            />
          </div>
        )}

        {activeTab === 'alerts' && (
          <div>
            <AlertsPanel
              alerts={alerts}
              onMarkAsRead={markAlertAsRead}
              onClearAll={clearAlerts}
            />
          </div>
        )}
      </main>
    </div>
  );
}

export default App;