import { useEffect, useState } from 'react';
import {
  DataTable,
  Icon,
  ModalShell,
  PageHeader,
  Panel,
  Stat,
} from '../components/ui';
import { apiFetch, downloadInvoicePdf } from '../lib/api';
import {
  contractStatusLabel,
  formatDate,
  formatVnd,
  invoiceStatusLabel,
} from '../lib/format';
import type { AuthUser, Invoice } from '../types';

interface TenantDashboardData {
  contract: {
    id: number;
    contract_code: string;
    room_code: string;
    area_m2: string;
    start_date: string;
    end_date: string;
    monthly_rent: number;
    deposit_amount: number;
    status: string;
    roommates: Array<{
      id: number;
      full_name: string;
      cccd: string;
      phone: string;
      relationship: string;
    }>;
  } | null;
  invoices: Invoice[];
  meters: Array<{
    id: number;
    room_code: string;
    billing_month: number;
    billing_year: number;
    electric_old: number;
    electric_new: number;
    water_old: number;
    water_new: number;
  }>;
}

type TenantTab = 'Phòng & Hợp đồng' | 'Chỉ số điện nước' | 'Hóa đơn của tôi';

export function TenantPortal({
  user,
  onLogout,
  toast,
}: {
  user: AuthUser;
  onLogout: () => void;
  toast: (msg: string) => void;
}) {
  const [active, setActive] = useState<TenantTab>('Phòng & Hợp đồng');
  const [menuOpen, setMenuOpen] = useState(false);
  const [data, setData] = useState<TenantDashboardData | null>(null);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);

  useEffect(() => {
    void apiFetch<TenantDashboardData>('/portal/dashboard')
      .then(setData)
      .catch((err) => toast(err instanceof Error ? err.message : 'Lỗi tải dữ liệu'));
  }, [toast]);

  const openInvoiceDetail = async (inv: Invoice) => {
    try {
      const detail = await apiFetch<Invoice>(`/invoices/${inv.id}`);
      setSelectedInvoice(detail);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Không thể xem hóa đơn');
    }
  };

  const handleDownloadPdf = async (inv: Invoice) => {
    try {
      await downloadInvoicePdf(inv.id, inv.invoice_code);
      toast(`Đã tải phiếu thu ${inv.invoice_code}.pdf`);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Không thể tải PDF');
    }
  };

  const navItems: Array<[TenantTab, string]> = [
    ['Phòng & Hợp đồng', 'file'],
    ['Chỉ số điện nước', 'bolt'],
    ['Hóa đơn của tôi', 'receipt'],
  ];

  const unpaidCount =
    data?.invoices.filter((i) => i.status === 'CHUA_THANH_TOAN').length ?? 0;

  return (
    <div className="app-shell">
      <aside className={`sidebar ${menuOpen ? 'open' : ''}`}>
        <div className="brand">
          NHÀTRỌ<span>.</span>
        </div>
        <button
          className="close-menu"
          onClick={() => setMenuOpen(false)}
          aria-label="Đóng menu"
        >
          <Icon name="close" />
        </button>
        <nav>
          {navItems.map(([label, icon]) => (
            <button
              key={label}
              className={active === label ? 'nav-item active' : 'nav-item'}
              onClick={() => {
                setActive(label);
                setMenuOpen(false);
              }}
            >
              <Icon name={icon} />
              <span>{label}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="account">
            <span className="avatar">{user.fullName.slice(0, 2).toUpperCase()}</span>
            <div>
              <strong>{user.fullName}</strong>
              <small>Người thuê trọ</small>
            </div>
          </div>
          <button className="logout" onClick={onLogout}>
            <Icon name="logout" size={18} />
            Đăng xuất
          </button>
        </div>
      </aside>

      {menuOpen && (
        <button
          className="overlay"
          onClick={() => setMenuOpen(false)}
          aria-label="Đóng menu"
        />
      )}

      <main className="main">
        <header className="topbar">
          <button
            className="menu-button"
            onClick={() => setMenuOpen(true)}
            aria-label="Mở menu"
          >
            <Icon name="menu" />
          </button>
          <div>
            <span>Cổng thông tin người thuê</span>
            <strong>{active}</strong>
          </div>
          <span className="tag">
            {data?.contract ? `Phòng ${data.contract.room_code}` : 'Chưa có hợp đồng'}
          </span>
        </header>

        <div className="content">
          {active === 'Phòng & Hợp đồng' && (
            <>
              <PageHeader
                eyebrow="XIN CHÀO"
                title={`Chào ${user.fullName}.`}
                description="Tra cứu thông tin phòng đang thuê, hợp đồng và danh sách người ở ghép."
              />
              <div className="stats three">
                <Stat
                  label="PHÒNG ĐANG THUÊ"
                  value={data?.contract?.room_code ?? '—'}
                  note={
                    data?.contract
                      ? `Diện tích ${data.contract.area_m2} m²`
                      : 'Chưa có hợp đồng hiệu lực'
                  }
                />
                <Stat
                  label="GIÁ THUÊ HÀNG THÁNG"
                  value={data?.contract ? formatVnd(data.contract.monthly_rent) : '—'}
                  note={
                    data?.contract
                      ? `Tiền cọc ${formatVnd(data.contract.deposit_amount)}`
                      : '—'
                  }
                  dark
                />
                <Stat
                  label="HÓA ĐƠN CHƯA THANH TOÁN"
                  value={String(unpaidCount)}
                  note={unpaidCount > 0 ? 'Vui lòng thanh toán đúng hạn' : 'Đã hoàn tất'}
                />
              </div>

              {data?.contract && (
                <Panel title={`Hợp đồng ${data.contract.contract_code}`}>
                  <div className="detail-list">
                    <div>
                      <span>Thời hạn hợp đồng</span>
                      <strong>
                        {formatDate(data.contract.start_date)} —{' '}
                        {formatDate(data.contract.end_date)}
                      </strong>
                    </div>
                    <div>
                      <span>Trạng thái</span>
                      <strong>{contractStatusLabel[data.contract.status]}</strong>
                    </div>
                  </div>
                  <div style={{ marginTop: 18 }}>
                    <DataTable
                      columns={['Người ở ghép', 'CCCD', 'Số điện thoại', 'Quan hệ']}
                      items={data.contract.roommates}
                      renderCells={(rm) => [
                        rm.full_name,
                        rm.cccd,
                        rm.phone,
                        rm.relationship,
                      ]}
                      empty="Chưa có người ở ghép nào được đăng ký."
                    />
                  </div>
                </Panel>
              )}
            </>
          )}

          {active === 'Chỉ số điện nước' && (
            <>
              <PageHeader
                eyebrow="TIÊU THỤ HÀNG THÁNG"
                title="Chỉ số điện & nước"
                description="Lịch sử chốt công tơ điện và đồng hồ nước tại phòng của bạn."
              />
              <Panel title="Lịch sử chỉ số">
                <DataTable
                  columns={['Kỳ', 'Phòng', 'Điện cũ → mới', 'Tiêu thụ điện', 'Nước cũ → mới', 'Tiêu thụ nước']}
                  items={data?.meters ?? []}
                  renderCells={(m) => [
                    `${String(m.billing_month).padStart(2, '0')}/${m.billing_year}`,
                    m.room_code,
                    `${m.electric_old} → ${m.electric_new}`,
                    `${m.electric_new - m.electric_old} kWh`,
                    `${m.water_old} → ${m.water_new}`,
                    `${m.water_new - m.water_old} m³`,
                  ]}
                />
              </Panel>
            </>
          )}

          {active === 'Hóa đơn của tôi' && (
            <>
              <PageHeader
                eyebrow="THANH TOÁN"
                title="Hóa đơn của tôi"
                description="Xem chi tiết hóa đơn hàng tháng và tải phiếu thu PDF."
              />
              <Panel title="Danh sách hóa đơn">
                <DataTable
                  columns={['Mã hóa đơn', 'Kỳ', 'Tiền phòng', 'Dịch vụ', 'Tổng cộng', 'Trạng thái']}
                  items={data?.invoices ?? []}
                  renderCells={(inv) => [
                    inv.invoice_code,
                    `${String(inv.billing_month).padStart(2, '0')}/${inv.billing_year}`,
                    formatVnd(inv.room_fee),
                    formatVnd(inv.service_total),
                    formatVnd(inv.total_amount),
                    invoiceStatusLabel[inv.status],
                  ]}
                  actions={(inv) => (
                    <>
                      <button title="Xem chi tiết" onClick={() => void openInvoiceDetail(inv)}>
                        <Icon name="eye" size={17} />
                      </button>
                      <button title="Tải PDF" onClick={() => void handleDownloadPdf(inv)}>
                        <Icon name="print" size={17} />
                      </button>
                    </>
                  )}
                />
              </Panel>
            </>
          )}
        </div>
      </main>

      {selectedInvoice && (
        <ModalShell
          title={`Phiếu thu ${selectedInvoice.invoice_code}`}
          close={() => setSelectedInvoice(null)}
        >
          <div className="receipt-head">
            <div>
              <span>PHÒNG</span>
              <strong>{selectedInvoice.room_code}</strong>
            </div>
            <div>
              <span>KỲ THANH TOÁN</span>
              <strong>
                {String(selectedInvoice.billing_month).padStart(2, '0')}/
                {selectedInvoice.billing_year}
              </strong>
            </div>
          </div>
          <div className="receipt-lines">
            <div>
              <span>Tiền thuê phòng</span>
              <strong>{formatVnd(selectedInvoice.room_fee)}</strong>
            </div>
            {selectedInvoice.items?.map((item) => (
              <div key={item.id}>
                <span>
                  {item.service_name} ({Number(item.quantity)} {item.unit} ×{' '}
                  {formatVnd(item.unit_price)})
                </span>
                <strong>{formatVnd(item.amount)}</strong>
              </div>
            ))}
            <div className="receipt-total">
              <span>Tổng cộng</span>
              <strong>{formatVnd(selectedInvoice.total_amount)}</strong>
            </div>
          </div>
          <div className="receipt-status">
            <span>Trạng thái</span>
            <span className="tag">{invoiceStatusLabel[selectedInvoice.status]}</span>
          </div>
          <div className="modal-actions">
            <button onClick={() => setSelectedInvoice(null)}>Đóng</button>
            <button
              className="primary-button"
              onClick={() => void handleDownloadPdf(selectedInvoice)}
            >
              <Icon name="print" size={16} /> Tải PDF
            </button>
          </div>
        </ModalShell>
      )}
    </div>
  );
}
