import { useMemo, useState, type FormEvent, type ReactNode } from 'react';

const navItems = [
  ['Tổng quan', 'grid'], ['Phòng trọ', 'door'], ['Khách thuê', 'users'],
  ['Hợp đồng', 'file'], ['Điện & nước', 'bolt'], ['Hóa đơn', 'receipt'], ['Báo cáo', 'chart'],
] as const;
type NavLabel = (typeof navItems)[number][0];
type ModalKind = 'room' | 'roomView' | 'roomEdit' | 'tenant' | 'tenantView' | 'meter' | 'contract' | 'renew' | 'invoice' | 'invoiceView' | 'confirm';

const icons: Record<string, ReactNode> = {
  grid: <><rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" /><rect x="3" y="14" width="7" height="7" /><rect x="14" y="14" width="7" height="7" /></>,
  door: <><path d="M5 21V4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17M3 21h18M15 12h.01" /></>,
  users: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></>,
  file: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h6" /></>,
  bolt: <path d="m13 2-9 12h8l-1 8 9-12h-8z" />,
  receipt: <><path d="M6 2h12v20l-3-2-3 2-3-2-3 2V2zM9 7h6M9 11h6M9 15h3" /></>,
  chart: <><path d="M3 3v18h18M7 16l4-5 3 3 5-7" /></>,
  search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
  plus: <path d="M12 5v14M5 12h14" />, menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  close: <path d="m6 6 12 12M18 6 6 18" />, arrow: <path d="m9 18 6-6-6-6" />,
  eye: <><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z" /><circle cx="12" cy="12" r="2.5" /></>,
  edit: <><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4z" /></>,
  print: <><path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v8H6z" /></>,
  logout: <><path d="M10 17l5-5-5-5M15 12H3M21 19V5a2 2 0 0 0-2-2h-6" /></>,
};

function Icon({ name, size = 20 }: { name: string; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icons[name]}</svg>;
}

const rooms = [
  ['P.101', 'Nguyễn Minh Anh', '3.200.000đ', '2 / 2', 'Đang thuê'],
  ['P.102', 'Trần Quốc Huy', '2.800.000đ', '1 / 2', 'Sắp trả'],
  ['P.103', '—', '3.000.000đ', '0 / 2', 'Trống'],
  ['P.201', 'Lê Thanh Hà', '3.500.000đ', '2 / 3', 'Đang thuê'],
  ['P.202', '—', '3.200.000đ', '0 / 2', 'Bảo trì'],
];
const tenants = [
  ['Nguyễn Minh Anh', 'Khách thuê chính', '079204001823', '090 512 8831', 'Bình Định', 'P.101'],
  ['Đỗ Hoàng Nam', 'Người ở ghép', '079203008712', '093 345 2011', 'Đồng Nai', 'P.101'],
  ['Trần Quốc Huy', 'Khách thuê chính', '079199005624', '093 816 0942', 'Đà Nẵng', 'P.102'],
  ['Lê Thanh Hà', 'Khách thuê chính', '079201002918', '098 226 4410', 'Bến Tre', 'P.201'],
];
const contracts = [
  ['HD-0261', 'P.101', 'Nguyễn Minh Anh', '12/08/2025 — 12/08/2026', '3.200.000đ', 'Hiệu lực'],
  ['HD-0248', 'P.102', 'Trần Quốc Huy', '01/06/2025 — 23/05/2026', '2.800.000đ', 'Sắp hết hạn'],
  ['HD-0274', 'P.201', 'Lê Thanh Hà', '16/11/2025 — 16/11/2026', '3.500.000đ', 'Hiệu lực'],
];
const invoices = [
  ['HD-0526-01', 'P.101', '05/2026', '3.200.000đ', '818.000đ', '4.018.000đ', 'Đã thanh toán'],
  ['HD-0526-02', 'P.102', '05/2026', '2.800.000đ', '687.000đ', '3.487.000đ', 'Chưa thanh toán'],
  ['HD-0526-08', 'P.201', '05/2026', '3.500.000đ', '765.000đ', '4.265.000đ', 'Chưa thanh toán'],
  ['HD-0526-09', 'P.202', '05/2026', '3.200.000đ', '745.000đ', '3.945.000đ', 'Đã thanh toán'],
];

