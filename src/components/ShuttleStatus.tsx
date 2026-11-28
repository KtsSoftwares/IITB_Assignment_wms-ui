import React, { useEffect, useState } from 'react';
import { Bot, BatteryCharging } from 'lucide-react';
import type { ShuttleStatusData } from '../types';
import { apiRequest } from '../api/client';

export const ShuttleStatus: React.FC = () => {
  const [shuttle, setShuttle] = useState<ShuttleStatusData | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest<ShuttleStatusData>('/api/shuttle/')
      .then(setShuttle)
      .catch((err) => setError(err.message || 'Unable to fetch shuttle status'));
  }, []);

  if (error) return <div className="alert alert-error">{error}</div>;
  if (!shuttle) return <p className="muted-text">Loading shuttle telemetry...</p>;

  return (
    <div className="page-section">
      <h2>Shuttle Telemetry</h2>
      <div className="card shuttle-card">
        <div className="shuttle-header">
          <Bot size={32} color="#2563eb" />
          <div>
            <h3>{shuttle.identifier}</h3>
            <span className="badge badge-info">{shuttle.status}</span>
          </div>
        </div>

        <div className="battery-section">
          <div className="detail-row">
            <span>
              <BatteryCharging size={16} /> Battery Level
            </span>
            <strong>{shuttle.battery_percentage}%</strong>
          </div>
          <div className="progress-track">
            <div
              className="progress-fill"
              style={{ width: `${Math.min(100, Math.max(0, shuttle.battery_percentage))}%` }}
            />
          </div>
          <p className="muted-text">
            Last database sync: {new Date(shuttle.updated_at).toLocaleString()}
          </p>
        </div>
      </div>
    </div>
  );
};