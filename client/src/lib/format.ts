export function formatVnd(value: number | string | undefined | null): string {
  const n = Number(value ?? 0);
  return `${n.toLocaleString('vi-VN')}đ`;
}

export function formatShortVnd(value: number): string {
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1).replace('.', ',')}tr`;
  }
  return formatVnd(value);
}

export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString('vi-VN');
}

export const roomStatusLabel: Record<string, string> = {
  TRONG: 'Trống',
  DANG_THUE: 'Đang thuê',
  SAP_TRA: 'Sắp trả',
  BAO_TRI: 'Bảo trì',
};

export const contractStatusLabel: Record<string, string> = {
  HIEU_LUC: 'Hiệu lực',
  SAP_HET_HAN: 'Sắp hết hạn',
  DA_THANH_LY: 'Đã thanh lý',
};

export const invoiceStatusLabel: Record<string, string> = {
  CHUA_THANH_TOAN: 'Chưa thanh toán',
  DA_THANH_TOAN: 'Đã thanh toán',
};
