export type UserRole = 'ADMIN' | 'AUDITOR' | 'TECHNICIAN';

export interface UserProfile {
    id: number;
    username: string;
    role: UserRole;
    is_active?: boolean;
}

export interface Pallet {
    id: number;
    pallet_number: string;
    barcode: string;
    item_name: string;
    quantity: number;
    loaded_at: string;
    loaded_by_username: string | null;
}

export interface StorageLocation {
    code: string;
    col: string;
    row: number;
    is_transfer_point: boolean;
    is_occupied: boolean;
    pallet: Pallet | null;
}

export interface WarehouseMapResponse {
    occupied_count: number;
    free_count: number;
    locations: StorageLocation[];
}

export interface ShuttleStatusData {
    identifier: string;
    status: string;
    battery_percentage: number;
    updated_at: string;
}

export interface DailySnapshot {
    date: string;
    occupied_count: number;
    free_count: number;
}

export interface AuditorDashboardResponse {
    summary: {
        total_storage: number;
        occupied_count: number;
        free_count: number;
        utilization_percent: number;
    };
    history: DailySnapshot[];
    occupied_locations: StorageLocation[];
}