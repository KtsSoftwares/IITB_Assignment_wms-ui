import React, { useState } from 'react';
import { X, PackagePlus } from 'lucide-react';
import type { StorageLocation } from '../types';
import { apiRequest } from '../api/client';

interface Props {
    locations: StorageLocation[];
    defaultLocation?: string;
    onClose: () => void;
    onSuccess: (message: string) => void;
}

export const LoadPalletModal: React.FC<Props> = ({
    locations,
    defaultLocation = '',
    onClose,
    onSuccess,
}) => {
    const freeLocations = locations.filter((l) => !l.is_transfer_point && !l.is_occupied);

    const [palletNumber, setPalletNumber] = useState('');
    const [barcode, setBarcode] = useState('');
    const [itemName, setItemName] = useState('');
    const [quantity, setQuantity] = useState('1');
    const [locationCode, setLocationCode] = useState(
        defaultLocation || (freeLocations[0]?.code ?? '')
    );
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setSubmitting(true);
        try {
            const res = await apiRequest<{ message: string }>('/api/warehouse/load/', {
                method: 'POST',
                body: JSON.stringify({
                    pallet_number: palletNumber,
                    barcode,
                    item_name: itemName,
                    quantity: Number(quantity),
                    location_code: locationCode,
                }),
            });
            onSuccess(res.message);
            onClose();
        } catch (err: any) {
            setError(err.message || 'Failed to load pallet');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="load-modal-title">
            <div className="card modal-card">
                <div className="modal-header">
                    <h2 id="load-modal-title">
                        <PackagePlus size={20} /> Load Pallet via A1
                    </h2>
                    <button type="button" className="icon-btn" onClick={onClose} aria-label="Close modal">
                        <X size={20} />
                    </button>
                </div>

                {error && (
                    <div className="alert alert-error" role="alert">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="form-stack">
                    <label className="form-field">
                        <span>Pallet Number</span>
                        <input
                            name="pallet_number"
                            required
                            value={palletNumber}
                            onChange={e => setPalletNumber(e.target.value)}
                            placeholder="e.g. PLT-2001"
                        />
                    </label>

                    <label className="form-field">
                        <span>Barcode</span>
                        <input
                            name="barcode"
                            required
                            value={barcode}
                            onChange={e => setBarcode(e.target.value)}
                            placeholder="e.g. 890123459999"
                        />
                    </label>

                    <label className="form-field">
                        <span>Item / Product Name</span>
                        <input
                            name="item_name"
                            required
                            value={itemName}
                            onChange={e => setItemName(e.target.value)}
                            placeholder="e.g. Control Modules"
                        />
                    </label>

                    <div className="form-row">
                        <label className="form-field">
                            <span>Quantity</span>
                            <input
                                name="quantity"
                                type="number"
                                min={1}
                                required
                                value={quantity}
                                onChange={e => setQuantity(e.target.value)}
                            />
                        </label>

                        <label className="form-field">
                            <span>Destination Location</span>
                            <select
                                name="location_code"
                                required
                                value={locationCode}
                                onChange={e => setLocationCode(e.target.value)}
                            >
                                {freeLocations.length === 0 && <option value="">No free slots</option>}
                                {freeLocations.map(loc => (
                                    <option key={loc.code} value={loc.code}>
                                        {loc.code}
                                    </option>
                                ))}
                            </select>
                        </label>
                    </div>

                    <div className="modal-actions">
                        <button type="button" className="btn btn-secondary" onClick={onClose}>
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="btn btn-primary"
                            disabled={submitting || freeLocations.length === 0} >
                            {submitting ? 'Transferring...' : 'Confirm Load'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};