function Login({ onLogin }: { onLogin: () => void }) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [showPassword, setShowPassword] = useState(false);
  const [values, setValues] = useState({ account: '', password: '' });
  const [register, setRegister] = useState({ name: '', contact: '', password: '', confirm: '', agree: false });
  const [error, setError] = useState('');
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!values.account.trim() || !values.password.trim()) return setError('Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.');
    if (values.account !== 'admin' || values.password !== '123456') return setError('Thông tin đăng nhập chưa đúng. Hãy thử tài khoản demo.');
    onLogin();
  };
  const submitRegister = (event: FormEvent) => {
    event.preventDefault();
    if (!register.name.trim() || !register.contact.trim() || !register.password || !register.confirm) return setError('Vui lòng điền đầy đủ các trường bắt buộc.');
    if (register.password.length < 6) return setError('Mật khẩu cần có ít nhất 6 ký tự.');
    if (register.password !== register.confirm) return setError('Mật khẩu xác nhận chưa trùng khớp.');
    if (!register.agree) return setError('Bạn cần đồng ý với điều khoản sử dụng để tiếp tục.');
    onLogin();
  };
  const changeMode = (next: 'login' | 'register') => { setMode(next); setError(''); setShowPassword(false); };
  return (
    <main className="login-page">
      <section className="login-intro">
        <div className="brand brand-dark">NHÀTRỌ<span>.</span></div>
        <p className="eyebrow">QUẢN LÝ GỌN GÀNG. VẬN HÀNH RÕ RÀNG.</p>
        <h1>Mọi căn phòng,<br />trong một nơi.</h1>
        <p>Theo dõi phòng, người thuê, hợp đồng và doanh thu bằng một giao diện tối giản.</p>
      </section>
      {mode === 'login' ? (
        <form className="login-card" onSubmit={submit} noValidate>
          <div><p className="eyebrow">CHÀO MỪNG TRỞ LẠI</p><h2>Đăng nhập</h2><p>Tiếp tục vào trang quản lý khu trọ.</p></div>
          {error && <div className="form-alert" role="alert">{error}</div>}
          <label>Tên đăng nhập / Email / SĐT<input value={values.account} onChange={(e) => { setValues({ ...values, account: e.target.value }); setError(''); }} placeholder="Nhập tài khoản" autoComplete="username" /></label>
          <label>Mật khẩu<div className="password-input"><input type={showPassword ? 'text' : 'password'} value={values.password} onChange={(e) => { setValues({ ...values, password: e.target.value }); setError(''); }} placeholder="Nhập mật khẩu" autoComplete="current-password" /><button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}><Icon name="eye" size={18} /></button></div></label>
          <label className="check-label"><input type="checkbox" /> <span>Ghi nhớ đăng nhập</span></label>
          <button className="login-button" type="submit">Đăng nhập</button>
          <button className="demo-button" type="button" onClick={onLogin}>Đăng nhập nhanh (Demo)</button>
          <div className="auth-switch"><span>Chưa có tài khoản?</span><button type="button" onClick={() => changeMode('register')}>Đăng ký tài khoản</button></div>
          <small>Tài khoản thử nghiệm: admin / 123456</small>
        </form>
      ) : (
        <form className="login-card register-card" onSubmit={submitRegister} noValidate>
          <div><p className="eyebrow">BẮT ĐẦU QUẢN LÝ</p><h2>Đăng ký</h2><p>Tạo tài khoản chủ nhà trọ mới.</p></div>
          {error && <div className="form-alert" role="alert">{error}</div>}
          <label>Họ và tên *<input value={register.name} onChange={e => { setRegister({ ...register, name: e.target.value }); setError(''); }} placeholder="Nguyễn Văn An" autoComplete="name" /></label>
          <label>Email hoặc số điện thoại *<input value={register.contact} onChange={e => { setRegister({ ...register, contact: e.target.value }); setError(''); }} placeholder="email@example.com" autoComplete="username" /></label>
          <div className="form-grid">
            <label>Mật khẩu *<div className="password-input"><input type={showPassword ? 'text' : 'password'} value={register.password} onChange={e => { setRegister({ ...register, password: e.target.value }); setError(''); }} placeholder="Tối thiểu 6 ký tự" autoComplete="new-password" /><button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}><Icon name="eye" size={18} /></button></div></label>
            <label>Xác nhận mật khẩu *<input type={showPassword ? 'text' : 'password'} value={register.confirm} onChange={e => { setRegister({ ...register, confirm: e.target.value }); setError(''); }} placeholder="Nhập lại mật khẩu" autoComplete="new-password" /></label>
          </div>
          <label className="check-label"><input type="checkbox" checked={register.agree} onChange={e => setRegister({ ...register, agree: e.target.checked })} /><span>Tôi đồng ý với điều khoản sử dụng</span></label>
          <button className="login-button" type="submit">Tạo tài khoản</button>
          <div className="auth-switch"><span>Đã có tài khoản?</span><button type="button" onClick={() => changeMode('login')}>Quay lại đăng nhập</button></div>
        </form>
      )}
    </main>
  );
}

