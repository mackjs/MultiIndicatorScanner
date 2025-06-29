import React from 'react';
import { Wifi, WifiOff, AlertCircle, CheckCircle } from 'lucide-react';

interface ApiStatusIndicatorProps {
  status: { status: 'ok' | 'error' | 'checking'; message: string };
}

export const ApiStatusIndicator: React.FC<ApiStatusIndicatorProps> = ({ status }) => {
  const getStatusIcon = () => {
    switch (status.status) {
      case 'ok':
        return <CheckCircle className="w-4 h-4 text-green-400" />;
      case 'error':
        return <AlertCircle className="w-4 h-4 text-red-400" />;
      case 'checking':
        return <Wifi className="w-4 h-4 text-yellow-400 animate-pulse" />;
      default:
        return <WifiOff className="w-4 h-4 text-gray-400" />;
    }
  };

  const getStatusColor = () => {
    switch (status.status) {
      case 'ok':
        return 'text-green-400';
      case 'error':
        return 'text-red-400';
      case 'checking':
        return 'text-yellow-400';
      default:
        return 'text-gray-400';
    }
  };

  return (
    <div className="flex items-center space-x-2 bg-gray-700 rounded-lg p-2">
      {getStatusIcon()}
      <div className="text-xs">
        <div className={`font-medium ${getStatusColor()}`}>
          {status.status === 'ok' ? 'Live Data' : 
           status.status === 'error' ? 'Mock Data' : 
           'Connecting...'}
        </div>
        <div className="text-gray-400 text-xs">{status.message}</div>
      </div>
    </div>
  );
};