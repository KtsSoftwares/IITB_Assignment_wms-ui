import React, { useEffect, useState } from 'react';
import type { AuditorDashboardResponse } from '../types';
import { apiRequest } from '../api/client';

export const AuditorDashboard: React.FC = () => {
    const [dashboard, setDashboard] = useState<AuditorDashboardResponse | null>(null);
    const [error, setError] = useState('');

    useEffect(() => {
        apiRequest<AuditorDashboardResponse>('/api/auditor/dashboard/')
            .then(setDashboard)
            .catch((err) => setError(err.message || 'Failed to load auditor dashboard'));
    }, []);

    if (error) return <div className="alert alert-error">{error}</div>;
    if (!dashboard) return <p className="muted-text">Loading audit report...</p>;

    const { summary, history, occupied_locations } = dashboard;

    return (
        <div className="page-section">
            <h2>Auditor Dashboard</h2>

            {/* KPI Cards */}
            <div className="kpi-grid">
                <div className="card kpi-card">
                    <span className="kpi-label">Occupied Slots</span>
                    <strong className="kpi-value text-red">{summary.occupied_count} / {summary.total_storage}</strong>
                </div>
                <div className="card kpi-card">
                    <span className="kpi-label">Free Capacity</span>
                    <strong className="kpi-value text-green">{summary.free_count} / {summary.total_storage}</strong>
                </div>
                <div className="card kpi-card">
                    <span className="kpi-label">Utilization Rate</span>
                    <strong className="kpi-value">{summary.utilization_percent}%</strong>
                </div>
            </div>

            {/* 7-Day Occupancy Chart */}
            <div className="card chart-card">
                <h3>7-Day Occupancy & Free Capacity History</h3>
                <p className="muted-text">
                    End-of-day occupied vs. free storage slots (out of 24 total slots). Today’s bar updates live with warehouse Load/Unload operations.
                </p>

                <div className="bar-chart" role="img" aria-label="7-day warehouse occupancy bar chart">
                    {history.map(day => {
                        const occPct = (day.occupied_count / 24) * 100;
                        const freePct = (day.free_count / 24) * 100;
                        return (
                            <div key={day.date} className="bar-column">
                                <div className="bar-values">
                                    <span className="text-red">{day.occupied_count}</span> /{' '}
                                    <span className="text-green">{day.free_count}</span>
                                </div>
                                <div className="bar-stack">
                                    <div
                                        className="bar-seg-free"
                                        style={{ height: `${freePct}%` }}
                                        title={`Free: ${day.free_count}`}
                                    />
                                    <div
                                        className="bar-seg-occ"
                                        style={{ height: `${occPct}%` }}
                                        title={`Occupied: ${day.occupied_count}`}
                                    />
                                </div>
                                <span className="bar-date">{day.date.slice(5)}</span>
                            </div>
                        );
                    })}
                </div>

                <div className="legend-bar">
                    <span className="legend-item">
                        <span className="swatch swatch-occupied" /> Occupied
                    </span>
                    <span className="legend-item">
                        <span className="swatch swatch-free" /> Free Capacity
                    </span>
                </div>
            </div>

            {/* Active Inventory Table */}
            <div className="card">
                <h3>Stored Pallets Inspection ({occupied_locations.length})</h3>
                <div className="table-responsive">
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>Slot</th>
                                <th>Pallet #</th>
                                <th>Barcode</th>
                                <th>Item Name</th>
                                <th>Qty</th>
                                <th>Loaded By</th>
                                <th>Loaded At</th>
                            </tr>
                        </thead>
                        <tbody>
                            {occupied_locations.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="muted-text">No pallets currently stored.</td>
                                </tr>
                            ) : (
                                occupied_locations.map(loc => (
                                    <tr key={loc.code}>
                                        <td data-label="Slot"><strong>{loc.code}</strong></td>
                                        <td data-label="Pallet #">{loc.pallet?.pallet_number}</td>
                                        <td data-label="Barcode"><code>{loc.pallet?.barcode}</code></td>
                                        <td data-label="Item Name">{loc.pallet?.item_name}</td>
                                        <td data-label="Qty">{loc.pallet?.quantity}</td>
                                        <td data-label="Loaded By">{loc.pallet?.loaded_by_username || 'System'}</td>
                                        <td data-label="Loaded At">{loc.pallet ? new Date(loc.pallet.loaded_at).toLocaleString() : '-'}</td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};