function Stat({ label, value, note, dark = false }: { label: string; value: string; note: string; dark?: boolean }) {
  return <article className={`stat-card ${dark ? 'dark' : ''}`}><span>{label}</span><strong>{value}</strong><small>{note}</small></article>;
}

function PageHeader({ eyebrow, title, description, action, onAction }: { eyebrow: string; title: string; description: string; action?: string; onAction?: () => void }) {
  return <section className="page-header"><div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1><p>{description}</p></div>{action && <button className="primary-button" onClick={onAction}><Icon name="plus" size={18} />{action}</button>}</section>;
}

function DataTable({ columns, rows, actions, empty = 'Không có dữ liệu phù hợp.' }: { columns: string[]; rows: string[][]; actions?: (row: string[]) => ReactNode; empty?: string }) {
  if (!rows.length) return <div className="empty"><strong>Chưa tìm thấy dữ liệu</strong><span>{empty}</span></div>;
  return <div className="table-wrap"><table><thead><tr>{columns.map(c => <th key={c}>{c}</th>)}{actions && <th>Thao tác</th>}</tr></thead><tbody>{rows.map((row, i) => <tr key={`${row[0]}-${i}`}>{row.map((cell, j) => <td key={`${cell}-${j}`}><span className={j === row.length - 1 ? 'tag' : ''}>{cell}</span></td>)}{actions && <td className="row-actions">{actions(row)}</td>}</tr>)}</tbody></table></div>;
}

function Panel({ title, children, toolbar }: { title: string; children: ReactNode; toolbar?: ReactNode }) {
  return <section className="data-panel"><div className="panel-title"><div><p className="eyebrow">DỮ LIỆU GẦN NHẤT</p><h2>{title}</h2></div>{toolbar}</div>{children}</section>;
}

function Search({ value, onChange, placeholder = 'Tìm trong danh sách...' }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return <div className="table-search"><Icon name="search" size={17} /><input value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} /></div>;
}

