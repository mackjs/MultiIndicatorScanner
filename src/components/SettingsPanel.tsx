import React from 'react';
import { ScannerSettings } from '../types/trading';
import { Settings, Save, ChevronDown, ChevronUp, Target, Layers, BarChart3, Database } from 'lucide-react';
import { DataSourceSwitcher } from './DataSourceSwitcher';

interface SettingsPanelProps {
  settings: ScannerSettings;
  onSettingsChange: (settings: ScannerSettings) => void;
  onSave?: () => void;
  symbolCategories?: Record<string, string[]>;
  dataProvider?: 'alpha-vantage' | 'twelve-data' | 'demo';
  onProviderChange?: (provider: 'alpha-vantage' | 'twelve-data' | 'demo') => void;
  apiStatus?: { status: 'ok' | 'error' | 'checking'; message: string };
  twelveDataStatus?: {
    remaining: number;
    total: number;
    resetTime: number;
    canRequest: boolean;
  } | null;
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({ 
  settings, 
  onSettingsChange, 
  onSave,
  symbolCategories = {},
  dataProvider = 'demo',
  onProviderChange,
  apiStatus = { status: 'checking', message: 'Checking...' },
  twelveDataStatus
}) => {
  const [expandedCategories, setExpandedCategories] = React.useState<Record<string, boolean>>({
    'Forex Majors': true,
  });

  const handleChange = (key: keyof ScannerSettings, value: any) => {
    onSettingsChange({
      ...settings,
      [key]: value,
    });
  };

  const toggleCategory = (category: string) => {
    setExpandedCategories(prev => ({
      ...prev,
      [category]: !prev[category]
    }));
  };

  const toggleAllInCategory = (category: string, symbols: string[]) => {
    const allSelected = symbols.every(symbol => settings.symbols.includes(symbol));
    const newSymbols = allSelected
      ? settings.symbols.filter(s => !symbols.includes(s))
      : [...new Set([...settings.symbols, ...symbols])];
    
    handleChange('symbols', newSymbols);
  };

  return (
    <div className="bg-gray-800 rounded-lg p-6">
      <div className="flex items-center mb-6">
        <Settings className="w-6 h-6 text-blue-400 mr-3" />
        <h2 className="text-xl font-bold text-white">Advanced Scanner Settings</h2>
      </div>

      <div className="space-y-6">
        {/* Data Source Configuration */}
        {onProviderChange && (
          <DataSourceSwitcher
            currentProvider={dataProvider}
            onProviderChange={onProviderChange}
            apiStatus={apiStatus}
            twelveDataStatus={twelveDataStatus}
          />
        )}

        {/* Analysis Board Selection */}
        <div className="bg-gray-700 rounded-lg p-4">
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
            <BarChart3 className="w-5 h-5 mr-2 text-blue-400" />
            Analysis Board Configuration
          </h3>
          <div className="grid grid-cols-1 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Primary Analysis Board
              </label>
              <select
                value={settings.primaryBoard}
                onChange={(e) => handleChange('primaryBoard', e.target.value)}
                className="w-full bg-gray-600 border border-gray-500 rounded px-3 py-2 text-white focus:outline-none focus:border-blue-500"
              >
                <option value="ema-cross">EMA Cross + HTF Bias + RSI</option>
                <option value="ema-stack">Multiple EMA Stack</option>
                <option value="combined">Combined Analysis</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Confluence Threshold ({(settings.confluenceThreshold * 100).toFixed(0)}%)
              </label>
              <input
                type="range"
                min="0.5"
                max="1"
                step="0.05"
                value={settings.confluenceThreshold}
                onChange={(e) => handleChange('confluenceThreshold', parseFloat(e.target.value))}
                className="w-full"
              />
              <div className="flex justify-between text-xs text-gray-400 mt-1">
                <span>50%</span>
                <span>75%</span>
                <span>100%</span>
              </div>
            </div>
          </div>
        </div>

        {/* EMA Cross Board Settings */}
        <div className="bg-gray-700 rounded-lg p-4">
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
            <Target className="w-5 h-5 mr-2 text-green-400" />
            EMA Cross + HTF Bias + RSI Filter
          </h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Fast EMA Period
              </label>
              <input
                type="number"
                value={settings.fastEMA}
                onChange={(e) => handleChange('fastEMA', parseInt(e.target.value))}
                className="w-full bg-gray-600 border border-gray-500 rounded px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                min="1"
                max="200"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Slow EMA Period
              </label>
              <input
                type="number"
                value={settings.slowEMA}
                onChange={(e) => handleChange('slowEMA', parseInt(e.target.value))}
                className="w-full bg-gray-600 border border-gray-500 rounded px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                min="1"
                max="500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                RSI Period
              </label>
              <input
                type="number"
                value={settings.rsiPeriod}
                onChange={(e) => handleChange('rsiPeriod', parseInt(e.target.value))}
                className="w-full bg-gray-600 border border-gray-500 rounded px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                min="2"
                max="50"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Higher TF Multiplier
              </label>
              <input
                type="number"
                value={settings.higherTFMultiplier}
                onChange={(e) => handleChange('higherTFMultiplier', parseInt(e.target.value))}
                className="w-full bg-gray-600 border border-gray-500 rounded px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                min="1"
                max="6"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                RSI Overbought
              </label>
              <input
                type="number"
                value={settings.rsiOverbought}
                onChange={(e) => handleChange('rsiOverbought', parseInt(e.target.value))}
                className="w-full bg-gray-600 border border-gray-500 rounded px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                min="50"
                max="90"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                RSI Oversold
              </label>
              <input
                type="number"
                value={settings.rsiOversold}
                onChange={(e) => handleChange('rsiOversold', parseInt(e.target.value))}
                className="w-full bg-gray-600 border border-gray-500 rounded px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                min="10"
                max="50"
              />
            </div>
          </div>
        </div>

        {/* EMA Stack Board Settings */}
        <div className="bg-gray-700 rounded-lg p-4">
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
            <Layers className="w-5 h-5 mr-2 text-purple-400" />
            Multiple EMA Stack Configuration
          </h3>
          <div className="grid grid-cols-5 gap-3">
            {[1, 2, 3, 4, 5].map((num) => (
              <div key={num}>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  EMA {num}
                </label>
                <input
                  type="number"
                  value={settings[`ema${num}` as keyof ScannerSettings] as number}
                  onChange={(e) => handleChange(`ema${num}` as keyof ScannerSettings, parseInt(e.target.value))}
                  className="w-full bg-gray-600 border border-gray-500 rounded px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                  min="1"
                  max="500"
                />
              </div>
            ))}
          </div>
          <div className="mt-3 text-xs text-gray-400">
            <p>EMAs should be in ascending order for proper stack analysis</p>
            <p>Current order: {[settings.ema1, settings.ema2, settings.ema3, settings.ema4, settings.ema5].join(' < ')}</p>
          </div>
        </div>

        {/* Risk Management */}
        <div className="bg-gray-700 rounded-lg p-4">
          <h3 className="text-lg font-semibold text-white mb-4">Risk Management</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Risk Percentage (%)
              </label>
              <input
                type="number"
                step="0.1"
                value={settings.riskPercent}
                onChange={(e) => handleChange('riskPercent', parseFloat(e.target.value))}
                className="w-full bg-gray-600 border border-gray-500 rounded px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                min="0.1"
                max="10"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Account Balance ($)
              </label>
              <input
                type="number"
                value={settings.accountBalance}
                onChange={(e) => handleChange('accountBalance', parseFloat(e.target.value))}
                className="w-full bg-gray-600 border border-gray-500 rounded px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                min="100"
              />
            </div>
          </div>
        </div>

        {/* Timeframes */}
        <div className="bg-gray-700 rounded-lg p-4">
          <h3 className="text-lg font-semibold text-white mb-4">Active Timeframes</h3>
          <div className="grid grid-cols-3 gap-2">
            {['M5', 'M15', 'M30', 'H1', 'H4', 'H8'].map((tf) => (
              <label key={tf} className="flex items-center bg-gray-600 rounded p-2 hover:bg-gray-550 transition-colors">
                <input
                  type="checkbox"
                  checked={settings.timeframes.includes(tf)}
                  onChange={(e) => {
                    const newTimeframes = e.target.checked
                      ? [...settings.timeframes, tf]
                      : settings.timeframes.filter(t => t !== tf);
                    handleChange('timeframes', newTimeframes);
                  }}
                  className="mr-2 text-blue-500 bg-gray-700 border-gray-600 rounded focus:ring-blue-500"
                />
                <span className="text-sm text-gray-300 font-medium">{tf}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Symbol Selection */}
        <div className="bg-gray-700 rounded-lg p-4">
          <h3 className="text-lg font-semibold text-white mb-4">
            Trading Instruments ({settings.symbols.length} selected)
          </h3>
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {Object.entries(symbolCategories).map(([category, symbols]) => (
              <div key={category} className="border border-gray-600 rounded-lg">
                <button
                  onClick={() => toggleCategory(category)}
                  className="w-full flex items-center justify-between p-3 bg-gray-600 hover:bg-gray-550 rounded-t-lg transition-colors"
                >
                  <div className="flex items-center">
                    <span className="font-medium text-white">{category}</span>
                    <span className="ml-2 text-xs bg-blue-600 text-white px-2 py-1 rounded">
                      {symbols.filter(s => settings.symbols.includes(s)).length}/{symbols.length}
                    </span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleAllInCategory(category, symbols);
                      }}
                      className="text-xs bg-gray-500 hover:bg-gray-400 text-white px-2 py-1 rounded"
                    >
                      {symbols.every(s => settings.symbols.includes(s)) ? 'Deselect All' : 'Select All'}
                    </button>
                    {expandedCategories[category] ? 
                      <ChevronUp className="w-4 h-4 text-gray-300" /> : 
                      <ChevronDown className="w-4 h-4 text-gray-300" />
                    }
                  </div>
                </button>
                
                {expandedCategories[category] && (
                  <div className="p-3 bg-gray-650">
                    <div className="grid grid-cols-3 gap-2">
                      {symbols.map((symbol) => (
                        <label key={symbol} className="flex items-center bg-gray-600 rounded p-2 hover:bg-gray-550 transition-colors">
                          <input
                            type="checkbox"
                            checked={settings.symbols.includes(symbol)}
                            onChange={(e) => {
                              const newSymbols = e.target.checked
                                ? [...settings.symbols, symbol]
                                : settings.symbols.filter(s => s !== symbol);
                              handleChange('symbols', newSymbols);
                            }}
                            className="mr-2 text-blue-500 bg-gray-700 border-gray-600 rounded focus:ring-blue-500"
                          />
                          <span className="text-xs text-gray-300 font-medium">{symbol}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* System Settings */}
        <div className="bg-gray-700 rounded-lg p-4">
          <h3 className="text-lg font-semibold text-white mb-4">System Settings</h3>
          <div className="flex items-center justify-between">
            <div className="flex space-x-6">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={settings.alertsEnabled}
                  onChange={(e) => handleChange('alertsEnabled', e.target.checked)}
                  className="mr-2 text-blue-500 bg-gray-600 border-gray-500 rounded focus:ring-blue-500"
                />
                <span className="text-sm text-gray-300">Enable Confluence Alerts</span>
              </label>
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={settings.autoTradeEnabled}
                  onChange={(e) => handleChange('autoTradeEnabled', e.target.checked)}
                  className="mr-2 text-blue-500 bg-gray-600 border-gray-500 rounded focus:ring-blue-500"
                />
                <span className="text-sm text-gray-300">Auto Trade (High Confluence)</span>
              </label>
            </div>
            {onSave && (
              <button
                onClick={onSave}
                className="flex items-center px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors"
              >
                <Save className="w-4 h-4 mr-2" />
                Save Settings
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};