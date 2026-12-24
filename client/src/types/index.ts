export type UserRole = 'LANDLORD' | 'TENANT';

export interface AuthUser {
  id: number;
  username: string;
  fullName: string;
  phone: string;
  cccd?: string;
  hometown?: string;
  role: UserRole;
}

export type RoomStatus = 'TRONG' | 'DANG_THUE' | 'SAP_TRA' | 'BAO_TRI';

export interface Room {
  id: number;
  room_code: string;
  area_m2: string;
  base_price: number;
  max_occupants: number;
  status: RoomStatus;
  description: string;
  active_contract_id: number | null;
  tenant_id: number | null;
  tenant_name: string | null;
  current_occupants: number;
}

export interface Occupant {
  record_id: number;
  kind: 'TENANT' | 'ROOMMATE';
  full_name: string;
  role_label: string;
  cccd: string;
  phone: string;
  hometown: string;
  room_code: string | null;
  contract_id: number | null;
  has_account: boolean;
}

export interface PrimaryTenant {
  id: number;
  full_name: string;
  phone: string;
  cccd: string;
  hometown: string;
}

export type ContractStatus = 'HIEU_LUC' | 'SAP_HET_HAN' | 'DA_THANH_LY';

export interface Contract {
  id: number;
  contract_code: string;
  room_id: number;
  room_code: string;
  tenant_id: number;
  tenant_name: string;
  tenant_phone: string;
  tenant_cccd: string;
  start_date: string;
  end_date: string;
  monthly_rent: number;
  deposit_amount: number;
  status: ContractStatus;
  current_occupants: number;
  max_occupants: number;
  liquidation_date?: string | null;
  deduction_amount?: number;
  refund_amount?: number;
}

export interface ServiceItem {
  id: number;
  code: string;
  name: string;
  unit: string;
  unit_price: number;
  is_metered: boolean;
  is_active: boolean;
}

export interface MeterRow {
  room_id: number;
  room_code: string;
  contract_id: number;
  tenant_name: string;
  reading_id: number | null;
  electric_old: number;
  electric_new: number | null;
  water_old: number;
  water_new: number | null;
  recorded_at: string | null;
}

export interface Invoice {
  id: number;
  invoice_code: string;
  contract_id: number;
  contract_code: string;
  room_code: string;
  tenant_name: string;
  tenant_phone: string;
  billing_month: number;
  billing_year: number;
  room_fee: number;
  service_total: number;
  total_amount: number;
  status: 'CHUA_THANH_TOAN' | 'DA_THANH_TOAN';
  payment_method: 'TIEN_MAT' | 'CHUYEN_KHOAN' | null;
  paid_at: string | null;
  created_at: string;
  items?: Array<{
    id: number;
    service_name: string;
    unit: string;
    quantity: string | number;
    unit_price: number;
    amount: number;
  }>;
}

export interface ReportOverview {
  rooms: {
    total_rooms: number;
    occupied_rooms: number;
    empty_rooms: number;
    maintenance_rooms: number;
    leaving_soon_rooms: number;
  };
  finance: {
    collected_total: number;
    unpaid_total: number;
    unpaid_count: number;
  };
  expiringContracts: Array<{
    id: number;
    contract_code: string;
    room_code: string;
    tenant_name: string;
    end_date: string;
    status: string;
  }>;
}