export default function App() {
  const [loggedIn, setLoggedIn] = useState(false);
  const [active, setActive] = useState<NavLabel>('Tổng quan');
  const [menuOpen, setMenuOpen] = useState(false);
  const [modal, setModal] = useState<ModalKind | null>(null);
  const [selectedRow, setSelectedRow] = useState<string[]>([]);
  const [confirmText, setConfirmText] = useState('');
  const [notice, setNotice] = useState('');
  const toast = (text: string) => { setNotice(text); window.setTimeout(() => setNotice(''), 2800); };
  const confirm = (text: string) => { setConfirmText(text); setModal('confirm'); };
  const openModal = (kind: ModalKind, row: string[] = []) => { setSelectedRow(row); setModal(kind); };

  if (!loggedIn) return <Login onLogin={() => setLoggedIn(true)} />;

  const changePage = (label: NavLabel) => { setActive(label); setMenuOpen(false); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  return <div className="app-shell">
    <aside className={`sidebar ${menuOpen ? 'open' : ''}`}>
      <div className="brand">NHÀTRỌ<span>.</span></div>
      <button className="close-menu" onClick={() => setMenuOpen(false)} aria-label="Đóng menu"><Icon name="close" /></button>
      <nav>{navItems.map(([label, icon]) => <button key={label} className={active === label ? 'nav-item active' : 'nav-item'} onClick={() => changePage(label)}><Icon name={icon} /><span>{label}</span></button>)}</nav>
      <div className="sidebar-bottom">
        <div className="account"><span className="avatar">VT</span><div><strong>Trọng Vĩnh</strong><small>Chủ nhà trọ</small></div></div>
        <button className="logout" onClick={() => { setLoggedIn(false); setMenuOpen(false); }}><Icon name="logout" size={18} />Đăng xuất</button>
      </div>
    </aside>
    {menuOpen && <button className="overlay" onClick={() => setMenuOpen(false)} aria-label="Đóng menu" />}
    <main className="main">
      <header className="topbar"><button className="menu-button" onClick={() => setMenuOpen(true)} aria-label="Mở menu"><Icon name="menu" /></button><div><span>Hệ thống quản lý</span><strong>{active}</strong></div><button className="top-action" onClick={() => setModal('room')}><Icon name="plus" size={17} /> Thêm phòng</button></header>
      {active === 'Tổng quan' && <Overview onNavigate={changePage} />}
      {active === 'Phòng trọ' && <RoomsPage onAdd={() => setModal('room')} onOpen={openModal} />}
      {active === 'Khách thuê' && <TenantsPage onOpen={openModal} />}
      {active === 'Hợp đồng' && <ContractsPage onAdd={() => setModal('contract')} onConfirm={confirm} onOpen={openModal} />}
      {active === 'Điện & nước' && <MetersPage onAdd={() => setModal('meter')} />}
      {active === 'Hóa đơn' && <InvoicesPage onConfirm={confirm} onOpen={openModal} />}
      {active === 'Báo cáo' && <ReportsPage toast={toast} />}
    </main>
    {notice && <div className="toast" role="status">{notice}</div>}
    {modal === 'room' && <RoomModal close={() => setModal(null)} done={() => { setModal(null); toast('Đã lưu thông tin phòng thành công.'); }} />}
    {modal === 'roomView' && <RoomDetailModal row={selectedRow} close={() => setModal(null)} edit={() => setModal('roomEdit')} />}
    {modal === 'roomEdit' && <RoomModal initial={selectedRow} close={() => setModal(null)} done={() => { setModal(null); toast(`Đã cập nhật phòng ${selectedRow[0]}.`); }} />}
    {modal === 'tenant' && <TenantModal close={() => setModal(null)} done={() => { setModal(null); toast('Đã thêm khách thuê vào danh sách.'); }} />}
    {modal === 'tenantView' && <TenantModal initial={selectedRow} close={() => setModal(null)} done={() => { setModal(null); toast(`Đã cập nhật hồ sơ ${selectedRow[0]}.`); }} />}
    {modal === 'meter' && <MeterModal close={() => setModal(null)} done={() => { setModal(null); toast('Đã ghi nhận chỉ số và tính chi phí.'); }} />}
    {modal === 'contract' && <SimpleModal title="Lập hợp đồng mới" close={() => setModal(null)} done={() => { setModal(null); toast('Đã tạo hợp đồng mới.'); }} />}
    {modal === 'renew' && <RenewModal row={selectedRow} close={() => setModal(null)} done={() => { setModal(null); toast(`Đã gia hạn hợp đồng ${selectedRow[0]}.`); }} />}
    {modal === 'invoice' && <InvoiceModal close={() => setModal(null)} done={() => { setModal(null); toast('Đã lập hóa đơn tháng thành công.'); }} />}
    {modal === 'invoiceView' && <InvoiceDetailModal row={selectedRow} close={() => setModal(null)} toast={toast} />}
    {modal === 'confirm' && <ConfirmModal text={confirmText} close={() => setModal(null)} done={() => { setModal(null); toast('Thao tác đã được xác nhận thành công.'); }} />}
  </div>;
}

function Overview({ onNavigate }: { onNavigate: (label: NavLabel) => void }) {
  return <div className="content">
    <PageHeader eyebrow="THỨ HAI, 18 THÁNG 5" title="Chào buổi sáng, Trọng Vĩnh." description="Khu trọ đang vận hành ổn định. Có 3 việc cần bạn xử lý hôm nay." />
    <div className="stats four"><Stat label="TỔNG SỐ PHÒNG" value="24" note="20 phòng đang thuê" /><Stat label="TỶ LỆ LẤP ĐẦY" value="83%" note="+4% so với tháng trước" dark /><Stat label="DOANH THU THÁNG" value="68,4tr" note="Đã thu 52,8 triệu" /><Stat label="CÔNG NỢ" value="15,6tr" note="5 hóa đơn chưa thu" /></div>
    <div className="overview-grid"><Panel title="Tình trạng phòng"><div className="room-preview">{rooms.slice(0, 4).map(r => <button key={r[0]} onClick={() => onNavigate('Phòng trọ')}><strong>{r[0]}</strong><span>{r[1]}</span><small>{r[2]}</small><i className="tag">{r[4]}</i></button>)}</div></Panel><section className="tasks"><div className="panel-title"><div><p className="eyebrow">CẦN XỬ LÝ</p><h2>Hôm nay</h2></div><b>03</b></div>{[['Điện & nước', '8 phòng chưa ghi chỉ số'], ['Hợp đồng', '3 hợp đồng sắp hết hạn'], ['Hóa đơn', '5 hóa đơn chưa thanh toán']].map(([a, b]) => <button key={a} onClick={() => onNavigate(a as NavLabel)}><div><strong>{a}</strong><small>{b}</small></div><Icon name="arrow" size={17} /></button>)}</section></div>
  </div>;
}

function RoomsPage({ onAdd, onOpen }: { onAdd: () => void; onOpen: (kind: ModalKind, row?: string[]) => void }) {
  const [query, setQuery] = useState(''); const [filter, setFilter] = useState('Tất cả');
  const rows = useMemo(() => rooms.filter(r => (filter === 'Tất cả' || r[4] === filter) && r.join(' ').toLowerCase().includes(query.toLowerCase())), [query, filter]);
  return <div className="content"><PageHeader eyebrow="QUẢN LÝ TÀI SẢN" title="Phòng trọ" description="Theo dõi trạng thái, giá thuê và sức chứa của toàn bộ khu trọ." action="Thêm phòng" onAction={onAdd} /><div className="stats three"><Stat label="TỔNG PHÒNG" value="24" note="Toàn bộ khu trọ" /><Stat label="ĐANG THUÊ" value="20" note="83% công suất" dark /><Stat label="CÒN TRỐNG" value="04" note="Sẵn sàng cho thuê" /></div><Panel title="Danh sách phòng" toolbar={<div className="toolbar"><div className="filters">{['Tất cả', 'Trống', 'Đang thuê', 'Sắp trả', 'Bảo trì'].map(f => <button key={f} className={filter === f ? 'selected' : ''} onClick={() => setFilter(f)}>{f}</button>)}</div><Search value={query} onChange={setQuery} /></div>}><DataTable columns={['Phòng', 'Khách thuê', 'Giá thuê', 'Số người', 'Trạng thái']} rows={rows} actions={r => <><button title="Xem nhanh" onClick={() => onOpen('roomView', r)}><Icon name="eye" size={17} /></button><button title="Sửa phòng" onClick={() => onOpen('roomEdit', r)}><Icon name="edit" size={17} /></button></>} /></Panel></div>;
}

function TenantsPage({ onOpen }: { onOpen: (kind: ModalKind, row?: string[]) => void }) {
  const [q, setQ] = useState(''); const rows = tenants.filter(r => r.join(' ').toLowerCase().includes(q.toLowerCase()));
  return <div className="content"><PageHeader eyebrow="NHÂN KHẨU & TẠM TRÚ" title="Khách thuê" description="Quản lý khách thuê chính, người ở ghép và thông tin liên hệ." action="Thêm khách thuê" onAction={() => onOpen('tenant')} /><div className="stats three"><Stat label="TỔNG CƯ DÂN" value="38" note="Tại 20 phòng" /><Stat label="KHÁCH THUÊ CHÍNH" value="20" note="20 hợp đồng" dark /><Stat label="NGƯỜI Ở GHÉP" value="18" note="Đã khai báo" /></div><Panel title="Danh sách cư dân" toolbar={<Search value={q} onChange={setQ} placeholder="Tên, CCCD, SĐT, phòng..." />}><DataTable columns={['Họ tên', 'Vai trò', 'CCCD', 'Số điện thoại', 'Quê quán', 'Phòng']} rows={rows} actions={r => <button title="Xem và sửa hồ sơ" onClick={() => onOpen('tenantView', r)}><Icon name="eye" size={17} /></button>} /></Panel></div>;
}

function ContractsPage({ onAdd, onConfirm, onOpen }: { onAdd: () => void; onConfirm: (s: string) => void; onOpen: (kind: ModalKind, row?: string[]) => void }) {
  return <div className="content"><PageHeader eyebrow="HỒ SƠ THUÊ" title="Hợp đồng" description="Kiểm soát thời hạn, tiền cọc và hiệu lực của từng hợp đồng." action="Lập hợp đồng" onAction={onAdd} /><div className="stats three"><Stat label="ĐANG HIỆU LỰC" value="20" note="20 phòng đang thuê" /><Stat label="SẮP HẾT HẠN" value="03" note="Trong 30 ngày" dark /><Stat label="TIỀN CỌC" value="64tr" note="Đang lưu giữ" /></div><Panel title="Danh sách hợp đồng"><DataTable columns={['Mã hợp đồng', 'Phòng', 'Khách thuê', 'Thời hạn', 'Tiền cọc', 'Trạng thái']} rows={contracts} actions={r => <><button onClick={() => onOpen('renew', r)}>Gia hạn</button><button className="text-danger" onClick={() => onConfirm(`Thanh lý hợp đồng ${r[0]} của phòng ${r[1]}? Phòng sẽ được chuyển về trạng thái trống.`)}>Thanh lý</button></>} /></Panel></div>;
}

function MetersPage({ onAdd }: { onAdd: () => void }) {
  const meterRows = [['P.101', '1.248', '1.386', '138 kWh', '86 → 94', '818.000đ'], ['P.102', '2.018', '2.147', '129 kWh', '74 → 81', '687.000đ'], ['P.201', '1.674', '—', '—', '91 → —', 'Chưa ghi'], ['P.202', '986', '—', '—', '52 → —', 'Chưa ghi']];
  return <div className="content"><PageHeader eyebrow="CHỈ SỐ DỊCH VỤ · KỲ 05/2026" title="Điện & nước" description="Chỉ số mới phải lớn hơn hoặc bằng chỉ số cũ. Chi phí được tự động tính theo đơn giá." action="Ghi chỉ số" onAction={onAdd} /><div className="rate-note"><span>ĐƠN GIÁ HIỆN TẠI</span><strong>Điện 3.500đ/kWh</strong><strong>Nước 18.000đ/m³</strong></div><Panel title="Chỉ số tháng 05/2026"><DataTable columns={['Phòng', 'Điện cũ', 'Điện mới', 'Tiêu thụ', 'Nước cũ → mới', 'Thành tiền']} rows={meterRows} actions={() => <button onClick={onAdd}><Icon name="edit" size={17} /></button>} /></Panel></div>;
}

function InvoicesPage({ onConfirm, onOpen }: { onConfirm: (s: string) => void; onOpen: (kind: ModalKind, row?: string[]) => void }) {
  return <div className="content"><PageHeader eyebrow="THU CHI HÀNG THÁNG" title="Hóa đơn" description="Tổng hợp tiền phòng, dịch vụ và theo dõi trạng thái thanh toán." action="Lập hóa đơn" onAction={() => onOpen('invoice')} /><div className="stats three"><Stat label="ĐÃ THU" value="52,8tr" note="15 hóa đơn" /><Stat label="CHƯA THU" value="15,6tr" note="5 hóa đơn" dark /><Stat label="QUÁ HẠN" value="03" note="Cần nhắc thanh toán" /></div><Panel title="Hóa đơn tháng 05/2026"><DataTable columns={['Mã hóa đơn', 'Phòng', 'Kỳ', 'Tiền phòng', 'Dịch vụ', 'Tổng tiền', 'Trạng thái']} rows={invoices} actions={r => <><button title="Xem / in phiếu" onClick={() => onOpen('invoiceView', r)}><Icon name="print" size={17} /></button>{r[6] === 'Chưa thanh toán' && <button onClick={() => onConfirm(`Xác nhận đã thu đủ ${r[5]} cho hóa đơn ${r[0]}?`)}>Xác nhận thu</button>}</>} /></Panel></div>;
}

function ReportsPage({ toast }: { toast: (s: string) => void }) {
  const months = [['02/26', 62], ['03/26', 76], ['04/26', 82], ['05/26', 92]];
  return <div className="content"><PageHeader eyebrow="SỐ LIỆU VẬN HÀNH" title="Báo cáo" description="Tổng hợp doanh thu, công nợ và hiệu suất khai thác khu trọ." action="Xuất báo cáo" onAction={() => toast('Đã chuẩn bị báo cáo để tải xuống.')} /><div className="stats three"><Stat label="DOANH THU THÁNG" value="68,4tr" note="+6,2% tháng trước" /><Stat label="TỶ LỆ LẤP ĐẦY" value="83%" note="20 / 24 phòng" dark /><Stat label="CÔNG NỢ" value="15,6tr" note="22,8% doanh thu" /></div><div className="report-grid"><section className="chart-card"><div><p className="eyebrow">4 THÁNG GẦN NHẤT</p><h2>Doanh thu</h2></div><div className="bars">{months.map(([m, v]) => <div key={m as string}><i style={{ height: `${v}%` }} /><span>{m}</span></div>)}</div></section><section className="chart-card"><div><p className="eyebrow">TÌNH TRẠNG PHÒNG</p><h2>Tỷ lệ lấp đầy</h2></div><div className="donut"><strong>83%</strong><span>20 / 24 phòng</span></div><div className="legend"><span>20 đang thuê</span><span>4 còn trống / bảo trì</span></div></section></div><Panel title="Đối soát theo tháng"><DataTable columns={['Tháng', 'Doanh thu', 'Đã thu', 'Công nợ', 'Lấp đầy']} rows={[['05/2026', '68.400.000đ', '52.800.000đ', '15.600.000đ', '83%'], ['04/2026', '64.400.000đ', '60.200.000đ', '4.200.000đ', '79%'], ['03/2026', '62.800.000đ', '62.800.000đ', '0đ', '79%']]} /></Panel></div>;
}

function ModalShell({ title, children, close }: { title: string; children: ReactNode; close: () => void }) {
  return <div className="modal-backdrop" onMouseDown={close}><section className="modal" role="dialog" aria-modal="true" onMouseDown={e => e.stopPropagation()}><div className="modal-title"><div><p className="eyebrow">THAO TÁC NGHIỆP VỤ</p><h2>{title}</h2></div><button onClick={close} aria-label="Đóng"><Icon name="close" /></button></div>{children}</section></div>;
}

function RoomModal({ close, done, initial }: { close: () => void; done: () => void; initial?: string[] }) {
  const [form, setForm] = useState({ id: initial?.[0] ?? '', price: initial?.[2]?.replace(/\D/g, '') ?? '', capacity: initial?.[3]?.split('/')[1]?.trim() ?? '2', status: initial?.[4] ?? 'Trống' }); const [errors, setErrors] = useState<Record<string, string>>({});
  const submit = (e: FormEvent) => { e.preventDefault(); const next: Record<string, string> = {}; if (!form.id.trim()) next.id = 'Mã phòng là trường bắt buộc.'; if (!form.price.trim() || Number(form.price.replace(/\D/g, '')) <= 0) next.price = 'Vui lòng nhập giá thuê hợp lệ.'; setErrors(next); if (!Object.keys(next).length) done(); };
  return <ModalShell title={initial ? `Sửa phòng ${initial[0]}` : 'Thêm phòng'} close={close}><form onSubmit={submit} noValidate><label>Mã phòng *<input className={errors.id ? 'invalid' : ''} value={form.id} onChange={e => setForm({ ...form, id: e.target.value })} placeholder="Ví dụ: P.301" />{errors.id && <small className="error">{errors.id}</small>}</label><label>Giá thuê mỗi tháng *<input className={errors.price ? 'invalid' : ''} value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} inputMode="numeric" placeholder="Ví dụ: 3200000" />{errors.price && <small className="error">{errors.price}</small>}</label><div className="form-grid"><label>Số người tối đa<select value={form.capacity} onChange={e => setForm({ ...form, capacity: e.target.value })}><option>1</option><option>2</option><option>3</option><option>4</option></select></label><label>Trạng thái<select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}><option>Trống</option><option>Đang thuê</option><option>Sắp trả</option><option>Bảo trì</option></select></label></div><ModalActions close={close} /></form></ModalShell>;
}

