import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  DataTable,
  Icon,
  PageHeader,
  Panel,
  Search,
  Stat,
} from '../components/ui';
import { apiFetch, downloadInvoicePdf } from '../lib/api';
import {
  contractStatusLabel,
  formatDate,
  formatShortVnd,
  formatVnd,
  invoiceStatusLabel,
  roomStatusLabel,
} from '../lib/format';
import type {
  AuthUser,
  Contract,
  Invoice,
  MeterRow,
  Occupant,
  PrimaryTenant,
  ReportOverview,
  Room,
  ServiceItem,
} from '../types';
import {
  ContractModal,
  InvoiceDetailModal,
  InvoiceModal,
  LiquidateModal,
  MeterModal,
  PayInvoiceModal,
  RenewModal,
  RoomDetailModal,
  RoomModal,
  RoommateModal,
  TenantModal,
} from './LandlordModals';

const navItems = [
  ['Tổng quan', 'grid'],
  ['Phòng trọ', 'door'],
  ['Khách thuê', 'users'],
  ['Hợp đồng', 'file'],
  ['Điện & nước', 'bolt'],
  ['Hóa đơn', 'receipt'],
  ['Báo cáo', 'chart'],
] as const;

type NavLabel = (typeof navItems)[number][0];

type ModalState =
  | { kind: 'room'; room?: Room }
  | { kind: 'roomView'; room: Room }
  | { kind: 'tenant'; initial?: Occupant }
  | { kind: 'roommate'; initial?: Occupant }
  | { kind: 'contract' }
  | { kind: 'renew'; contract: Contract }
  | { kind: 'liquidate'; contract: Contract }
  | { kind: 'meter'; row?: MeterRow }
  | { kind: 'invoice' }
  | { kind: 'invoiceView'; invoice: Invoice }
  | { kind: 'pay'; invoice: Invoice }
  | null;

