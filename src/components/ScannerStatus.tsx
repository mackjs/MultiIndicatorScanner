import React from 'react';
import { Activity, Wifi, WifiOff } from 'lucide-react';

interface ScannerStatusProps {
  isScanning: boolean;
  lastUpdate: Date;
  activeSymbols: number;
  activeSignals: number;
}

export const ScannerStatus: React.FC<ScannerStatusProps> = ({
  isScanning,
  lastUpdate,
  activeSymbols,
  activeSignals,
}) => {
  return (
    <div className="bg-gray-800 rounded-lg p-4">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center">
          <div className={`p-2 rounded-full mr-3 ${
            isScanning ? 'bg-green-500/20' : 'bg-red-500/20'
          }`}>
            {isScanning ? 
              <Wifi className="w-5 h-5 text-green-400" /> : 
              <WifiOff className="w-5 h-5 text-red-400" />
            }
          </div>
          <div>
            <h3 className="text-lg font-bold text-white">Scanner Status</h3>
            <p className={`text-sm ${isScanning ? 'text-green-400' : 'text-red-400'}`}>
              {isScanning ? 'Active' : 'Inactive'}
            </p>
          </div>
        </div>
        <div className="text-right">
          <div className="flex items-center mb-1">
            <Activity className={`w-4 h-4 mr-2 ${
              isScanning ? 'text-green-400 animate-pulse' : 'text-gray-400'
            }`} />
            <span className="text-white font-medium">
              {isScanning ? 'Scanning...' : 'Stopped'}
            </span>
          </div>
        </div>
      </div>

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
            <p className="text-sm text-gray-300">Active Signals</p>
          </div>
        </div>
      </div>

      {isScanning && (
        <div className="mt-4 text-center">
          <p className="text-xs text-gray-400">
            Last Update: {lastUpdate.toLocaleTimeString()}
          </p>
          <div className="w-full bg-gray-700 rounded-full h-1 mt-2">
            <div className="bg-blue-500 h-1 rounded-full animate-pulse" style={{ width: '70%' }} />
          </div>
        </div>
      )}
    </div>
  );
};