function RoomDetailModal({ row, close, edit }: { row: string[]; close: () => void; edit: () => void }) {
  return <ModalShell title={`Chi tiết phòng ${row[0]}`} close={close}><div className="detail-hero"><strong>{row[0]}</strong><span className="tag">{row[4]}</span></div><div className="detail-list"><div><span>Khách thuê hiện tại</span><strong>{row[1]}</strong></div><div><span>Giá thuê mỗi tháng</span><strong>{row[2]}</strong></div><div><span>Số người đang ở / tối đa</span><strong>{row[3]} người</strong></div><div><span>Ngày cập nhật gần nhất</span><strong>18/05/2026</strong></div></div><div className="modal-actions"><button onClick={close}>Đóng</button><button className="primary-button" onClick={edit}><Icon name="edit" size={16} /> Chỉnh sửa</button></div></ModalShell>;
}

function TenantModal({ close, done, initial }: { close: () => void; done: () => void; initial?: string[] }) {
  const [form, setForm] = useState({ name: initial?.[0] ?? '', role: initial?.[1] ?? 'Khách thuê chính', id: initial?.[2] ?? '', phone: initial?.[3] ?? '', hometown: initial?.[4] ?? '', room: initial?.[5] ?? 'P.103' });
  return <ModalShell title={initial ? `Hồ sơ ${initial[0]}` : 'Thêm khách thuê'} close={close}><form onSubmit={e => { e.preventDefault(); done(); }}><label>Họ và tên *<input required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Nhập họ và tên" /></label><div className="form-grid"><label>Vai trò<select value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}><option>Khách thuê chính</option><option>Người ở ghép</option></select></label><label>Phòng đang ở<select value={form.room} onChange={e => setForm({ ...form, room: e.target.value })}><option>P.101</option><option>P.102</option><option>P.103</option><option>P.201</option></select></label></div><label>Số CCCD *<input required minLength={9} value={form.id} onChange={e => setForm({ ...form, id: e.target.value })} inputMode="numeric" placeholder="Nhập số CCCD" /></label><div className="form-grid"><label>Số điện thoại *<input required value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} inputMode="tel" /></label><label>Quê quán<input value={form.hometown} onChange={e => setForm({ ...form, hometown: e.target.value })} /></label></div><ModalActions close={close} /></form></ModalShell>;
}

