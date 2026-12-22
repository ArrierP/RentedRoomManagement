-- 001_init.sql: Rented Room Management Schema
-- Enforces R1-R4 integrity constraints and BR01-BR08 business rules

CREATE TABLE IF NOT EXISTS schema_migrations (
  version VARCHAR(255) PRIMARY KEY,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  phone VARCHAR(20) NOT NULL UNIQUE,
  cccd VARCHAR(12) NOT NULL UNIQUE,
  hometown VARCHAR(200) DEFAULT '',
  date_of_birth DATE,
  role VARCHAR(20) NOT NULL CHECK (role IN ('LANDLORD', 'TENANT')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS accounts (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE, -- R4: 1 user -> max 1 account
  username VARCHAR(120) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS rooms (
  id SERIAL PRIMARY KEY,
  room_code VARCHAR(30) NOT NULL UNIQUE,
  area_m2 NUMERIC(6, 2) NOT NULL DEFAULT 20.00 CHECK (area_m2 > 0),
  base_price INTEGER NOT NULL CHECK (base_price >= 0),
  max_occupants INTEGER NOT NULL DEFAULT 2 CHECK (max_occupants > 0),
  status VARCHAR(20) NOT NULL DEFAULT 'TRONG' CHECK (status IN ('TRONG', 'DANG_THUE', 'SAP_TRA', 'BAO_TRI')),
  description TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS contracts (
  id SERIAL PRIMARY KEY,
  contract_code VARCHAR(30) NOT NULL UNIQUE,
  room_id INTEGER NOT NULL REFERENCES rooms(id) ON DELETE RESTRICT,
  tenant_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  monthly_rent INTEGER NOT NULL CHECK (monthly_rent >= 0),
  deposit_amount INTEGER NOT NULL CHECK (deposit_amount >= 0),
  status VARCHAR(20) NOT NULL DEFAULT 'HIEU_LUC' CHECK (status IN ('HIEU_LUC', 'SAP_HET_HAN', 'DA_THANH_LY')),
  liquidation_date DATE,
  deduction_amount INTEGER DEFAULT 0 CHECK (deduction_amount >= 0),
  refund_amount INTEGER DEFAULT 0,
  liquidation_note TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_contract_dates CHECK (end_date > start_date) -- BR08
);

-- R1: At most one active contract per room at any time
CREATE UNIQUE INDEX IF NOT EXISTS uq_active_contract_per_room
  ON contracts (room_id)
  WHERE status IN ('HIEU_LUC', 'SAP_HET_HAN');

CREATE TABLE IF NOT EXISTS roommates (
  id SERIAL PRIMARY KEY,
  contract_id INTEGER NOT NULL REFERENCES contracts(id) ON DELETE CASCADE,
  full_name VARCHAR(120) NOT NULL,
  cccd VARCHAR(12) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  hometown VARCHAR(200) DEFAULT '',
  relationship VARCHAR(60) DEFAULT 'Bạn ở ghép',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_roommate_contract_cccd UNIQUE (contract_id, cccd)
);

CREATE TABLE IF NOT EXISTS services (
  id SERIAL PRIMARY KEY,
  code VARCHAR(30) NOT NULL UNIQUE,
  name VARCHAR(80) NOT NULL,
  unit VARCHAR(30) NOT NULL,
  unit_price INTEGER NOT NULL CHECK (unit_price >= 0),
  is_metered BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS contract_services (
  id SERIAL PRIMARY KEY,
  contract_id INTEGER NOT NULL REFERENCES contracts(id) ON DELETE CASCADE,
  service_id INTEGER NOT NULL REFERENCES services(id) ON DELETE RESTRICT,
  custom_price INTEGER CHECK (custom_price IS NULL OR custom_price >= 0),
  CONSTRAINT uq_contract_service UNIQUE (contract_id, service_id)
);

CREATE TABLE IF NOT EXISTS meter_readings (
  id SERIAL PRIMARY KEY,
  room_id INTEGER NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  contract_id INTEGER NOT NULL REFERENCES contracts(id) ON DELETE CASCADE,
  billing_month INTEGER NOT NULL CHECK (billing_month BETWEEN 1 AND 12),
  billing_year INTEGER NOT NULL CHECK (billing_year >= 2000),
  electric_old INTEGER NOT NULL CHECK (electric_old >= 0),
  electric_new INTEGER NOT NULL,
  water_old INTEGER NOT NULL CHECK (water_old >= 0),
  water_new INTEGER NOT NULL,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_meter_values CHECK (electric_new >= electric_old AND water_new >= water_old), -- BR03
  CONSTRAINT uq_meter_room_period UNIQUE (room_id, billing_month, billing_year)
);

CREATE TABLE IF NOT EXISTS invoices (
  id SERIAL PRIMARY KEY,
  invoice_code VARCHAR(30) NOT NULL UNIQUE,
  contract_id INTEGER NOT NULL REFERENCES contracts(id) ON DELETE RESTRICT,
  billing_month INTEGER NOT NULL CHECK (billing_month BETWEEN 1 AND 12),
  billing_year INTEGER NOT NULL CHECK (billing_year >= 2000),
  room_fee INTEGER NOT NULL CHECK (room_fee >= 0),
  service_total INTEGER NOT NULL CHECK (service_total >= 0),
  total_amount INTEGER NOT NULL CHECK (total_amount >= 0),
  status VARCHAR(20) NOT NULL DEFAULT 'CHUA_THANH_TOAN' CHECK (status IN ('CHUA_THANH_TOAN', 'DA_THANH_TOAN')),
  payment_method VARCHAR(20) CHECK (payment_method IS NULL OR payment_method IN ('TIEN_MAT', 'CHUYEN_KHOAN')),
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_invoice_contract_period UNIQUE (contract_id, billing_month, billing_year) -- R3
);

CREATE TABLE IF NOT EXISTS invoice_items (
  id SERIAL PRIMARY KEY,
  invoice_id INTEGER NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  service_id INTEGER REFERENCES services(id) ON DELETE SET NULL,
  service_name VARCHAR(80) NOT NULL,
  unit VARCHAR(30) NOT NULL,
  quantity NUMERIC(10, 2) NOT NULL CHECK (quantity >= 0),
  unit_price INTEGER NOT NULL CHECK (unit_price >= 0),
  amount INTEGER NOT NULL CHECK (amount >= 0)
);

CREATE INDEX IF NOT EXISTS idx_contracts_tenant ON contracts(tenant_id);
CREATE INDEX IF NOT EXISTS idx_invoices_period ON invoices(billing_year, billing_month);
CREATE INDEX IF NOT EXISTS idx_invoices_status ON invoices(status);
