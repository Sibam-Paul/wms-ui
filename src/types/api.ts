export type UserRole = 'ADMIN' | 'AUDITOR' | 'TECHNICIAN';

export interface User {
  id: number;
  username: string;
  role: UserRole;
  is_active: boolean;
  date_joined: string;
}

export interface LoginResponse {
  access: string;
  refresh: string;
  user: User;
}

export interface Pallet {
  id: number;
  pallet_number: string;
  barcode: string;
  item_name: string;
  quantity: number;
  status: 'IN_STOCK' | 'UNLOADED';
  location_code: string | null;
  loaded_at: string;
  loaded_by_username: string | null;
}

export type LocationState = 'TRANSFER' | 'FREE' | 'OCCUPIED';

export interface StorageLocation {
  code: string;
  col: string;
  row: number;
  is_transfer_point: boolean;
  state: LocationState;
  pallet: Pallet | null;
}

export interface WarehouseMapResponse {
  locations: StorageLocation[];
  summary: {
    total_storage_slots: number;
    occupied_count: number;
    free_count: number;
    transfer_point: string;
  };
  server_time: string;
}

export interface LoadPalletPayload {
  pallet_number: string;
  barcode: string;
  item_name: string;
  quantity: number;
  destination: string;
}

export interface ShuttleStatus {
  identifier: string;
  status: 'IDLE' | 'ACTIVE' | 'CHARGING' | 'MAINTENANCE';
  battery_percentage: number;
  updated_at: string;
}

export interface HistoryPoint {
  date: string;
  occupied: number;
  free: number;
  is_live: boolean;
  is_synthetic: boolean;
}

export interface MovementLog {
  id: number;
  pallet_number: string;
  item_name: string;
  action: 'LOAD' | 'UNLOAD';
  from_location: string;
  to_location: string;
  performed_by_username: string | null;
  created_at: string;
}

export interface AuditorDashboardResponse {
  summary: {
    total_storage_slots: number;
    occupied_count: number;
    free_count: number;
    occupancy_rate: number;
    total_units: number;
  };
  history: HistoryPoint[];
  history_definition: string;
  active_pallets: Pallet[];
  recent_movements: MovementLog[];
}