function MeterModal({ close, done }: { close: () => void; done: () => void }) {
  const [oldValue] = useState(1248); const [value, setValue] = useState(''); const current = Number(value); const error = value !== '' && current < oldValue; const use = !error && value ? current - oldValue : 0;
  return <ModalShell title="Ghi chỉ số điện nước" close={close}><form onSubmit={e => { e.preventDefault(); if (value && !error) done(); }}><div className="form-grid"><label>Phòng<select><option>P.101</option><option>P.102</option><option>P.201</option></select></label><label>Kỳ ghi chỉ số<input value="05/2026" readOnly /></label></div><label>Chỉ số điện cũ<input value={oldValue} readOnly /></label><label>Chỉ số điện mới *<input className={error ? 'invalid' : ''} type="number" value={value} onChange={e => setValue(e.target.value)} min={oldValue} required />{error && <small className="error">Chỉ số mới phải lớn hơn hoặc bằng chỉ số cũ ({oldValue}).</small>}</label><div className="calculation"><span>Tiêu thụ: <strong>{use} kWh</strong></span><span>Thành tiền: <strong>{(use * 3500).toLocaleString('vi-VN')}đ</strong></span></div><ModalActions close={close} disabled={!value || error} /></form></ModalShell>;
}

function SimpleModal({ title, close, done }: { title: string; close: () => void; done: () => void }) {
  return <ModalShell title={title} close={close}><form onSubmit={e => { e.preventDefault(); done(); }}><div className="form-grid"><label>Phòng trống<select required><option>P.103</option></select></label><label>Khách thuê<input required placeholder="Họ và tên" /></label></div><div className="form-grid"><label>Ngày bắt đầu<input type="date" required /></label><label>Ngày kết thúc<input type="date" required /></label></div><label>Tiền cọc<input required inputMode="numeric" placeholder="3.000.000" /></label><ModalActions close={close} /></form></ModalShell>;
}

