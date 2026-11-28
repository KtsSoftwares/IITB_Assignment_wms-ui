import React, { useState, useEffect, useCallback } from 'react';
import { PackagePlus, PackageMinus, RefreshCw, ArrowLeftRight, CheckCircle2, AlertCircle, CircleX } from 'lucide-react';
import type { StorageLocation, WarehouseMapResponse, UserRole } from '../types';
import { apiRequest } from '../api/client';
import { LoadPalletModal } from './LoadPalletModal';

interface Props {
    role: UserRole;
}

export const WarehouseMap: React.FC<Props> = ({ role }) => {
    const [data, setData] = useState<WarehouseMapResponse | null>(null);
    const [selectedCode, setSelectedCode] = useState<string | null>(null);
    const [showLoadModal, setShowLoadModal] = useState(false);
    const [preloadLocation, setPreloadLocation] = useState<string>('');
    const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
    const [unloading, setUnloading] = useState(false);
    const [mapError, setMapError] = useState<string | null>(null);

    const canOperate = role === 'TECHNICIAN' || role === 'ADMIN';

    const fetchMap = useCallback(async () => {
        try {
            const res = await apiRequest<WarehouseMapResponse>('/api/warehouse/map/');
            setData(res);
            setMapError(null);
        } catch (err: any) {
            setMapError(err.message || 'Unable to load warehouse floor map.');
        }
    }, []);

    useEffect(() => {
        fetchMap();
        // Poll every 3 seconds so cross-session updates appear within 5 seconds
        const interval = setInterval(() => {
            if (document.visibilityState === 'visible') {
                fetchMap();
            }
        }, 3000);
        return () => clearInterval(interval);
    }, [fetchMap]);

    const selectedLocation: StorageLocation | undefined = data?.locations.find(
        loc => loc.code === selectedCode
    );

    const handleUnload = async (code: string) => {
        setUnloading(true);
        setFeedback(null);
        try {
            const res = await apiRequest<{ message: string }>('/api/warehouse/unload/', {
                method: 'POST',
                body: JSON.stringify({ location_code: code }),
            });
            setFeedback({ type: 'success', text: res.message });
            await fetchMap();
        } catch (err: any) {
            setFeedback({ type: 'error', text: err.message || 'Unload failed' });
        } finally {
            setUnloading(false);
        }
    };

    const openLoadFor = (code = '') => {
        setPreloadLocation(code);
        setShowLoadModal(true);
    };

    return (
        <div className="page-section">
            {mapError && (
                <div className="alert alert-error" role="alert">
                    <AlertCircle size={18} />
                    <span>{mapError}</span>
                </div>
            )}
            <div className="section-header">
                <div>
                    <h2>Warehouse Floor Map (5&times;5 Grid)</h2>
                    <p className="muted-text">
                        {data
                            ? `${data.occupied_count} Occupied • ${data.free_count} Free • Auto-syncing every 3s`
                            : 'Loading floor state...'}
                    </p>
                </div>

                <div className="header-actions">
                    <button type="button" className="btn btn-secondary" onClick={fetchMap}>
                        <RefreshCw size={16} /> Sync Now
                    </button>
                    {canOperate && (
                        <button type="button" className="btn btn-primary" onClick={() => openLoadFor('')}>
                            <PackagePlus size={16} /> Load Pallet
                        </button>
                    )}
                </div>
            </div>

            {feedback && (
                <div
                    className={`alert ${feedback.type === 'success' ? 'alert-success' : 'alert-error'}`}
                    role="status" >
                    {feedback.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}

                    <span className="alert-text">{feedback.text}</span>

                    <button
                        type="button"
                        className="alert-close-btn"
                        onClick={() => setFeedback(null)}
                        aria-label="Dismiss alert" >
                        <CircleX size={18} />
                    </button>
                </div>
            )}

            {/* Accessible Legend */}
            <div className="legend-bar" aria-label="Map Legend">
                <span className="legend-item">
                    <span className="swatch swatch-transfer" /> A1: Transfer Point (Entry / Exit)
                </span>
                <span className="legend-item">
                    <span className="swatch swatch-free" /> Free Storage (FREE)
                </span>
                <span className="legend-item">
                    <span className="swatch swatch-occupied" /> Occupied Storage (OCCUPIED)
                </span>
            </div>

            <div className="map-layout">
                {/* 5x5 Grid */}
                <div className="grid-wrapper">
                    <div className="warehouse-grid" role="grid" aria-label="Warehouse Storage Locations">
                        {data?.locations.map(loc => {
                            const isSelected = loc.code === selectedCode;
                            let cellClass = 'grid-cell ';
                            let badgeText = '';

                            if (loc.is_transfer_point) {
                                cellClass += 'cell-transfer';
                                badgeText = 'TRANSFER A1';
                            } else if (loc.is_occupied) {
                                cellClass += 'cell-occupied';
                                badgeText = 'OCCUPIED';
                            } else {
                                cellClass += 'cell-free';
                                badgeText = 'FREE';
                            }

                            if (isSelected) cellClass += ' cell-selected';

                            return (
                                <button
                                    key={loc.code}
                                    type="button"
                                    data-testid={`cell-${loc.code}`}
                                    aria-label={`${loc.code} ${badgeText}${loc.pallet ? ` Pallet ${loc.pallet.pallet_number}` : ''
                                        }`}
                                    className={cellClass}
                                    onClick={() => setSelectedCode(loc.code)}
                                >
                                    <span className="cell-code">{loc.code}</span>
                                    <span className="cell-status">
                                        {loc.is_transfer_point && <ArrowLeftRight size={12} />} {badgeText}
                                    </span>
                                    {loc.pallet && (
                                        <span className="cell-pallet">{loc.pallet.pallet_number}</span>
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Location / Pallet Inspector Panel */}
                <aside className="card inspector-card" aria-label="Location Inspector">
                    <h3>Location Details</h3>
                    {!selectedLocation ? (
                        <p className="muted-text">Select any cell on the 5×5 map to inspect its status or pallet contents.</p>
                    ) : selectedLocation.is_transfer_point ? (
                        <div>
                            <p>
                                <strong>Location:</strong> {selectedLocation.code} (Transfer Point)
                            </p>
                            <p className="muted-text">
                                Transient shuttle entry and exit bay. Pallets pass through A1 during Load and Unload operations and do not remain stored here.
                            </p>
                        </div>
                    ) : selectedLocation.is_occupied && selectedLocation.pallet ? (
                        <div className="detail-stack">
                            <div className="detail-row">
                                <span>Location</span>
                                <strong>{selectedLocation.code} (OCCUPIED)</strong>
                            </div>
                            <div className="detail-row">
                                <span>Pallet Number</span>
                                <strong>{selectedLocation.pallet.pallet_number}</strong>
                            </div>
                            <div className="detail-row">
                                <span>Barcode</span>
                                <code>{selectedLocation.pallet.barcode}</code>
                            </div>
                            <div className="detail-row">
                                <span>Item / Product</span>
                                <strong>{selectedLocation.pallet.item_name}</strong>
                            </div>
                            <div className="detail-row">
                                <span>Quantity</span>
                                <strong>{selectedLocation.pallet.quantity} units</strong>
                            </div>
                            <div className="detail-row">
                                <span>Loaded By</span>
                                <span>{selectedLocation.pallet.loaded_by_username || 'System'}</span>
                            </div>
                            <div className="detail-row">
                                <span>Loaded At</span>
                                <span>{new Date(selectedLocation.pallet.loaded_at).toLocaleString()}</span>
                            </div>

                            {canOperate && (
                                <button
                                    type="button"
                                    className="btn btn-danger btn-full"
                                    disabled={unloading}
                                    onClick={() => handleUnload(selectedLocation.code)}
                                >
                                    <PackageMinus size={16} />
                                    {unloading ? 'Unloading to A1...' : `Unload ${selectedLocation.code}`}
                                </button>
                            )}
                        </div>
                    ) : (
                        <div className="detail-stack">
                            <div className="detail-row">
                                <span>Location</span>
                                <strong>{selectedLocation.code} (FREE)</strong>
                            </div>
                            <p className="muted-text">This storage slot is currently empty and ready for pallet assignment.</p>
                            {canOperate && (
                                <button
                                    type="button"
                                    className="btn btn-primary btn-full"
                                    onClick={() => openLoadFor(selectedLocation.code)}
                                >
                                    <PackagePlus size={16} /> Load into {selectedLocation.code}
                                </button>
                            )}
                        </div>
                    )}
                </aside>
            </div>

            {showLoadModal && data && (
                <LoadPalletModal
                    locations={data.locations}
                    defaultLocation={preloadLocation}
                    onClose={() => setShowLoadModal(false)}
                    onSuccess={msg => {
                        setFeedback({ type: 'success', text: msg });
                        fetchMap();
                    }}
                />
            )}
        </div>
    );
};