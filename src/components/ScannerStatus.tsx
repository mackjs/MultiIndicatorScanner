import React from 'react';
import { Activity, Wifi, WifiOff, Clock, Database, Timer } from 'lucide-react';

interface ScannerStatusProps {
  isScanning: boolean;
  lastUpdate: Date;
  activeSymbols: number;
  activeSignals: number;
  scanStatus?: {
    scansRemaining: number | string;
    nextScanIn: string;
    totalScansToday: number | string;
  };
  dataProvider?: string;
}

export const ScannerStatus: React.FC<ScannerStatusProps> = ({
  isScanning,
  lastUpdate,
  activeSymbols,
  activeSignals,
  scanStatus,
  dataProvider = 'demo',
}) => {
  const isLimitedProvider = dataProvider === 'twelve-data';

  return (
    <div className="bg-gray-800 rounded-lg p-4">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center">
          <div className={`p-2 rounded-full mr-3 ${
            isScanning ? 'bg-green-500/20' : 'bg-red-500/20'
          }`}>
            {isScanning ? 
              <Wifi className="w-5 h-5 text-green-400 animate-pulse" /> : 
              <WifiOff className="w-5 h-5 text-red-400" />
            }
          </div>
          <div>
            <h3 className="text-lg font-bold text-white">Scanner Status</h3>
            <p className={`text-sm ${isScanning ? 'text-green-400' : 'text-red-400'}`}>
              {isScanning ? 'Scanning...' : 'Standby'}
            </p>
          </div>
        </div>
        <div className="text-right">
          <div className="flex items-center mb-1">
            <Activity className={`w-4 h-4 mr-2 ${
              isScanning ? 'text-green-400 animate-pulse' : 'text-gray-400'
            }`} />
            <span className="text-white font-medium">
              {isLimitedProvider ? 'Optimized Scanning' : 'Real-time Scanning'}
            </span>
          </div>
        </div>
      </div>

      {/* Scan Limits for Twelve Data */}
      {isLimitedProvider && scanStatus && (
        <div className="mb-4 p-3 bg-gray-700/50 rounded-lg">
          <div className="flex items-center mb-2">
            <Database className="w-4 h-4 text-blue-400 mr-2" />
            <span className="text-sm font-medium text-white">Daily Scan Limits</span>
          </div>
          
          <div className="grid grid-cols-3 gap-3 text-xs">
            <div className="text-center">
              <div className={`font-bold ${
                typeof scanStatus.scansRemaining === 'number' && scanStatus.scansRemaining < 20 ? 'text-red-400' :
                typeof scanStatus.scansRemaining === 'number' && scanStatus.scansRemaining < 50 ? 'text-yellow-400' : 'text-green-400'
              }`}>
                {scanStatus.scansRemaining}
              </div>
              <div className="text-gray-400">Remaining</div>
            </div>
            
            <div className="text-center">
              <div className="font-bold text-blue-400">
                {scanStatus.totalScansToday}
              </div>
              <div className="text-gray-400">Used Today</div>
            </div>
            
            <div className="text-center">
              <div className="font-bold text-purple-400 flex items-center justify-center">
                <Timer className="w-3 h-3 mr-1" />
                {scanStatus.nextScanIn}
              </div>
              <div className="text-gray-400">Next Scan</div>
            </div>
          </div>
          
          {typeof scanStatus.scansRemaining === 'number' && scanStatus.scansRemaining < 20 && (
            <div className="mt-2 text-xs text-yellow-400 bg-yellow-500/10 rounded p-2">
              ⚠️ Low scan count remaining. Signals will be preserved until tomorrow's reset.
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-gray-700 rounded p-3">
          <div className="text-center">
            <p className="text-2xl font-bold text-blue-400">{activeSymbols}</p>
            <p className="text-sm text-gray-300">Active Symbols</p>
          </div>
        </div>
        <div className="bg-gray-700 rounded p-3">
          <div className="text-center">
            <p className="text-2xl font-bold text-green-400">{activeSignals}</p>
            <p className="text-sm text-gray-300">Stored Signals</p>
          </div>
        </div>
      </div>

      <div className="mt-4 text-center">
        <div className="flex items-center justify-center mb-2">
          <Clock className="w-4 h-4 text-gray-400 mr-2" />
          <p className="text-xs text-gray-400">
            Last Update: {lastUpdate.toLocaleTimeString()}
          </p>
        </div>
        
        {isLimitedProvider ? (
          <div className="text-xs text-gray-500">
            Signals preserved between scans • Optimized for API limits
          </div>
        ) : (
          <div className="w-full bg-gray-700 rounded-full h-1 mt-2">
            <div className="bg-blue-500 h-1 rounded-full animate-pulse" style={{ width: '70%' }} />
          </div>
        )}
      </div>
    </div>
  );
};