function RenewModal({ row, close, done }: { row: string[]; close: () => void; done: () => void }) {
  return <ModalShell title={`Gia hạn ${row[0]}`} close={close}><form onSubmit={e => { e.preventDefault(); done(); }}><div className="detail-summary"><span>Phòng <strong>{row[1]}</strong></span><span>Khách thuê <strong>{row[2]}</strong></span></div><label>Thời hạn hiện tại<input value={row[3]} readOnly /></label><div className="form-grid"><label>Ngày kết thúc mới *<input type="date" required defaultValue="2027-05-23" /></label><label>Tiền cọc<input defaultValue={row[4]?.replace('đ', '')} /></label></div><label>Ghi chú gia hạn<textarea placeholder="Điều chỉnh giá thuê hoặc điều khoản (nếu có)" /></label><ModalActions close={close} /></form></ModalShell>;
}

function InvoiceModal({ close, done }: { close: () => void; done: () => void }) {
  const [room, setRoom] = useState('P.103');
  const [rent, setRent] = useState('3000000');
  const [service, setService] = useState('620000');
  const total = Number(rent || 0) + Number(service || 0);
  return <ModalShell title="Lập hóa đơn tháng" close={close}><form onSubmit={e => { e.preventDefault(); done(); }}><div className="form-grid"><label>Phòng *<select value={room} onChange={e => setRoom(e.target.value)}><option>P.101</option><option>P.102</option><option>P.103</option><option>P.201</option></select></label><label>Kỳ hóa đơn *<input type="month" defaultValue="2026-05" required /></label></div><label>Tiền phòng<input value={rent} onChange={e => setRent(e.target.value)} inputMode="numeric" required /></label><label>Tiền điện, nước và dịch vụ<input value={service} onChange={e => setService(e.target.value)} inputMode="numeric" required /></label><div className="calculation"><span>Phòng: <strong>{room}</strong></span><span>Tổng hóa đơn: <strong>{total.toLocaleString('vi-VN')}đ</strong></span></div><ModalActions close={close} /></form></ModalShell>;
}