export function LandlordDashboard({
  user,
  onLogout,
  toast,
}: {
  user: AuthUser;
  onLogout: () => void;
  toast: (msg: string) => void;
}) {
  const [active, setActive] = useState<NavLabel>('Tổng quan');
  const [menuOpen, setMenuOpen] = useState(false);
  const [modal, setModal] = useState<ModalState>(null);

  const [rooms, setRooms] = useState<Room[]>([]);
  const [occupants, setOccupants] = useState<Occupant[]>([]);
  const [primaryTenants, setPrimaryTenants] = useState<PrimaryTenant[]>([]);
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [meters, setMeters] = useState<MeterRow[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [overview, setOverview] = useState<ReportOverview | null>(null);
  const [revenueMonths, setRevenueMonths] = useState<
    Array<{ billing_month: number; collected: number; unpaid: number }>
  >([]);

  const now = new Date();
  const [meterPeriod, setMeterPeriod] = useState(
    `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  );

  const [roomFilter, setRoomFilter] = useState('Tất cả');
  const [roomQuery, setRoomQuery] = useState('');
  const [tenantQuery, setTenantQuery] = useState('');

  const [mYear, mMonth] = meterPeriod.split('-').map(Number);

  const refreshAll = useCallback(async () => {
    try {
      const [
        roomsData,
        occData,
        primData,
        contractsData,
        servicesData,
        metersRes,
        invoicesData,
        overviewData,
        revenueData,
      ] = await Promise.all([
        apiFetch<Room[]>('/rooms'),
        apiFetch<Occupant[]>('/tenants'),
        apiFetch<PrimaryTenant[]>('/tenants/primary'),
        apiFetch<Contract[]>('/contracts'),
        apiFetch<ServiceItem[]>('/meters/services'),
        apiFetch<{ month: number; year: number; items: MeterRow[] }>(
          `/meters?month=${mMonth}&year=${mYear}`
        ),
        apiFetch<Invoice[]>('/invoices'),
        apiFetch<ReportOverview>('/reports/overview'),
        apiFetch<{ year: number; months: Array<{ billing_month: number; collected: number; unpaid: number }> }>(
          `/reports/revenue?year=${mYear}`
        ),
      ]);
      setRooms(roomsData);
      setOccupants(occData);
      setPrimaryTenants(primData);
      setContracts(contractsData);
      setServices(servicesData);
      setMeters(metersRes.items);
      setInvoices(invoicesData);
      setOverview(overviewData);
      setRevenueMonths(revenueData.months);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Không thể tải dữ liệu');
    }
  }, [mMonth, mYear, toast]);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  const changePage = (label: NavLabel) => {
    setActive(label);
    setMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const filteredRooms = useMemo(
    () =>
      rooms.filter((r) => {
        const label = roomStatusLabel[r.status] ?? r.status;
        const matchStatus = roomFilter === 'Tất cả' || label === roomFilter;
        const q = roomQuery.toLowerCase();
        const matchQuery =
          !q ||
          r.room_code.toLowerCase().includes(q) ||
          (r.tenant_name ?? '').toLowerCase().includes(q);
        return matchStatus && matchQuery;
      }),
    [rooms, roomFilter, roomQuery]
  );

  const filteredOccupants = useMemo(() => {
    const q = tenantQuery.toLowerCase();
    return occupants.filter(
      (o) =>
        !q ||
        o.full_name.toLowerCase().includes(q) ||
        o.cccd.includes(q) ||
        o.phone.includes(q) ||
        (o.room_code ?? '').toLowerCase().includes(q)
    );
  }, [occupants, tenantQuery]);

  const openInvoiceDetail = async (inv: Invoice) => {
    try {
      const detail = await apiFetch<Invoice>(`/invoices/${inv.id}`);
      setModal({ kind: 'invoiceView', invoice: detail });
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Không thể tải chi tiết hóa đơn');
    }
  };

  const handleDeleteRoom = async (room: Room) => {
    if (!window.confirm(`Bạn có chắc muốn xóa phòng ${room.room_code}?`)) return;
    try {
      await apiFetch(`/rooms/${room.id}`, { method: 'DELETE' });
      toast(`Đã xóa phòng ${room.room_code}`);
      void refreshAll();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Không thể xóa phòng');
    }
  };

  const handleDeleteOccupant = async (o: Occupant) => {
    if (!window.confirm(`Bạn có chắc muốn xóa ${o.full_name}?`)) return;
    try {
      const endpoint =
        o.kind === 'ROOMMATE'
          ? `/tenants/roommates/${o.record_id}`
          : `/tenants/${o.record_id}`;
      await apiFetch(endpoint, { method: 'DELETE' });
      toast(`Đã xóa ${o.full_name}`);
      void refreshAll();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Không thể xóa');
    }
  };

  const totalRooms = overview?.rooms.total_rooms ?? rooms.length;
  const occupiedRooms = overview?.rooms.occupied_rooms ?? 0;
  const occupancyPct = totalRooms > 0 ? Math.round((occupiedRooms / totalRooms) * 100) : 0;
  const collectedTotal = overview?.finance.collected_total ?? 0;
  const unpaidTotal = overview?.finance.unpaid_total ?? 0;
  const unpaidCount = overview?.finance.unpaid_count ?? 0;

  const electricSvc = services.find((s) => s.code === 'ELECTRIC');
  const waterSvc = services.find((s) => s.code === 'WATER');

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
              onClick={() => changePage(label)}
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
              <small>Chủ nhà trọ</small>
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
            <span>Hệ thống quản lý</span>
            <strong>{active}</strong>
          </div>
          <button className="top-action" onClick={() => setModal({ kind: 'room' })}>
            <Icon name="plus" size={17} /> Thêm phòng
          </button>
        </header>

        {active === 'Tổng quan' && (
          <div className="content">
            <PageHeader
              eyebrow="TỔNG QUAN HỆ THỐNG"
              title={`Chào ${user.fullName}.`}
              description="Theo dõi tình trạng phòng, hợp đồng, chỉ số và công nợ theo thời gian thực."
            />
            <div className="stats four">
              <Stat
                label="TỔNG SỐ PHÒNG"
                value={String(totalRooms)}
                note={`${occupiedRooms} phòng đang thuê`}
              />
              <Stat
                label="TỶ LỆ LẤP ĐẦY"
                value={`${occupancyPct}%`}
                note={`${overview?.rooms.empty_rooms ?? 0} phòng trống`}
                dark
              />
              <Stat
                label="ĐÃ THU"
                value={formatShortVnd(collectedTotal)}
                note="Tổng tiền đã thanh toán"
              />
              <Stat
                label="CÔNG NỢ"
                value={formatShortVnd(unpaidTotal)}
                note={`${unpaidCount} hóa đơn chưa thu`}
              />
            </div>

            <div className="overview-grid">
              <Panel title="Tình trạng phòng">
                <div className="room-preview">
                  {rooms.slice(0, 6).map((r) => (
                    <button key={r.id} onClick={() => changePage('Phòng trọ')}>
                      <strong>{r.room_code}</strong>
                      <span>{r.tenant_name ?? '—'}</span>
                      <small>{formatVnd(r.base_price)}</small>
                      <i className="tag">{roomStatusLabel[r.status]}</i>
                    </button>
                  ))}
                </div>
              </Panel>

              <section className="tasks">
                <div className="panel-title">
                  <div>
                    <p className="eyebrow">CẦN XỬ LÝ</p>
                    <h2>Hôm nay</h2>
                  </div>
                  <b>{String(unpaidCount + (overview?.expiringContracts.length ?? 0)).padStart(2, '0')}</b>
                </div>
                {[
                  [
                    'Điện & nước',
                    `${meters.filter((m) => m.electric_new === null).length} phòng chưa ghi chỉ số kỳ ${String(mMonth).padStart(2, '0')}/${mYear}`,
                  ],
                  [
                    'Hợp đồng',
                    `${overview?.expiringContracts.length ?? 0} hợp đồng sắp hết hạn`,
                  ],
                  ['Hóa đơn', `${unpaidCount} hóa đơn chưa thanh toán`],
                ].map(([a, b]) => (
                  <button key={a} onClick={() => changePage(a as NavLabel)}>
                    <div>
                      <strong>{a}</strong>
                      <small>{b}</small>
                    </div>
                    <Icon name="arrow" size={17} />
                  </button>
                ))}
              </section>
            </div>
          </div>
        )}

        {active === 'Phòng trọ' && (
          <div className="content">
            <PageHeader
              eyebrow="QUẢN LÝ TÀI SẢN"
              title="Phòng trọ"
              description="Theo dõi trạng thái, giá thuê và sức chứa của toàn bộ khu trọ."
              action="Thêm phòng"
              onAction={() => setModal({ kind: 'room' })}
            />
            <div className="stats three">
              <Stat label="TỔNG PHÒNG" value={String(totalRooms)} note="Toàn bộ khu trọ" />
              <Stat
                label="ĐANG THUÊ"
                value={String(occupiedRooms)}
                note={`${occupancyPct}% công suất`}
                dark
              />
              <Stat
                label="CÒN TRỐNG"
                value={String(overview?.rooms.empty_rooms ?? 0)}
                note="Sẵn sàng cho thuê"
              />
            </div>
            <Panel
              title="Danh sách phòng"
              toolbar={
                <div className="toolbar">
                  <div className="filters">
                    {['Tất cả', 'Trống', 'Đang thuê', 'Sắp trả', 'Bảo trì'].map((f) => (
                      <button
                        key={f}
                        className={roomFilter === f ? 'selected' : ''}
                        onClick={() => setRoomFilter(f)}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                  <Search value={roomQuery} onChange={setRoomQuery} />
                </div>
              }
            >
              <DataTable
                columns={['Phòng', 'Khách thuê', 'Giá thuê', 'Số người', 'Trạng thái']}
                items={filteredRooms}
                renderCells={(r) => [
                  r.room_code,
                  r.tenant_name ?? '—',
                  formatVnd(r.base_price),
                  `${r.current_occupants} / ${r.max_occupants}`,
                  roomStatusLabel[r.status] ?? r.status,
                ]}
                actions={(r) => (
                  <>
                    <button title="Xem nhanh" onClick={() => setModal({ kind: 'roomView', room: r })}>
                      <Icon name="eye" size={17} />
                    </button>
                    <button title="Sửa phòng" onClick={() => setModal({ kind: 'room', room: r })}>
                      <Icon name="edit" size={17} />
                    </button>
                    <button
                      className="text-danger"
                      title="Xóa phòng"
                      onClick={() => void handleDeleteRoom(r)}
                    >
                      Xóa
                    </button>
                  </>
                )}
              />
            </Panel>
          </div>
        )}

        {active === 'Khách thuê' && (
          <div className="content">
            <PageHeader
              eyebrow="NHÂN KHẨU & TẠM TRÚ"
              title="Khách thuê"
              description="Quản lý khách thuê chính, người ở ghép và thông tin liên hệ."
              action="Thêm khách thuê"
              onAction={() => setModal({ kind: 'tenant' })}
            />
            <div className="stats three">
              <Stat label="TỔNG CƯ DÂN" value={String(occupants.length)} note="Toàn khu trọ" />
              <Stat
                label="KHÁCH THUÊ CHÍNH"
                value={String(occupants.filter((o) => o.kind === 'TENANT').length)}
                note="Đứng tên hợp đồng"
                dark
              />
              <Stat
                label="NGƯỜI Ở GHÉP"
                value={String(occupants.filter((o) => o.kind === 'ROOMMATE').length)}
                note="Đã khai báo tạm trú"
              />
            </div>
            <Panel
              title="Danh sách cư dân"
              toolbar={
                <div className="toolbar">
                  <button className="primary-button" onClick={() => setModal({ kind: 'roommate' })}>
                    <Icon name="plus" size={16} /> Thêm người ở ghép
                  </button>
                  <Search
                    value={tenantQuery}
                    onChange={setTenantQuery}
                    placeholder="Tên, CCCD, SĐT, phòng..."
                  />
                </div>
              }
            >
              <DataTable
                columns={['Họ tên', 'Vai trò', 'CCCD', 'Số điện thoại', 'Quê quán', 'Phòng']}
                items={filteredOccupants}
                renderCells={(o) => [
                  o.full_name,
                  o.role_label,
                  o.cccd,
                  o.phone,
                  o.hometown || '—',
                  o.room_code ?? 'Chưa thuê',
                ]}
                actions={(o) => (
                  <>
                    <button
                      title="Sửa thông tin"
                      onClick={() =>
                        setModal(
                          o.kind === 'ROOMMATE'
                            ? { kind: 'roommate', initial: o }
                            : { kind: 'tenant', initial: o }
                        )
                      }
                    >
                      <Icon name="edit" size={17} />
                    </button>
                    <button
                      className="text-danger"
                      title="Xóa"
                      onClick={() => void handleDeleteOccupant(o)}
                    >
                      Xóa
                    </button>
                  </>
                )}
              />
            </Panel>
          </div>
        )}

        {active === 'Hợp đồng' && (
          <div className="content">
            <PageHeader
              eyebrow="HỒ SƠ THUÊ"
              title="Hợp đồng"
              description="Kiểm soát thời hạn, tiền cọc và thanh lý hợp đồng."
              action="Lập hợp đồng"
              onAction={() => setModal({ kind: 'contract' })}
            />
            <div className="stats three">
              <Stat
                label="ĐANG HIỆU LỰC"
                value={String(contracts.filter((c) => c.status !== 'DA_THANH_LY').length)}
                note="Hợp đồng đang hoạt động"
              />
              <Stat
                label="SẮP HẾT HẠN"
                value={String(overview?.expiringContracts.length ?? 0)}
                note="Trong 45 ngày tới"
                dark
              />
              <Stat
                label="TỔNG TIỀN CỌC"
                value={formatShortVnd(
                  contracts
                    .filter((c) => c.status !== 'DA_THANH_LY')
                    .reduce((acc, c) => acc + c.deposit_amount, 0)
                )}
                note="Đang lưu giữ"
              />
            </div>
            <Panel title="Danh sách hợp đồng">
              <DataTable
                columns={['Mã HĐ', 'Phòng', 'Khách thuê', 'Thời hạn', 'Tiền cọc', 'Trạng thái']}
                items={contracts}
                renderCells={(c) => [
                  c.contract_code,
                  c.room_code,
                  c.tenant_name,
                  `${formatDate(c.start_date)} — ${formatDate(c.end_date)}`,
                  formatVnd(c.deposit_amount),
                  contractStatusLabel[c.status] ?? c.status,
                ]}
                actions={(c) =>
                  c.status !== 'DA_THANH_LY' ? (
                    <>
                      <button onClick={() => setModal({ kind: 'renew', contract: c })}>
                        Gia hạn
                      </button>
                      <button
                        className="text-danger"
                        onClick={() => setModal({ kind: 'liquidate', contract: c })}
                      >
                        Thanh lý
                      </button>
                    </>
                  ) : (
                    <span>Đã tất toán</span>
                  )
                }
              />
            </Panel>
          </div>
        )}

        {active === 'Điện & nước' && (
          <div className="content">
            <PageHeader
              eyebrow={`CHỈ SỐ DỊCH VỤ · KỲ ${String(mMonth).padStart(2, '0')}/${mYear}`}
              title="Điện & nước"
              description="Chỉ số mới phải lớn hơn hoặc bằng chỉ số cũ. Chi phí tự động tính theo đơn giá."
              action="Ghi chỉ số"
              onAction={() => setModal({ kind: 'meter' })}
            />
            <div className="rate-note">
              <span>ĐƠN GIÁ HIỆN TẠI</span>
              <strong>Điện {formatVnd(electricSvc?.unit_price ?? 3500)}/kWh</strong>
              <strong>Nước {formatVnd(waterSvc?.unit_price ?? 18000)}/m³</strong>
              <input
                type="month"
                value={meterPeriod}
                onChange={(e) => setMeterPeriod(e.target.value)}
                style={{ marginLeft: 'auto', padding: '6px 10px', borderRadius: 8 }}
              />
            </div>
            <Panel title={`Chỉ số tháng ${String(mMonth).padStart(2, '0')}/${mYear}`}>
              <DataTable
                columns={['Phòng', 'Điện cũ', 'Điện mới', 'Tiêu thụ', 'Nước cũ → mới', 'Thành tiền']}
                items={meters}
                renderCells={(m) => {
                  const hasNew = m.electric_new !== null && m.water_new !== null;
                  const elecUsed = hasNew ? m.electric_new! - m.electric_old : 0;
                  const waterUsed = hasNew ? m.water_new! - m.water_old : 0;
                  const total =
                    elecUsed * (electricSvc?.unit_price ?? 3500) +
                    waterUsed * (waterSvc?.unit_price ?? 18000);
                  return [
                    m.room_code,
                    String(m.electric_old),
                    hasNew ? String(m.electric_new) : '—',
                    hasNew ? `${elecUsed} kWh` : '—',
                    `${m.water_old} → ${hasNew ? m.water_new : '—'}`,
                    hasNew ? formatVnd(total) : 'Chưa ghi',
                  ];
                }}
                actions={(m) => (
                  <button onClick={() => setModal({ kind: 'meter', row: m })}>
                    <Icon name="edit" size={17} />
                  </button>
                )}
              />
            </Panel>
          </div>
        )}

        {active === 'Hóa đơn' && (
          <div className="content">
            <PageHeader
              eyebrow="THU CHI HÀNG THÁNG"
              title="Hóa đơn"
              description="Tổng hợp tiền phòng, dịch vụ, xuất PDF và xác nhận thanh toán."
              action="Lập hóa đơn"
              onAction={() => setModal({ kind: 'invoice' })}
            />
            <div className="stats three">
              <Stat
                label="ĐÃ THU"
                value={formatShortVnd(collectedTotal)}
                note={`${invoices.filter((i) => i.status === 'DA_THANH_TOAN').length} hóa đơn`}
              />
              <Stat
                label="CHƯA THU"
                value={formatShortVnd(unpaidTotal)}
                note={`${unpaidCount} hóa đơn`}
                dark
              />
              <Stat label="TỔNG HÓA ĐƠN" value={String(invoices.length)} note="Toàn hệ thống" />
            </div>
            <Panel title="Danh sách hóa đơn">
              <DataTable
                columns={['Mã HĐ', 'Phòng', 'Kỳ', 'Tiền phòng', 'Dịch vụ', 'Tổng tiền', 'Trạng thái']}
                items={invoices}
                renderCells={(i) => [
                  i.invoice_code,
                  i.room_code,
                  `${String(i.billing_month).padStart(2, '0')}/${i.billing_year}`,
                  formatVnd(i.room_fee),
                  formatVnd(i.service_total),
                  formatVnd(i.total_amount),
                  invoiceStatusLabel[i.status] ?? i.status,
                ]}
                actions={(i) => (
                  <>
                    <button title="Xem & tải PDF" onClick={() => void openInvoiceDetail(i)}>
                      <Icon name="eye" size={17} />
                    </button>
                    <button
                      title="Tải PDF nhanh"
                      onClick={() => void downloadInvoicePdf(i.id, i.invoice_code)}
                    >
                      <Icon name="print" size={17} />
                    </button>
                    {i.status === 'CHUA_THANH_TOAN' && (
                      <button onClick={() => setModal({ kind: 'pay', invoice: i })}>
                        Xác nhận thu
                      </button>
                    )}
                  </>
                )}
              />
            </Panel>
          </div>
        )}

        {active === 'Báo cáo' && (
          <div className="content">
            <PageHeader
              eyebrow="SỐ LIỆU VẬN HÀNH"
              title="Báo cáo"
              description="Tổng hợp doanh thu, công nợ và hiệu suất khai thác khu trọ."
            />
            <div className="stats three">
              <Stat
                label="TỔNG ĐÃ THU"
                value={formatShortVnd(collectedTotal)}
                note={`Năm ${mYear}`}
              />
              <Stat
                label="TỶ LỆ LẤP ĐẦY"
                value={`${occupancyPct}%`}
                note={`${occupiedRooms} / ${totalRooms} phòng`}
                dark
              />
              <Stat
                label="CÔNG NỢ TỒN"
                value={formatShortVnd(unpaidTotal)}
                note={`${unpaidCount} hóa đơn chưa thu`}
              />
            </div>

            <div className="report-grid">
              <section className="chart-card">
                <div>
                  <p className="eyebrow">NĂM {mYear}</p>
                  <h2>Doanh thu theo tháng</h2>
                </div>
                <div className="bars">
                  {revenueMonths.length === 0 ? (
                    <span style={{ color: '#6b7280' }}>Chưa có dữ liệu hóa đơn năm {mYear}</span>
                  ) : (
                    revenueMonths.map((rm) => {
                      const maxVal = Math.max(
                        ...revenueMonths.map((x) => x.collected + x.unpaid),
                        1
                      );
                      const pct = Math.max(
                        12,
                        Math.round(((rm.collected + rm.unpaid) / maxVal) * 100)
                      );
                      return (
                        <div key={rm.billing_month}>
                          <i style={{ height: `${pct}%` }} />
                          <span>T{rm.billing_month}</span>
                        </div>
                      );
                    })
                  )}
                </div>
              </section>

              <section className="chart-card">
                <div>
                  <p className="eyebrow">TÌNH TRẠNG PHÒNG</p>
                  <h2>Tỷ lệ lấp đầy</h2>
                </div>
                <div className="donut">
                  <strong>{occupancyPct}%</strong>
                  <span>
                    {occupiedRooms} / {totalRooms} phòng
                  </span>
                </div>
                <div className="legend">
                  <span>{occupiedRooms} đang thuê</span>
                  <span>
                    {(overview?.rooms.empty_rooms ?? 0) +
                      (overview?.rooms.maintenance_rooms ?? 0)}{' '}
                    trống / bảo trì
                  </span>
                </div>
              </section>
            </div>

            <Panel title="Đối soát theo tháng">
              <DataTable
                columns={['Tháng', 'Tổng phát sinh', 'Đã thu', 'Công nợ']}
                items={revenueMonths}
                renderCells={(rm) => [
                  `${String(rm.billing_month).padStart(2, '0')}/${mYear}`,
                  formatVnd(rm.collected + rm.unpaid),
                  formatVnd(rm.collected),
                  formatVnd(rm.unpaid),
                ]}
              />
            </Panel>
          </div>
        )}
      </main>

      {modal?.kind === 'room' && (
        <RoomModal
          initial={modal.room}
          tenants={primaryTenants}
          close={() => setModal(null)}
          onSaved={() => {
            setModal(null);
            void refreshAll();
          }}
          toast={toast}
        />
      )}
      {modal?.kind === 'roomView' && (
        <RoomDetailModal
          room={modal.room}
          close={() => setModal(null)}
          onEdit={() => setModal({ kind: 'room', room: modal.room })}
        />
      )}
      {modal?.kind === 'tenant' && (
        <TenantModal
          initial={modal.initial}
          rooms={rooms}
          close={() => setModal(null)}
          onSaved={() => {
            setModal(null);
            void refreshAll();
          }}
          toast={toast}
        />
      )}
      {modal?.kind === 'roommate' && (
        <RoommateModal
          initial={modal.initial}
          contracts={contracts}
          close={() => setModal(null)}
          onSaved={() => {
            setModal(null);
            void refreshAll();
          }}
          toast={toast}
        />
      )}
      {modal?.kind === 'contract' && (
        <ContractModal
          rooms={rooms}
          tenants={primaryTenants}
          close={() => setModal(null)}
          onSaved={() => {
            setModal(null);
            void refreshAll();
          }}
          toast={toast}
        />
      )}
      {modal?.kind === 'renew' && (
        <RenewModal
          contract={modal.contract}
          close={() => setModal(null)}
          onSaved={() => {
            setModal(null);
            void refreshAll();
          }}
          toast={toast}
        />
      )}
      {modal?.kind === 'liquidate' && (
        <LiquidateModal
          contract={modal.contract}
          close={() => setModal(null)}
          onSaved={() => {
            setModal(null);
            void refreshAll();
          }}
          toast={toast}
        />
      )}
      {modal?.kind === 'meter' && (
        <MeterModal
          meters={meters}
          month={mMonth}
          year={mYear}
          initialRow={modal.row}
          close={() => setModal(null)}
          onSaved={() => {
            setModal(null);
            void refreshAll();
          }}
          toast={toast}
        />
      )}
      {modal?.kind === 'invoice' && (
        <InvoiceModal
          contracts={contracts}
          close={() => setModal(null)}
          onSaved={() => {
            setModal(null);
            void refreshAll();
          }}
          toast={toast}
        />
      )}
      {modal?.kind === 'invoiceView' && (
        <InvoiceDetailModal
          invoice={modal.invoice}
          close={() => setModal(null)}
          toast={toast}
        />
      )}
      {modal?.kind === 'pay' && (
        <PayInvoiceModal
          invoice={modal.invoice}
          close={() => setModal(null)}
          onSaved={() => {
            setModal(null);
            void refreshAll();
          }}
          toast={toast}
        />
      )}
    </div>
  );
}
