import React from 'react';
import { Alert } from '../types/trading';
import { Bell, BellRing, X, CheckCircle } from 'lucide-react';

interface AlertsPanelProps {
  alerts: Alert[];
  onMarkAsRead: (alertId: string) => void;
  onClearAll: () => void;
}

export const AlertsPanel: React.FC<AlertsPanelProps> = ({ 
  alerts, 
  onMarkAsRead, 
  onClearAll 
}) => {
  const unreadCount = alerts.filter(alert => !alert.read).length;

  if (alerts.length === 0) {
    return (
      <div className="bg-gray-800 rounded-lg p-6 text-center">
        <Bell className="w-12 h-12 text-gray-400 mx-auto mb-2" />
        <p className="text-gray-400">No alerts</p>
        <p className="text-sm text-gray-500">You'll be notified of new signals here</p>
      </div>
    );
  }

  return (
    <div className="bg-gray-800 rounded-lg p-4">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center">
          <BellRing className="w-6 h-6 text-blue-400 mr-3" />
          <h2 className="text-xl font-bold text-white">
            Alerts {unreadCount > 0 && (
              <span className="bg-red-500 text-white text-xs px-2 py-1 rounded-full ml-2">
                {unreadCount}
              </span>
            )}
          </h2>
        </div>
        {alerts.length > 0 && (
          <button
            onClick={onClearAll}
            className="text-sm text-gray-400 hover:text-white transition-colors"
          >
            Clear All
          </button>
        )}
      </div>

      <div className="space-y-2 max-h-96 overflow-y-auto">
        {alerts.map((alert) => (
          <div
            key={alert.id}
            className={`p-3 rounded-lg border-l-4 ${
              alert.read 
                ? 'bg-gray-700 border-gray-600' 
                : 'bg-gray-700/80 border-blue-500'
            } ${!alert.read ? 'ring-1 ring-blue-500/20' : ''}`}
          >
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center mb-1">
                  <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium mr-2 ${
                    alert.type === 'consensus' ? 'bg-blue-100 text-blue-800' :
                    alert.type === 'entry' ? 'bg-green-100 text-green-800' :
                    'bg-red-100 text-red-800'
                  }`}>
                    {alert.type.charAt(0).toUpperCase() + alert.type.slice(1)}
                  </span>
                  <span className="font-bold text-white">{alert.symbol}</span>
                </div>
                <p className="text-sm text-gray-300 mb-2">{alert.message}</p>
                <p className="text-xs text-gray-400">
                  {alert.timestamp.toLocaleString()}
                </p>
              </div>
              <div className="flex items-center space-x-2">
                {!alert.read && (
                  <button
                    onClick={() => onMarkAsRead(alert.id)}
                    className="text-blue-400 hover:text-blue-300 transition-colors"
                    title="Mark as read"
                  >
                    <CheckCircle className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};