function InvoiceDetailModal({ row, close, toast }: { row: string[]; close: () => void; toast: (s: string) => void }) {
  return <ModalShell title={`Phiếu thu ${row[0]}`} close={close}><div className="receipt-head"><div><span>PHÒNG</span><strong>{row[1]}</strong></div><div><span>KỲ THANH TOÁN</span><strong>{row[2]}</strong></div></div><div className="receipt-lines"><div><span>Tiền thuê phòng</span><strong>{row[3]}</strong></div><div><span>Điện, nước và dịch vụ</span><strong>{row[4]}</strong></div><div className="receipt-total"><span>Tổng cộng</span><strong>{row[5]}</strong></div></div><div className="receipt-status"><span>Trạng thái</span><span className="tag">{row[6]}</span></div><div className="modal-actions"><button onClick={close}>Đóng</button><button className="primary-button" onClick={() => { window.print(); toast(`Đã mở hộp thoại in ${row[0]}.`); }}><Icon name="print" size={16} /> In phiếu</button></div></ModalShell>;
}

function ConfirmModal({ text, close, done }: { text: string; close: () => void; done: () => void }) {
  return <ModalShell title="Xác nhận thao tác" close={close}><p className="confirm-text">{text}</p><p className="confirm-note">Vui lòng kiểm tra kỹ thông tin trước khi tiếp tục.</p><div className="modal-actions"><button onClick={close}>Quay lại</button><button className="primary-button" onClick={done}>Xác nhận</button></div></ModalShell>;
}

function ModalActions({ close, disabled = false }: { close: () => void; disabled?: boolean }) {
  return <div className="modal-actions"><button type="button" onClick={close}>Hủy</button><button className="primary-button" type="submit" disabled={disabled}>Lưu thông tin</button></div>;
}
